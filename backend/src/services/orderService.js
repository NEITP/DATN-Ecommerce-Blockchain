'use strict';

const { Op } = require('sequelize');
const { v4: uuidv4 } = require('uuid');
const db = require('../models');
const { formatOrderCompat, normalizeImage } = require('../utils/serializer');
const { parsePagination } = require('../utils/pagination');
const { validateVoucherWindow, computeOrderTotals } = require('../utils/pricing');
const { quantitiesByVariant, assertCartMatches } = require('../utils/checkout');
const { buildVnpayPaymentUrl, validateVnpayCallback } = require('../utils/vnpay');
const { createPayPalOrder, capturePayPalOrder, isPayPalConfigured } = require('../utils/paypal');
const { AppError } = require('../utils/errors');
const { orderHistory } = require('./auditDashboard');
const {
  ADMIN_ROLES,
  ROLES,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
} = require('../utils/constants');

const ORDER_DETAIL_INCLUDES = [
  { model: db.TypeShip, as: 'typeShipData' },
  {
    model: db.Voucher,
    as: 'voucherData',
    include: [{ model: db.TypeVoucher, as: 'typeVoucherOfVoucherData' }],
  },
  { model: db.Allcode, as: 'statusOrderData' },
  {
    model: db.AddressUser,
    as: 'addressUser',
    include: [{ model: db.User, as: 'userData' }],
  },
  { model: db.User, as: 'shipperData' },
  {
    model: db.OrderDetail,
    as: 'orderDetail',
    include: [
      {
        model: db.ProductDetailSize,
        as: 'productDetailSize',
        include: [
          { model: db.Allcode, as: 'sizeData', attributes: ['value', 'code'] },
          {
            model: db.ProductDetail,
            as: 'productDetailData',
            include: [
              { model: db.Product, as: 'productData' },
              { model: db.ProductImage, as: 'productImageData' },
            ],
          },
        ],
      },
    ],
  },
];

function formatRichOrder(orderInstance) {
  const plain = formatOrderCompat(orderInstance);
  if (!plain) return null;

  if (!plain.userData && plain.addressUser?.userData) {
    plain.userData = plain.addressUser.userData;
  }

  if (Array.isArray(plain.orderDetail)) {
    plain.orderDetail = plain.orderDetail.map((item) => {
      const size = item.productDetailSize || null;
      const detail = size?.productDetailData || null;
      const product = detail?.productData || null;
      const productImage = (detail?.productImageData || []).map((img) => ({
        ...img,
        image: normalizeImage(img.image),
      }));

      return {
        id: item.id,
        orderId: item.orderId,
        productId: item.productId,
        quantity: item.quantity,
        realPrice: Number(item.realPrice) || 0,
        productDetailSize: size
          ? {
              id: size.id,
              productdetailId: size.productdetailId,
              width: size.width,
              height: size.height,
              weight: size.weight,
              sizeId: size.sizeId,
              stock: size.stock,
              sizeData: size.sizeData || null,
            }
          : null,
        productDetail: detail
          ? {
              id: detail.id,
              productId: detail.productId,
              nameDetail: detail.nameDetail,
              originalPrice: detail.originalPrice,
              discountPrice: detail.discountPrice,
              description: detail.description,
            }
          : null,
        product,
        productImage,
      };
    });
  }

  return plain;
}

/**
 * Restores stock from authoritative DB OrderDetail rows and returns voucher to user wallet if used.
 */
async function restoreOrderInventoryAndVoucher(order, transaction) {
  const orderDetails = await db.OrderDetail.findAll({
    where: { orderId: order.id },
    transaction,
    raw: true,
  });

  // Sort by productId to avoid lock-order deadlocks
  orderDetails.sort((a, b) => Number(a.productId) - Number(b.productId));

  for (const detail of orderDetails) {
    const sizeItem = await db.ProductDetailSize.findOne({
      where: { id: detail.productId },
      transaction,
      lock: transaction.LOCK.UPDATE,
      raw: false,
    });
    if (sizeItem) {
      sizeItem.stock = Number(sizeItem.stock || 0) + Number(detail.quantity || 0);
      await sizeItem.save({ transaction });
    }
  }

  if (order.voucherId) {
    const address = await db.AddressUser.findOne({
      where: { id: order.addressUserId },
      transaction,
      raw: true,
    });
    if (address) {
      const usedRecord = await db.VoucherUsed.findOne({
        where: { voucherId: order.voucherId, userId: address.userId, status: 1 },
        transaction,
        lock: transaction.LOCK.UPDATE,
        raw: false,
      });
      if (usedRecord) {
        usedRecord.status = 0;
        await usedRecord.save({ transaction });
      }
    }
  }
}

// Reserve for 30 minutes. A VNPay link lasts 15 minutes, leaving time for its IPN.
async function expirePendingPayments(now = new Date()) {
  const where = {
    statusId: ORDER_STATUS.PENDING_CONFIRM,
    paymentStatus: PAYMENT_STATUS.PENDING,
    paymentMethod: { [Op.in]: [PAYMENT_METHODS.PAYPAL, PAYMENT_METHODS.VNPAY] },
    createdAt: { [Op.lte]: new Date(now.getTime() - 30 * 60000) },
  };
  const candidates = await db.OrderProduct.findAll({
    attributes: ['id'], where, order: [['id', 'ASC']], limit: 100, raw: true,
  });
  let expired = 0;
  for (const { id } of candidates) {
    // Recheck under the same lock used by callbacks and manual cancellation.
    const released = await db.sequelize.transaction(async transaction => {
      const order = await db.OrderProduct.findOne({
        where: { ...where, id }, transaction, lock: transaction.LOCK.UPDATE,
      });
      if (!order) return false;
      await order.update({ statusId: ORDER_STATUS.CANCELLED, paymentStatus: PAYMENT_STATUS.FAILED }, { transaction });
      await restoreOrderInventoryAndVoucher(order, transaction);
      return true;
    });
    if (released) expired++;
  }
  return expired;
}

/**
 * Server-authoritative transactional order creation:
 * - Verifies address belongs to authenticated user
 * - Locks ProductDetailSize rows in deterministic ID order, checks stock, decrements atomically
 * - Recomputes every unit price, shipping fee, and voucher discount from DB
 * - Validates voucher validity window, quota, minValue, and user's unused wallet entry
 * - Clears user's ShopCart upon order creation
 */
async function createAuthoritativeOrder({
  userId,
  addressUserId,
  typeShipId,
  voucherId = null,
  note = '',
  rawItems = null,
  expectedItems,
  paymentMethod = PAYMENT_METHODS.COD,
  paymentStatus = PAYMENT_STATUS.UNPAID,
  isPaymentOnline = false,
  txnRef = null,
}) {
  if (!userId || !addressUserId || !typeShipId) {
    throw new AppError('Missing required order parameters (addressUserId, typeShipId)!', {
      statusCode: 400,
      errCode: 1,
    });
  }

  return db.sequelize.transaction(async (transaction) => {
    // 1. Validate shipping address belongs to user
    const address = await db.AddressUser.findOne({
      where: { id: addressUserId, userId },
      transaction,
      raw: true,
    });
    if (!address) {
      throw new AppError('Shipping address not found or does not belong to current user', {
        statusCode: 403,
        errCode: 2,
      });
    }

    // 2. Validate shipping method from DB
    const typeShip = await db.TypeShip.findOne({
      where: { id: typeShipId },
      transaction,
      raw: true,
    });
    if (!typeShip) {
      throw new AppError('Shipping method not found', { statusCode: 404, errCode: 3 });
    }

    // 3. Lock the active cart. The storefront sends the items the buyer reviewed.
    const cartRows = await db.ShopCart.findAll({
      where: { userId, statusId: '0' },
      transaction,
      lock: transaction.LOCK.UPDATE,
      raw: true,
    });
    // Older clients may supply a standalone arrDataShopCart (or PayPal result).
    const useLegacyItems = expectedItems === undefined && Array.isArray(rawItems) && rawItems.length > 0;
    const mergedMap = quantitiesByVariant(useLegacyItems ? rawItems : cartRows);
    if (expectedItems !== undefined) {
      assertCartMatches(expectedItems, mergedMap);
    }
    if (!mergedMap.size) {
      throw new AppError('Order must contain at least one item', { statusCode: 400, errCode: 4 });
    }
    const sortedSizeIds = Array.from(mergedMap.keys()).sort((a, b) => a - b);

    // 4. Lock ProductDetailSize rows, verify stock, fetch authoritative DB prices
    const authoritativeLines = [];
    for (const sizeId of sortedSizeIds) {
      const requestedQty = mergedMap.get(sizeId);
      const sizeRecord = await db.ProductDetailSize.findOne({
        where: { id: sizeId },
        transaction,
        lock: transaction.LOCK.UPDATE,
        raw: false,
      });

      if (!sizeRecord) {
        throw new AppError(`Product size variant #${sizeId} not found`, { statusCode: 404, errCode: 6 });
      }

      if (Number(sizeRecord.stock) < requestedQty) {
        throw new AppError(
          `Insufficient stock for product variant #${sizeId} (available: ${sizeRecord.stock}, requested: ${requestedQty})`,
          { statusCode: 409, errCode: 7 }
        );
      }

      const productDetail = await db.ProductDetail.findOne({
        where: { id: sizeRecord.productdetailId },
        transaction,
        raw: true,
      });
      if (!productDetail) {
        throw new AppError(`Product detail for variant #${sizeId} not found`, { statusCode: 404, errCode: 6 });
      }

      const unitPrice = Number(productDetail.discountPrice || productDetail.originalPrice || 0);

      // Decrement stock atomically
      sizeRecord.stock = Number(sizeRecord.stock) - requestedQty;
      await sizeRecord.save({ transaction });

      authoritativeLines.push({
        productId: sizeRecord.id,
        quantity: requestedQty,
        realPrice: unitPrice,
        unitPrice,
      });
    }

    // 5. Validate voucher & compute authoritative totals
    let typeVoucher = null;
    let voucherUsedRecord = null;
    const resolvedVoucherId = voucherId ? Number(voucherId) : null;

    if (resolvedVoucherId) {
      const voucher = await db.Voucher.findOne({
        where: { id: resolvedVoucherId },
        include: [{ model: db.TypeVoucher, as: 'typeVoucherOfVoucherData' }],
        transaction,
        raw: false,
      });

      if (!voucher) {
        throw new AppError('Voucher not found', { statusCode: 404, errCode: 8 });
      }

      const windowCheck = validateVoucherWindow(voucher);
      if (!windowCheck.valid) {
        throw new AppError(windowCheck.reason, { statusCode: 400, errCode: 9 });
      }

      const usedCount = await db.VoucherUsed.count({
        where: { voucherId: resolvedVoucherId, status: 1 },
        transaction,
      });
      if (usedCount >= Number(voucher.amount)) {
        throw new AppError('Voucher usage quota exceeded', { statusCode: 400, errCode: 10 });
      }

      voucherUsedRecord = await db.VoucherUsed.findOne({
        where: { voucherId: resolvedVoucherId, userId, status: 0 },
        transaction,
        lock: transaction.LOCK.UPDATE,
        raw: false,
      });
      if (!voucherUsedRecord) {
        throw new AppError('Voucher is not saved in your wallet or has already been used', {
          statusCode: 400,
          errCode: 11,
        });
      }

      typeVoucher = voucher.typeVoucherOfVoucherData
        ? voucher.typeVoucherOfVoucherData.get({ plain: true })
        : null;
    }

    const totals = computeOrderTotals({
      items: authoritativeLines,
      shippingFee: Number(typeShip.price || 0),
      typeVoucher,
    });

    if (!totals.valid) {
      throw new AppError(totals.reason || 'Voucher cannot be applied to this order', {
        statusCode: 400,
        errCode: 12,
      });
    }

    // 6. Create OrderProduct + OrderDetails
    const order = await db.OrderProduct.create(
      {
        addressUserId,
        statusId: ORDER_STATUS.PENDING_CONFIRM,
        typeShipId,
        voucherId: resolvedVoucherId,
        note: note || '',
        isPaymentOnline: Boolean(isPaymentOnline),
        paymentMethod,
        paymentStatus,
        totalPrice: totals.totalPrice,
        shippingFee: totals.shippingFee,
        discountAmount: totals.discountAmount,
        txnRef,
      },
      { transaction }
    );

    const detailPayloads = authoritativeLines.map((line) => ({
      orderId: order.id,
      productId: line.productId,
      quantity: line.quantity,
      realPrice: line.realPrice,
    }));
    await db.OrderDetail.bulkCreate(detailPayloads, { transaction });

    // 7. Mark voucher as used
    if (voucherUsedRecord) {
      voucherUsedRecord.status = 1;
      await voucherUsedRecord.save({ transaction });
    }

    // Only remove rows read by this transaction.
    await db.ShopCart.destroy({
      where: { userId, statusId: '0', id: cartRows.map(row => row.id) },
      transaction,
    });

    return { order, totals, lines: detailPayloads };
  });
}

async function createNewOrder(data, actorUser) {
  const { order, totals } = await createAuthoritativeOrder({
    userId: actorUser.id,
    addressUserId: data.addressUserId,
    typeShipId: data.typeShipId,
    voucherId: data.voucherId || null,
    note: data.note || '',
    rawItems: data.arrDataShopCart,
    expectedItems: data.items,
    paymentMethod: PAYMENT_METHODS.COD,
    paymentStatus: PAYMENT_STATUS.UNPAID,
    isPaymentOnline: false,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'Tạo đơn hàng thành công',
    data: formatOrderCompat(order),
    totals,
  };
}

async function getAllOrders(query = {}) {
  const pagination = parsePagination(query);

  const where = {};
  if (query.statusId && query.statusId !== 'ALL' && query.statusId !== 'undefined') {
    where.statusId = query.statusId;
  }

  const result = await db.OrderProduct.findAndCountAll({
    where,
    include: [
      { model: db.TypeShip, as: 'typeShipData' },
      { model: db.Voucher, as: 'voucherData' },
      { model: db.Allcode, as: 'statusOrderData' },
      {
        model: db.AddressUser,
        as: 'addressUser',
        include: [{ model: db.User, as: 'userData' }],
      },
      { model: db.User, as: 'shipperData' },
    ],
    order: [['createdAt', 'DESC']],
    ...pagination,
    raw: false,
  });

  const rows = result.rows.map((row) => {
    const plain = formatOrderCompat(row);
    if (!plain.userData && plain.addressUser?.userData) {
      plain.userData = plain.addressUser.userData;
    }
    return plain;
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
    count: result.count,
  };
}

async function attachCustomerStatusHistory(orders) {
  const list = Array.isArray(orders) ? orders.filter(Boolean) : [];
  if (!list.length) return list;
  const histories = await orderHistory(list.map((o) => o.id), { admin: false });
  for (const order of list) {
    const entries = [...(histories.get(order.id) || [])];
    const fallbackTime = order.updatedAt || order.createdAt || new Date();
    if (!entries.length && order.statusId) {
      entries.push({ statusId: order.statusId, createdAt: fallbackTime });
    } else if (order.statusId && entries.at(-1)?.statusId !== order.statusId) {
      entries.push({ statusId: order.statusId, createdAt: fallbackTime });
    }
    order.statusHistory = entries;
  }
  return list;
}

async function getDetailOrderById(id, actorUser) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Thiếu ID đơn hàng!',
    };
  }

  const order = await db.OrderProduct.findOne({
    where: { id },
    include: ORDER_DETAIL_INCLUDES,
    raw: false,
  });

  if (!order) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Không tìm thấy đơn hàng!',
    };
  }

  const isAdmin = ADMIN_ROLES.includes(actorUser.roleId);
  const isOwner = Number(order.addressUser?.userId) === Number(actorUser.id);
  const isAssignedShipper =
    actorUser.roleId === ROLES.SHIPPER &&
    (Number(order.shipperId) === Number(actorUser.id) || order.shipperId === null);

  if (!isAdmin && !isOwner && !isAssignedShipper) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: You do not have permission to view this order',
    };
  }

  const formatted = formatRichOrder(order);
  await attachCustomerStatusHistory([formatted]);

  return {
    errCode: 0,
    errMessage: 'OK',
    data: formatted,
  };
}

async function updateStatusOrder(data, actorUser) {
  const orderId = data.id;
  const nextStatus = data.statusId;

  if (!orderId || !nextStatus) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Thiếu thông tin cập nhật!',
    };
  }

  const validStatuses = Object.values(ORDER_STATUS);
  if (!validStatuses.includes(nextStatus)) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Trạng thái đơn hàng không hợp lệ!',
    };
  }

  await db.sequelize.transaction(async (transaction) => {
    const order = await db.OrderProduct.findOne({
      where: { id: orderId },
      include: [{ model: db.AddressUser, as: 'addressUser' }],
      transaction,
      lock: transaction.LOCK.UPDATE,
      raw: false,
    });

    if (!order) {
      throw new AppError('Order not found!', { statusCode: 404, errCode: 2 });
    }

    const prevStatus = order.statusId;
    const isAdmin = ADMIN_ROLES.includes(actorUser.roleId);
    const isShipper = actorUser.roleId === ROLES.SHIPPER;
    const isOwner = Number(order.addressUser?.userId) === Number(actorUser.id);

    if (!isAdmin) {
      if (isShipper) {
        const validShipperTransition =
          (prevStatus === ORDER_STATUS.CONFIRMED && nextStatus === ORDER_STATUS.SHIPPING) ||
          (prevStatus === ORDER_STATUS.SHIPPING && nextStatus === ORDER_STATUS.DELIVERED);
        if (!validShipperTransition || (order.shipperId && Number(order.shipperId) !== Number(actorUser.id))) {
          throw new AppError('Forbidden: Shipper cannot perform this status transition', {
            statusCode: 403,
            errCode: 403,
          });
        }
      } else if (isOwner) {
        // Customers may ONLY cancel their own order while it is still pending confirmation (S3)
        if (nextStatus !== ORDER_STATUS.CANCELLED || prevStatus !== ORDER_STATUS.PENDING_CONFIRM) {
          throw new AppError('Customers can only cancel orders while pending confirmation (S3)', {
            statusCode: 403,
            errCode: 403,
          });
        }
      } else {
        throw new AppError('Forbidden: You cannot modify this order', {
          statusCode: 403,
          errCode: 403,
        });
      }
    }

    if (prevStatus === ORDER_STATUS.CANCELLED) {
      throw new AppError('Cannot update a cancelled order', { statusCode: 409, errCode: 3 });
    }

    if (prevStatus === ORDER_STATUS.DELIVERED && nextStatus === ORDER_STATUS.CANCELLED) {
      throw new AppError('Cannot cancel an already delivered order', { statusCode: 409, errCode: 4 });
    }

    if (order.paymentStatus === PAYMENT_STATUS.PENDING) {
      if (nextStatus !== ORDER_STATUS.CANCELLED) {
        throw new AppError('Đơn hàng đang chờ thanh toán', { statusCode: 409, errCode: 3 });
      }
      order.paymentStatus = PAYMENT_STATUS.FAILED;
    }
    order.statusId = nextStatus;
    if (nextStatus === ORDER_STATUS.DELIVERED && order.paymentMethod === PAYMENT_METHODS.COD) {
      order.paymentStatus = PAYMENT_STATUS.PAID;
    }
    await order.save({ transaction });

    // Restore stock STRICTLY from DB OrderDetail rows (NEVER client payload!)
    if (nextStatus === ORDER_STATUS.CANCELLED) {
      await restoreOrderInventoryAndVoucher(order, transaction);
    }
  });

  return {
    errCode: 0,
    errMessage: 'Cập nhật trạng thái thành công',
  };
}

async function getAllOrdersByUser(requestedUserId, actorUser) {
  const isAdmin = ADMIN_ROLES.includes(actorUser.roleId);
  const targetUserId = isAdmin && requestedUserId ? Number(requestedUserId) : actorUser.id;

  const addresses = await db.AddressUser.findAll({
    where: { userId: targetUserId },
    include: [
      {
        model: db.OrderProduct,
        as: 'orders',
        include: ORDER_DETAIL_INCLUDES.filter((inc) => inc.as !== 'addressUser'),
      },
    ],
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  // Preserve exact legacy nested structure: addressUser[].order[]
  const formatted = addresses.map((addr) => {
    const plain = addr.get({ plain: true });
    const orders = (plain.orders || [])
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(formatRichOrder);

    delete plain.orders;
    return {
      ...plain,
      order: orders,
    };
  });

  const allOrders = formatted.flatMap((addr) => addr.order || []);
  await attachCustomerStatusHistory(allOrders);

  return {
    errCode: 0,
    errMessage: 'OK',
    data: formatted,
  };
}

async function getAllOrdersByShipper(query = {}, actorUser) {
  const isAdmin = ADMIN_ROLES.includes(actorUser.roleId);
  const targetShipperId = isAdmin && query.shipperId ? Number(query.shipperId) : actorUser.id;

  const where = { shipperId: targetShipperId };
  if (query.status === 'working') {
    where.statusId = ORDER_STATUS.SHIPPING;
  } else if (query.status === 'done') {
    where.statusId = ORDER_STATUS.DELIVERED;
  }

  const orders = await db.OrderProduct.findAll({
    where,
    include: [
      { model: db.TypeShip, as: 'typeShipData' },
      { model: db.Voucher, as: 'voucherData' },
      { model: db.Allcode, as: 'statusOrderData' },
      {
        model: db.AddressUser,
        as: 'addressUser',
        include: [{ model: db.User, as: 'userData' }],
      },
    ],
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  const rows = orders.map((order) => {
    const plain = formatOrderCompat(order);
    if (!plain.userData && plain.addressUser?.userData) {
      plain.userData = plain.addressUser.userData;
    }
    return plain;
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
  };
}

async function confirmOrder(data, actorUser) {
  const orderId = data.orderId;
  const statusId = data.statusId;
  const shipperId = actorUser.roleId === ROLES.SHIPPER ? actorUser.id : data.shipperId;

  if (!shipperId || !orderId || !statusId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  return db.sequelize.transaction(async transaction => {
    const order = await db.OrderProduct.findByPk(orderId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!order) throw new AppError('Order not found!', { statusCode: 404, errCode: 2 });
    if (order.statusId !== ORDER_STATUS.CONFIRMED || statusId !== ORDER_STATUS.SHIPPING ||
        order.paymentStatus === PAYMENT_STATUS.PENDING ||
        (order.shipperId && Number(order.shipperId) !== Number(shipperId))) {
      throw new AppError('Đơn hàng chưa sẵn sàng để nhận giao', { statusCode: 409, errCode: 3 });
    }
    await order.update({ shipperId, statusId }, { transaction });
    return { errCode: 0, errMessage: 'OK' };
  });
}

async function updateImageOrder(data, actorUser) {
  if (!data.id || !data.image) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const order = await db.OrderProduct.findOne({ where: { id: data.id }, raw: false });
  if (!order) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Order not found!',
    };
  }

  const isAdmin = ADMIN_ROLES.includes(actorUser.roleId);
  if (!isAdmin && order.shipperId && Number(order.shipperId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: Order is assigned to another shipper',
    };
  }

  order.image = data.image;
  await order.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

// ======================= PAYPAL REST ORDERS v2 ======================= //

async function paymentOrder(data, actorUser) {
  if (!isPayPalConfigured()) {
    return {
      httpStatus: 503,
      errCode: -1,
      errMessage: 'PayPal payment gateway is not configured on this server',
    };
  }

  const { order, totals } = await createAuthoritativeOrder({
    userId: actorUser.id,
    addressUserId: data.addressUserId,
    typeShipId: data.typeShipId,
    voucherId: data.voucherId || null,
    note: data.note || '',
    rawItems: data.arrDataShopCart || data.result,
    expectedItems: data.items,
    paymentMethod: PAYMENT_METHODS.PAYPAL,
    paymentStatus: PAYMENT_STATUS.PENDING,
    isPaymentOnline: true,
    txnRef: `PP-${uuidv4()}`,
  });

  try {
    const ppResult = await createPayPalOrder({
      totalVnd: totals.totalPrice,
      orderId: order.id,
      description: `Thanh toan don hang #${order.id}`,
    });

    await db.OrderProduct.update(
      { paypalOrderId: ppResult.paypalOrderId },
      { where: { id: order.id }, individualHooks: true }
    );

    return {
      errCode: 0,
      errMessage: 'OK',
      link: ppResult.approveLink,
      orderId: order.id,
      paypalOrderId: ppResult.paypalOrderId,
      totalPrice: totals.totalPrice,
      usdAmount: ppResult.usdAmount,
    };
  } catch (paypalErr) {
    // Roll back stock and mark order failed if PayPal API rejected creation
    await db.sequelize.transaction(async (transaction) => {
      const fresh = await db.OrderProduct.findByPk(order.id, { transaction, lock: transaction.LOCK.UPDATE, raw: false });
      if (fresh && fresh.statusId !== ORDER_STATUS.CANCELLED) {
        fresh.paymentStatus = PAYMENT_STATUS.FAILED;
        fresh.statusId = ORDER_STATUS.CANCELLED;
        await fresh.save({ transaction });
        await restoreOrderInventoryAndVoucher(fresh, transaction);
      }
    });

    return {
      httpStatus: 502,
      errCode: -1,
      errMessage: `PayPal order creation failed: ${paypalErr.message}`,
    };
  }
}

async function paymentOrderSuccess(data, actorUser) {
  const paypalOrderId = data.paypalOrderId || data.token || data.paymentId;
  if (!paypalOrderId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter (paypalOrderId or token)!',
    };
  }

  const order = await db.OrderProduct.findOne({
    where: { paypalOrderId: String(paypalOrderId) },
    include: [{ model: db.AddressUser, as: 'addressUser' }],
    raw: false,
  });

  if (!order) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Pending PayPal order not found!',
    };
  }

  const isAdmin = ADMIN_ROLES.includes(actorUser.roleId);
  if (!isAdmin && Number(order.addressUser?.userId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: Order does not belong to current user',
    };
  }

  // Idempotent return if already captured
  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    return {
      errCode: 0,
      errMessage: 'OK',
      orderId: order.id,
      paymentStatus: order.paymentStatus,
    };
  }

  if (order.statusId === ORDER_STATUS.CANCELLED) {
    return {
      httpStatus: 409,
      errCode: -1,
      errMessage: 'Order has already been cancelled',
    };
  }

  // Serialize capture with cancellation/expiry; bound the gateway calls in paypal.js.
  return db.sequelize.transaction(async transaction => {
    const locked = await db.OrderProduct.findByPk(order.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!locked || locked.statusId === ORDER_STATUS.CANCELLED || locked.paymentStatus === PAYMENT_STATUS.FAILED) {
      throw new AppError('Đơn hàng đã hủy', { statusCode: 409 });
    }
    if (locked.paymentStatus !== PAYMENT_STATUS.PAID) {
      let capture;
      try {
        capture = await capturePayPalOrder(paypalOrderId);
      } catch (err) {
        return { httpStatus: 502, errCode: -1, errMessage: 'PayPal capture failed: ' + err.message };
      }
      if (capture.status !== 'COMPLETED') {
        return { httpStatus: 402, errCode: -1, errMessage: 'PayPal payment not completed' };
      }
      await locked.update({ paymentStatus: PAYMENT_STATUS.PAID }, { transaction });
    }
    return { errCode: 0, errMessage: 'OK', orderId: order.id, paypalOrderId, paymentStatus: PAYMENT_STATUS.PAID };
  });
}

// ======================= VNPAY PAYMENT GATEWAY ======================= //

async function paymentOrderVnpay(req) {
  const data = req.body || {};
  const actorUser = req.user;
  const txnRef = `VNP${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;

  const { order, totals } = await createAuthoritativeOrder({
    userId: actorUser.id,
    addressUserId: data.addressUserId,
    typeShipId: data.typeShipId,
    voucherId: data.voucherId || null,
    note: data.note || '',
    rawItems: data.arrDataShopCart,
    expectedItems: data.items,
    paymentMethod: PAYMENT_METHODS.VNPAY,
    paymentStatus: PAYMENT_STATUS.PENDING,
    isPaymentOnline: true,
    txnRef,
  });

  try {
    const ipAddr =
      req.headers['x-forwarded-for'] ||
      req.socket?.remoteAddress ||
      req.ip ||
      '127.0.0.1';

    const { url } = buildVnpayPaymentUrl({
      amountVnd: totals.totalPrice,
      txnRef,
      orderInfo: data.orderDescription || `Thanh toan don hang #${order.id}`,
      orderType: data.orderType || 'other',
      ipAddr,
      bankCode: data.bankCode || '',
      locale: data.language || 'vn',
    });

    return {
      errCode: 0,
      errMessage: 'OK',
      link: url,
      orderId: order.id,
      txnRef,
      totalPrice: totals.totalPrice,
    };
  } catch (err) {
    await db.sequelize.transaction(async (transaction) => {
      const fresh = await db.OrderProduct.findByPk(order.id, { transaction, lock: transaction.LOCK.UPDATE, raw: false });
      if (fresh && fresh.statusId !== ORDER_STATUS.CANCELLED) {
        fresh.paymentStatus = PAYMENT_STATUS.FAILED;
        fresh.statusId = ORDER_STATUS.CANCELLED;
        await fresh.save({ transaction });
        await restoreOrderInventoryAndVoucher(fresh, transaction);
      }
    });

    return {
      httpStatus: 500,
      errCode: -1,
      errMessage: `Failed to initialize VNPay payment: ${err.message}`,
    };
  }
}

/**
 * Shared VNPay settlement handler for both IPN (server-to-server) and Return URL verification.
 */
async function settleVnpayCallback(vnpParams, { actorUser = null } = {}) {
  const txnRef = vnpParams?.vnp_TxnRef;
  if (!txnRef) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing vnp_TxnRef',
      rspCode: '01',
      rspMessage: 'Order not found',
    };
  }

  return db.sequelize.transaction(async (transaction) => {
    const order = await db.OrderProduct.findOne({
      where: { txnRef: String(txnRef) },
      include: [{ model: db.AddressUser, as: 'addressUser' }],
      transaction,
      lock: transaction.LOCK.UPDATE,
      raw: false,
    });

    if (!order) {
      return {
        httpStatus: 404,
        errCode: 2,
        errMessage: 'Order not found for txnRef',
        rspCode: '01',
        rspMessage: 'Order not found',
      };
    }

    if (actorUser && !ADMIN_ROLES.includes(actorUser.roleId)) {
      if (Number(order.addressUser?.userId) !== Number(actorUser.id)) {
        return {
          httpStatus: 403,
          errCode: 403,
          errMessage: 'Forbidden: Order does not belong to current user',
          rspCode: '99',
          rspMessage: 'Forbidden',
        };
      }
    }

    const validation = validateVnpayCallback(vnpParams, {
      expectedAmountVnd: Number(order.totalPrice),
    });

    if (!validation.valid) {
      if (validation.code === '97') {
        return {
          httpStatus: 400,
          errCode: 1,
          errMessage: 'Invalid VNPay checksum',
          rspCode: '97',
          rspMessage: 'Invalid Checksum',
        };
      }
      if (validation.code === '04') {
        return {
          httpStatus: 400,
          errCode: 1,
          errMessage: 'Invalid VNPay amount',
          rspCode: '04',
          rspMessage: 'Invalid amount',
        };
      }

      // Signature & amount valid, but bank/customer failed or cancelled transaction -> cancel pending order & restore stock
      if (order.paymentStatus === PAYMENT_STATUS.PENDING && order.statusId !== ORDER_STATUS.CANCELLED) {
        order.paymentStatus = PAYMENT_STATUS.FAILED;
        order.statusId = ORDER_STATUS.CANCELLED;
        await order.save({ transaction });
        await restoreOrderInventoryAndVoucher(order, transaction);
      }

      return {
        httpStatus: 400,
        errCode: 1,
        errMessage: validation.reason,
        rspCode: '00',
        rspMessage: 'Confirm Success',
      };
    }

    // Idempotent check
    if (order.paymentStatus === PAYMENT_STATUS.PAID) {
      return {
        errCode: 0,
        errMessage: 'Success',
        orderId: order.id,
        txnRef: order.txnRef,
        rspCode: '02',
        rspMessage: 'Order already confirmed',
      };
    }

    if (order.statusId === ORDER_STATUS.CANCELLED || order.paymentStatus !== PAYMENT_STATUS.PENDING) {
      console.warn('[VNPay] Late payment requires reconciliation for order', order.id);
      return { httpStatus: 409, errCode: 3, errMessage: 'Đơn đã hủy, cần đối soát thanh toán',
        rspCode: '02', rspMessage: 'Order already closed' };
    }
    order.paymentStatus = PAYMENT_STATUS.PAID;
    await order.save({ transaction });

    return {
      errCode: 0,
      errMessage: 'Success',
      orderId: order.id,
      txnRef: order.txnRef,
      rspCode: '00',
      rspMessage: 'Confirm Success',
    };
  });
}

async function handleVnpayIpn(query) {
  const result = await settleVnpayCallback(query);
  return {
    RspCode: result.rspCode,
    Message: result.rspMessage,
  };
}

async function confirmOrderVnpay(data, actorUser) {
  const result = await settleVnpayCallback(data, { actorUser });
  return {
    httpStatus: result.httpStatus,
    errCode: result.errCode,
    errMessage: result.errMessage,
    orderId: result.orderId,
    txnRef: result.txnRef,
  };
}

/**
 * Legacy endpoint hardened: NEVER creates free unverified orders!
 * Verifies the referenced order is already PAID (via IPN/return) or validates signed VNPay params.
 */
async function paymentOrderVnpaySuccess(data, actorUser) {
  // If signed VNPay parameters were submitted directly, validate & settle them strictly
  if (data.vnp_SecureHash && data.vnp_TxnRef) {
    return confirmOrderVnpay(data, actorUser);
  }

  const txnRef = data.txnRef || data.vnp_TxnRef;
  const orderId = data.orderId;

  if (!txnRef && !orderId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing verified VNPay transaction reference (txnRef or vnp_SecureHash)!',
    };
  }

  const where = txnRef ? { txnRef: String(txnRef) } : { id: Number(orderId) };
  const order = await db.OrderProduct.findOne({
    where,
    include: [{ model: db.AddressUser, as: 'addressUser' }],
    raw: true,
    nest: true,
  });

  if (!order) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Order not found!',
    };
  }

  const isAdmin = ADMIN_ROLES.includes(actorUser.roleId);
  if (!isAdmin && Number(order.addressUser?.userId) !== Number(actorUser.id)) {
    return {
      httpStatus: 403,
      errCode: 403,
      errMessage: 'Forbidden: Order does not belong to current user',
    };
  }

  if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
    return {
      httpStatus: 402,
      errCode: 3,
      errMessage: `Order payment has not been verified by VNPay (status=${order.paymentStatus})`,
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    orderId: order.id,
    txnRef: order.txnRef,
    paymentStatus: order.paymentStatus,
  };
}

module.exports = {
  expirePendingPayments,
  createNewOrder,
  getAllOrders,
  getDetailOrderById,
  updateStatusOrder,
  getAllOrdersByUser,
  getAllOrdersByShipper,
  confirmOrder,
  updateImageOrder,
  paymentOrder,
  paymentOrderSuccess,
  paymentOrderVnpay,
  handleVnpayIpn,
  confirmOrderVnpay,
  paymentOrderVnpaySuccess,
};

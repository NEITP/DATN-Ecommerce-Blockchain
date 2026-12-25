'use strict';

const { Op, fn, col, literal } = require('sequelize');
const db = require('../models');
const { parsePagination } = require('../utils/pagination');
const { calculateVoucherDiscount } = require('../utils/pricing');
const { ORDER_STATUS, USER_STATUS } = require('../utils/constants');

/**
 * Correctly calculates the number of days in a month, fixing the legacy leap-year bug.
 */
function daysOfMonth(month, year) {
  const m = Number.parseInt(month, 10);
  const y = Number.parseInt(year, 10);
  if (!Number.isFinite(m) || !Number.isFinite(y) || m < 1 || m > 12) return 30;
  if (m === 2) {
    const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return isLeap ? 29 : 28;
  }
  return [1, 3, 5, 7, 8, 10, 12].includes(m) ? 31 : 30;
}

/**
 * Computes inclusive UTC/local date range [startDate, endDate] for SQL WHERE filtering.
 */
function resolveDateRange({ oneDate, twoDate, type }) {
  const startBase = oneDate ? new Date(oneDate) : null;
  const endBase = twoDate ? new Date(twoDate) : startBase;

  if (!startBase || Number.isNaN(startBase.getTime())) {
    return null;
  }

  if (type === 'day') {
    const start = new Date(startBase);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endBase && !Number.isNaN(endBase.getTime()) ? endBase : startBase);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (type === 'month') {
    const y = startBase.getFullYear();
    const m = startBase.getMonth();
    const start = new Date(y, m, 1, 0, 0, 0, 0);
    const end = new Date(y, m, daysOfMonth(m + 1, y), 23, 59, 59, 999);
    return { start, end };
  }

  // Default: year
  const y = startBase.getFullYear();
  return {
    start: new Date(y, 0, 1, 0, 0, 0, 0),
    end: new Date(y, 11, 31, 23, 59, 59, 999),
  };
}

function computeOrderRevenueFallback(orderPlain) {
  if (orderPlain.totalPrice != null) {
    return Number(orderPlain.totalPrice);
  }
  const details = orderPlain.orderDetail || [];
  const subtotal = details.reduce(
    (sum, item) => sum + Number(item.realPrice || 0) * Number(item.quantity || 0),
    0
  );
  const shippingFee = Number(orderPlain.shippingFee ?? orderPlain.typeShipData?.price ?? 0);
  const typeVoucher = orderPlain.voucherData?.typeVoucherOfVoucherData || null;
  const discount = Number(orderPlain.discountAmount ?? calculateVoucherDiscount(subtotal, typeVoucher).discount);
  return Math.max(0, subtotal - discount + shippingFee);
}

async function getCountCardStatistic() {
  const [countUser, countProduct, countReview, countOrder] = await Promise.all([
    db.User.count({ where: { statusId: USER_STATUS.ACTIVE } }),
    db.Product.count(),
    db.Comment.count({ where: { star: { [Op.gt]: 0 } } }),
    db.OrderProduct.count({ where: { statusId: { [Op.ne]: ORDER_STATUS.CANCELLED } } }),
  ]);

  return {
    errCode: 0,
    errMessage: 'OK',
    data: { countUser, countProduct, countReview, countOrder },
  };
}

async function getCountStatusOrder(query = {}) {
  if (!query.oneDate && !query.twoDate) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
      data: 'Missing required parameter!',
    };
  }

  const range = resolveDateRange(query);
  if (!range) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Invalid date parameter!',
    };
  }

  const [statusOrders, groupedCounts] = await Promise.all([
    db.Allcode.findAll({
      where: { type: 'STATUS-ORDER' },
      order: [['code', 'ASC']],
      raw: true,
    }),
    db.OrderProduct.findAll({
      attributes: ['statusId', [fn('COUNT', col('id')), 'orderCount']],
      where: {
        updatedAt: { [Op.between]: [range.start, range.end] },
      },
      group: ['statusId'],
      raw: true,
    }),
  ]);

  const countMap = new Map(groupedCounts.map((row) => [row.statusId, Number(row.orderCount) || 0]));
  const arrayLable = statusOrders.map((s) => s.value);
  const arrayValue = statusOrders.map((s) => countMap.get(s.code) || 0);

  return {
    errCode: 0,
    errMessage: 'OK',
    data: { arrayLable, arrayValue },
  };
}

async function fetchDeliveredOrdersInRange(start, end) {
  return db.OrderProduct.findAll({
    where: {
      statusId: ORDER_STATUS.DELIVERED,
      updatedAt: { [Op.between]: [start, end] },
    },
    include: [
      { model: db.TypeShip, as: 'typeShipData' },
      {
        model: db.Voucher,
        as: 'voucherData',
        include: [{ model: db.TypeVoucher, as: 'typeVoucherOfVoucherData' }],
      },
      { model: db.Allcode, as: 'statusOrderData' },
      { model: db.OrderDetail, as: 'orderDetail' },
    ],
    raw: false,
  });
}

async function getStatisticByMonth(query = {}) {
  const year = Number.parseInt(query.year, 10);
  if (!Number.isFinite(year)) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
      data: 'Missing required parameter!',
    };
  }

  const start = new Date(year, 0, 1, 0, 0, 0, 0);
  const end = new Date(year, 11, 31, 23, 59, 59, 999);
  const orders = await fetchDeliveredOrdersInRange(start, end);

  const monthTotals = new Array(12).fill(0);
  for (const order of orders) {
    const plain = order.get({ plain: true });
    const monthIndex = new Date(plain.updatedAt).getMonth();
    if (monthIndex >= 0 && monthIndex < 12) {
      monthTotals[monthIndex] += computeOrderRevenueFallback(plain);
    }
  }

  const arrayMonthLable = Array.from({ length: 12 }, (_, idx) => `Th ${idx + 1}`);
  return {
    errCode: 0,
    errMessage: 'OK',
    data: {
      arrayMonthLable,
      arrayMonthValue: monthTotals,
    },
  };
}

async function getStatisticByDay(query = {}) {
  const year = Number.parseInt(query.year, 10);
  const month = Number.parseInt(query.month, 10);

  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing or invalid year/month parameter!',
      data: 'Missing required parameter!',
    };
  }

  const totalDays = daysOfMonth(month, year);
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month - 1, totalDays, 23, 59, 59, 999);
  const orders = await fetchDeliveredOrdersInRange(start, end);

  const dayTotals = new Array(totalDays).fill(0);
  for (const order of orders) {
    const plain = order.get({ plain: true });
    const dayOfMonth = new Date(plain.updatedAt).getDate();
    if (dayOfMonth >= 1 && dayOfMonth <= totalDays) {
      dayTotals[dayOfMonth - 1] += computeOrderRevenueFallback(plain);
    }
  }

  const now = new Date();
  const isCurrentMonthYear = now.getFullYear() === year && now.getMonth() + 1 === month;
  const todayDate = now.getDate();

  const arrayDayLable = Array.from({ length: totalDays }, (_, idx) => {
    const dayNum = idx + 1;
    return isCurrentMonthYear && dayNum === todayDate ? 'Today' : dayNum;
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: {
      arrayDayLable,
      arrayDayValue: dayTotals,
    },
  };
}

async function getStatisticProfit(query = {}) {
  if (!query.oneDate && !query.twoDate) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
      data: 'Missing required parameter!',
    };
  }

  const range = resolveDateRange(query);
  if (!range) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Invalid date parameter!',
    };
  }

  const orders = await fetchDeliveredOrdersInRange(range.start, range.end);

  // Batch-aggregate weighted average import cost per productDetailSizeId in ONE SQL query
  const sizeIds = new Set();
  for (const order of orders) {
    for (const detail of order.orderDetail || []) {
      if (detail.productId) sizeIds.add(Number(detail.productId));
    }
  }

  const avgImportPriceMap = new Map();
  if (sizeIds.size > 0) {
    const receiptAggs = await db.ReceiptDetail.findAll({
      attributes: [
        'productDetailSizeId',
        [fn('SUM', literal('quantity * price')), 'totalCost'],
        [fn('SUM', col('quantity')), 'totalQty'],
      ],
      where: { productDetailSizeId: { [Op.in]: Array.from(sizeIds) } },
      group: ['productDetailSizeId'],
      raw: true,
    });

    for (const row of receiptAggs) {
      const totalQty = Number(row.totalQty) || 0;
      const totalCost = Number(row.totalCost) || 0;
      // Guard against divide-by-zero (legacy bug caused NaN profit!)
      const avgUnitCost = totalQty > 0 ? Math.round(totalCost / totalQty) : 0;
      avgImportPriceMap.set(Number(row.productDetailSizeId), avgUnitCost);
    }
  }

  const result = orders.map((order) => {
    const plain = order.get({ plain: true });
    let importPrice = 0;

    plain.orderDetail = (plain.orderDetail || []).map((detail) => {
      const unitImport = avgImportPriceMap.get(Number(detail.productId)) || 0;
      importPrice += unitImport * Number(detail.quantity || 0);
      return {
        ...detail,
        importPrice: unitImport,
      };
    });

    const totalpriceProduct = computeOrderRevenueFallback(plain);
    plain.importPrice = importPrice;
    plain.totalpriceProduct = totalpriceProduct;
    plain.profitPrice = totalpriceProduct - importPrice;
    return plain;
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: result,
  };
}

async function getStatisticOverturn(query = {}) {
  if (!query.oneDate && !query.twoDate) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
      data: 'Missing required parameter!',
    };
  }

  const range = resolveDateRange({ ...query, type: query.type || 'day' });
  if (!range) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Invalid date parameter!',
    };
  }

  const orders = await fetchDeliveredOrdersInRange(range.start, range.end);
  const data = orders.map((order) => {
    const plain = order.get({ plain: true });
    plain.totalpriceProduct = computeOrderRevenueFallback(plain);
    return plain;
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data,
  };
}

async function getStatisticStockProduct(query = {}) {
  const pagination = parsePagination(query);

  const result = await db.ProductDetailSize.findAndCountAll({
    include: [
      { model: db.Allcode, as: 'sizeData', attributes: ['value', 'code'] },
      {
        model: db.ProductDetail,
        as: 'productDetailData',
        include: [
          {
            model: db.Product,
            as: 'productData',
            include: [
              { model: db.Allcode, as: 'brandData', attributes: ['value', 'code'] },
              { model: db.Allcode, as: 'categoryData', attributes: ['value', 'code'] },
              { model: db.Allcode, as: 'statusData', attributes: ['value', 'code'] },
            ],
          },
        ],
      },
    ],
    ...pagination,
    order: [['id', 'ASC']],
    raw: false,
  });

  const rows = result.rows.map((item) => {
    const plain = item.get({ plain: true });
    return {
      id: plain.id,
      productdetailId: plain.productdetailId,
      width: plain.width,
      height: plain.height,
      weight: plain.weight,
      sizeId: plain.sizeId,
      stock: Number(plain.stock) || 0,
      sizeData: plain.sizeData || null,
      // Preserve legacy misspelled field names for FE compatibility + clean aliases
      productDetaildData: plain.productDetailData || null,
      productDetailData: plain.productDetailData || null,
      productdData: plain.productDetailData?.productData || null,
      productData: plain.productDetailData?.productData || null,
    };
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
    count: result.count,
  };
}

module.exports = {
  daysOfMonth,
  getCountCardStatistic,
  getCountStatusOrder,
  getStatisticByMonth,
  getStatisticByDay,
  getStatisticProfit,
  getStatisticOverturn,
  getStatisticStockProduct,
};

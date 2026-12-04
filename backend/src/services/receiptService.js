'use strict';

const db = require('../models');
const { serializeUser } = require('../utils/serializer');
const { parsePagination } = require('../utils/pagination');

async function createNewReceipt(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  const qty = Number.parseInt(data.quantity, 10);
  const price = Number(data.price);

  if (!userId || !data.supplierId || !data.productDetailSizeId || !Number.isInteger(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing or invalid required parameter!',
    };
  }

  const createdReceipt = await db.sequelize.transaction(async (transaction) => {
    const sizeItem = await db.ProductDetailSize.findOne({
      where: { id: data.productDetailSizeId },
      transaction,
      lock: transaction.LOCK.UPDATE,
      raw: false,
    });

    if (!sizeItem) {
      const err = new Error('ProductDetailSize not found!');
      err.statusCode = 404;
      err.errCode = 2;
      throw err;
    }

    const receipt = await db.Receipt.create(
      {
        userId,
        supplierId: data.supplierId,
      },
      { transaction }
    );

    await db.ReceiptDetail.create(
      {
        receiptId: receipt.id,
        productDetailSizeId: data.productDetailSizeId,
        quantity: qty,
        price: Math.round(price),
      },
      { transaction }
    );

    sizeItem.stock = Number(sizeItem.stock || 0) + qty;
    await sizeItem.save({ transaction });

    return receipt;
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: createdReceipt,
  };
}

async function createNewReceiptDetail(data) {
  const qty = Number.parseInt(data.quantity, 10);
  const price = Number(data.price);

  if (!data.receiptId || !data.productDetailSizeId || !Number.isInteger(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing or invalid required parameter!',
    };
  }

  await db.sequelize.transaction(async (transaction) => {
    const receipt = await db.Receipt.findOne({ where: { id: data.receiptId }, transaction });
    if (!receipt) {
      const err = new Error('Receipt not found!');
      err.statusCode = 404;
      err.errCode = 2;
      throw err;
    }

    const sizeItem = await db.ProductDetailSize.findOne({
      where: { id: data.productDetailSizeId },
      transaction,
      lock: transaction.LOCK.UPDATE,
      raw: false,
    });
    if (!sizeItem) {
      const err = new Error('ProductDetailSize not found!');
      err.statusCode = 404;
      err.errCode = 3;
      throw err;
    }

    await db.ReceiptDetail.create(
      {
        receiptId: data.receiptId,
        productDetailSizeId: data.productDetailSizeId,
        quantity: qty,
        price: Math.round(price),
      },
      { transaction }
    );

    sizeItem.stock = Number(sizeItem.stock || 0) + qty;
    await sizeItem.save({ transaction });
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getDetailReceiptById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const receipt = await db.Receipt.findOne({
    where: { id },
    include: [
      { model: db.User, as: 'userData' },
      { model: db.Supplier, as: 'supplierData' },
      {
        model: db.ReceiptDetail,
        as: 'receiptDetail',
        include: [
          {
            model: db.ProductDetailSize,
            as: 'productDetailSizeData',
            include: [
              { model: db.Allcode, as: 'sizeData', attributes: ['value', 'code'] },
              {
                model: db.ProductDetail,
                as: 'productDetailData',
                include: [{ model: db.Product, as: 'productData' }],
              },
            ],
          },
        ],
      },
    ],
    raw: false,
  });

  if (!receipt) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Receipt not found!',
    };
  }

  const plain = receipt.get({ plain: true });
  if (plain.userData) {
    plain.userData = serializeUser(plain.userData);
  }
  plain.receiptDetail = (plain.receiptDetail || []).map((item) => {
    const sizeData = item.productDetailSizeData || null;
    const detailData = sizeData?.productDetailData || null;
    const productData = detailData?.productData || null;
    return {
      ...item,
      productDetailSizeData: sizeData,
      productDetailData: detailData,
      productData,
    };
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: plain,
  };
}

async function getAllReceipt(query = {}) {
  const pagination = parsePagination(query);

  const result = await db.Receipt.findAndCountAll({
    include: [
      { model: db.User, as: 'userData' },
      { model: db.Supplier, as: 'supplierData' },
    ],
    ...pagination,
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  const data = result.rows.map((row) => {
    const plain = row.get({ plain: true });
    if (plain.userData) {
      plain.userData = serializeUser(plain.userData);
    }
    return plain;
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data,
    count: result.count,
  };
}

async function updateReceipt(data) {
  if (!data.id || !data.supplierId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const receipt = await db.Receipt.findOne({ where: { id: data.id }, raw: false });
  if (!receipt) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Receipt not found!',
    };
  }

  receipt.supplierId = data.supplierId;
  await receipt.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteReceipt(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const deleted = await db.sequelize.transaction(async (transaction) => {
    const receipt = await db.Receipt.findOne({ where: { id }, transaction, raw: false });
    if (!receipt) return false;

    const details = await db.ReceiptDetail.findAll({
      where: { receiptId: id },
      transaction,
      raw: false,
    });

    for (const detail of details) {
      const sizeItem = await db.ProductDetailSize.findOne({
        where: { id: detail.productDetailSizeId },
        transaction,
        lock: transaction.LOCK.UPDATE,
        raw: false,
      });
      if (sizeItem) {
        sizeItem.stock = Math.max(0, Number(sizeItem.stock || 0) - Number(detail.quantity || 0));
        await sizeItem.save({ transaction });
      }
      await detail.destroy({ transaction });
    }

    await receipt.destroy({ transaction });
    return true;
  });

  if (!deleted) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Receipt not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

module.exports = {
  createNewReceipt,
  createNewReceiptDetail,
  getDetailReceiptById,
  getAllReceipt,
  updateReceipt,
  deleteReceipt,
};

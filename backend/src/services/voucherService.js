'use strict';

const { Op, fn, col } = require('sequelize');
const db = require('../models');
const { parsePagination } = require('../utils/pagination');
const { validateVoucherWindow } = require('../utils/pricing');

//================== TYPE VOUCHER ====================//

async function createNewTypeVoucher(data) {
  if (!data.typeVoucher || data.value === undefined || data.maxValue === undefined || data.minValue === undefined) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const created = await db.TypeVoucher.create({
    typeVoucher: data.typeVoucher,
    value: Math.max(0, Number(data.value)),
    maxValue: Math.max(0, Number(data.maxValue)),
    minValue: Math.max(0, Number(data.minValue)),
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function getDetailTypeVoucherById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const record = await db.TypeVoucher.findOne({
    where: { id },
    include: [{ model: db.Allcode, as: 'typeVoucherData', attributes: ['value', 'code'] }],
    raw: true,
    nest: true,
  });

  if (!record) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'TypeVoucher not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: record,
  };
}

async function getAllTypeVoucher(query = {}) {
  const pagination = parsePagination(query);

  const result = await db.TypeVoucher.findAndCountAll({
    include: [{ model: db.Allcode, as: 'typeVoucherData', attributes: ['value', 'code'] }],
    ...pagination,
    order: [['createdAt', 'DESC']],
    raw: true,
    nest: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: result.rows,
    count: result.count,
  };
}

async function updateTypeVoucher(data) {
  if (!data.id || !data.typeVoucher || data.value === undefined || data.maxValue === undefined || data.minValue === undefined) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const typevoucher = await db.TypeVoucher.findOne({ where: { id: data.id }, raw: false });
  if (!typevoucher) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'TypeVoucher not found!',
    };
  }

  typevoucher.typeVoucher = data.typeVoucher;
  typevoucher.value = Math.max(0, Number(data.value));
  typevoucher.maxValue = Math.max(0, Number(data.maxValue));
  typevoucher.minValue = Math.max(0, Number(data.minValue));
  await typevoucher.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteTypeVoucher(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const typevoucher = await db.TypeVoucher.findOne({ where: { id }, raw: false });
  if (!typevoucher) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'TypeVoucher not found!',
    };
  }

  await typevoucher.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getSelectTypeVoucher() {
  const rows = await db.TypeVoucher.findAll({
    include: [{ model: db.Allcode, as: 'typeVoucherData', attributes: ['value', 'code'] }],
    raw: true,
    nest: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
  };
}

//======================= VOUCHER =======================//

async function getUsedCountsMap(voucherIds) {
  if (!voucherIds || voucherIds.length === 0) return new Map();
  const counts = await db.VoucherUsed.findAll({
    attributes: ['voucherId', [fn('COUNT', col('id')), 'usedAmount']],
    where: {
      voucherId: { [Op.in]: voucherIds },
      status: 1,
    },
    group: ['voucherId'],
    raw: true,
  });
  return new Map(counts.map((c) => [Number(c.voucherId), Number(c.usedAmount) || 0]));
}

async function createNewVoucher(data) {
  if (!data.fromDate || !data.toDate || !data.typeVoucherId || !data.amount || !data.codeVoucher) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const existing = await db.Voucher.findOne({
    where: { codeVoucher: String(data.codeVoucher).trim() },
    raw: true,
  });
  if (existing) {
    return {
      httpStatus: 409,
      errCode: 2,
      errMessage: 'Mã voucher đã tồn tại!',
    };
  }

  const created = await db.Voucher.create({
    fromDate: String(data.fromDate),
    toDate: String(data.toDate),
    typeVoucherId: data.typeVoucherId,
    amount: Math.max(0, Number(data.amount)),
    codeVoucher: String(data.codeVoucher).trim(),
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function getDetailVoucherById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const voucher = await db.Voucher.findOne({
    where: { id },
    include: [
      {
        model: db.TypeVoucher,
        as: 'typeVoucherOfVoucherData',
        include: [{ model: db.Allcode, as: 'typeVoucherData', attributes: ['value', 'code'] }],
      },
    ],
    raw: true,
    nest: true,
  });

  if (!voucher) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Voucher not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: voucher,
  };
}

async function getAllVoucher(query = {}) {
  const pagination = parsePagination(query);

  const result = await db.Voucher.findAndCountAll({
    include: [
      {
        model: db.TypeVoucher,
        as: 'typeVoucherOfVoucherData',
        include: [{ model: db.Allcode, as: 'typeVoucherData', attributes: ['value', 'code'] }],
      },
    ],
    ...pagination,
    order: [['createdAt', 'DESC']],
    raw: true,
    nest: true,
  });

  const voucherIds = result.rows.map((v) => v.id);
  const usedMap = await getUsedCountsMap(voucherIds);

  const rows = result.rows.map((v) => ({
    ...v,
    usedAmount: usedMap.get(Number(v.id)) || 0,
  }));

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
    count: result.count,
  };
}

async function updateVoucher(data) {
  if (!data.id || !data.fromDate || !data.toDate || !data.typeVoucherId || !data.amount || !data.codeVoucher) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const voucher = await db.Voucher.findOne({ where: { id: data.id }, raw: false });
  if (!voucher) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Voucher not found!',
    };
  }

  voucher.fromDate = String(data.fromDate);
  voucher.toDate = String(data.toDate);
  voucher.typeVoucherId = data.typeVoucherId;
  voucher.amount = Math.max(0, Number(data.amount));
  voucher.codeVoucher = String(data.codeVoucher).trim();
  await voucher.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteVoucher(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const voucher = await db.Voucher.findOne({ where: { id }, raw: false });
  if (!voucher) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Voucher not found!',
    };
  }

  await voucher.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function saveUserVoucher(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  const voucherId = data.voucherId;

  if (!voucherId || !userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const voucher = await db.Voucher.findOne({ where: { id: voucherId }, raw: true });
  if (!voucher) {
    return {
      httpStatus: 404,
      errCode: 3,
      errMessage: 'Voucher không tồn tại!',
    };
  }

  const windowCheck = validateVoucherWindow(voucher);
  if (!windowCheck.valid) {
    return {
      httpStatus: 400,
      errCode: 4,
      errMessage: windowCheck.reason,
    };
  }

  const existing = await db.VoucherUsed.findOne({
    where: { voucherId, userId },
    raw: true,
  });

  if (existing) {
    return {
      httpStatus: 409,
      errCode: 2,
      errMessage: 'Đã lưu voucher này trong kho!',
    };
  }

  const usedCount = await db.VoucherUsed.count({ where: { voucherId, status: 1 } });
  if (usedCount >= Number(voucher.amount)) {
    return {
      httpStatus: 400,
      errCode: 5,
      errMessage: 'Voucher đã hết lượt sử dụng!',
    };
  }

  await db.VoucherUsed.create({
    voucherId,
    userId,
    status: 0,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getAllVoucherByUserId(query = {}, actorUser) {
  const userId = actorUser ? actorUser.id : query.id;
  if (!userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const pagination = parsePagination(query);

  const result = await db.VoucherUsed.findAndCountAll({
    where: { userId, status: 0 },
    include: [
      {
        model: db.Voucher,
        as: 'voucherData',
        include: [
          {
            model: db.TypeVoucher,
            as: 'typeVoucherOfVoucherData',
            include: [{ model: db.Allcode, as: 'typeVoucherData', attributes: ['value', 'code'] }],
          },
        ],
      },
    ],
    ...pagination,
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  const voucherIds = result.rows.map((r) => r.voucherId).filter(Boolean);
  const usedMap = await getUsedCountsMap(voucherIds);

  const data = result.rows.map((row) => {
    const plain = row.get({ plain: true });
    if (plain.voucherData) {
      plain.voucherData.usedAmount = usedMap.get(Number(plain.voucherData.id)) || 0;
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

module.exports = {
  createNewTypeVoucher,
  getDetailTypeVoucherById,
  getAllTypeVoucher,
  updateTypeVoucher,
  deleteTypeVoucher,
  getSelectTypeVoucher,
  createNewVoucher,
  getDetailVoucherById,
  getAllVoucher,
  updateVoucher,
  deleteVoucher,
  saveUserVoucher,
  getAllVoucherByUserId,
};

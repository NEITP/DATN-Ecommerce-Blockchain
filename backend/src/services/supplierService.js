'use strict';

const { Op } = require('sequelize');
const db = require('../models');
const { parsePagination, cleanKeyword } = require('../utils/pagination');

async function createNewSupplier(data) {
  if (!data.name || !data.address || !data.phonenumber || !data.email) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const created = await db.Supplier.create({
    name: String(data.name).trim(),
    address: String(data.address).trim(),
    phonenumber: String(data.phonenumber).trim(),
    email: String(data.email).trim(),
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function getDetailSupplierById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const supplier = await db.Supplier.findOne({ where: { id }, raw: true });
  if (!supplier) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Supplier not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: supplier,
  };
}

async function getAllSupplier(query = {}) {
  const pagination = parsePagination(query);
  const keyword = cleanKeyword(query.keyword);

  const where = {};
  if (keyword) {
    where.name = { [Op.substring]: keyword };
  }

  const result = await db.Supplier.findAndCountAll({
    where,
    ...pagination,
    order: [['createdAt', 'DESC']],
    raw: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: result.rows,
    count: result.count,
  };
}

async function updateSupplier(data) {
  if (!data.id || !data.name || !data.address || !data.phonenumber || !data.email) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const supplier = await db.Supplier.findOne({ where: { id: data.id }, raw: false });
  if (!supplier) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Supplier not found!',
    };
  }

  supplier.name = String(data.name).trim();
  supplier.address = String(data.address).trim();
  supplier.phonenumber = String(data.phonenumber).trim();
  supplier.email = String(data.email).trim();
  await supplier.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteSupplier(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const supplier = await db.Supplier.findOne({ where: { id }, raw: false });
  if (!supplier) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Supplier not found!',
    };
  }

  await supplier.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

module.exports = {
  createNewSupplier,
  getDetailSupplierById,
  getAllSupplier,
  updateSupplier,
  deleteSupplier,
};

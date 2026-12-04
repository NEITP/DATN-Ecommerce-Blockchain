'use strict';

const { Op } = require('sequelize');
const db = require('../models');
const { parsePagination, cleanKeyword } = require('../utils/pagination');

async function createNewTypeShip(data) {
  if (!data.type || data.price === undefined || data.price === null || data.price === '') {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const price = Number(data.price);
  if (!Number.isFinite(price) || price < 0) {
    return {
      httpStatus: 400,
      errCode: 2,
      errMessage: 'Shipping price must be a non-negative number!',
    };
  }

  const created = await db.TypeShip.create({
    type: String(data.type).trim(),
    price: Math.round(price),
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function getDetailTypeshipById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const typeship = await db.TypeShip.findOne({ where: { id }, raw: true });
  if (!typeship) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'TypeShip not found!',
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: typeship,
  };
}

async function getAllTypeship(query = {}) {
  const pagination = parsePagination(query);
  const keyword = cleanKeyword(query.keyword);

  const where = {};
  if (keyword) {
    where.type = { [Op.substring]: keyword };
  }

  const result = await db.TypeShip.findAndCountAll({
    where,
    ...pagination,
    order: [['id', 'ASC']],
    raw: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: result.rows,
    count: result.count,
  };
}

async function updateTypeship(data) {
  if (!data.id || !data.type || data.price === undefined || data.price === null || data.price === '') {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const typeship = await db.TypeShip.findOne({ where: { id: data.id }, raw: false });
  if (!typeship) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'TypeShip not found!',
    };
  }

  typeship.type = String(data.type).trim();
  typeship.price = Math.max(0, Math.round(Number(data.price)));
  await typeship.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteTypeship(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const typeship = await db.TypeShip.findOne({ where: { id }, raw: false });
  if (!typeship) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'TypeShip not found!',
    };
  }

  await typeship.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

module.exports = {
  createNewTypeShip,
  getDetailTypeshipById,
  getAllTypeship,
  updateTypeship,
  deleteTypeship,
};

'use strict';

const { Op } = require('sequelize');
const db = require('../models');
const { normalizeImage } = require('../utils/serializer');
const { parsePagination, cleanKeyword } = require('../utils/pagination');

async function createNewBanner(data) {
  if (!data.image || !data.description || !data.name) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const created = await db.Banner.create({
    name: data.name,
    description: data.description,
    image: data.image,
    statusId: 'S1',
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: { ...created.get({ plain: true }), image: normalizeImage(created.image) },
  };
}

async function getDetailBanner(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const banner = await db.Banner.findOne({
    where: { id },
    raw: true,
  });

  if (!banner) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Banner not found!',
    };
  }

  banner.image = normalizeImage(banner.image);
  return {
    errCode: 0,
    errMessage: 'OK',
    data: banner,
  };
}

async function getAllBanner(query = {}) {
  const pagination = parsePagination(query);
  const keyword = cleanKeyword(query.keyword);

  const where = { statusId: 'S1' };
  if (keyword) {
    where.name = { [Op.substring]: keyword };
  }

  const result = await db.Banner.findAndCountAll({
    where,
    ...pagination,
    order: [['createdAt', 'DESC']],
    raw: true,
  });

  const rows = result.rows.map((item) => ({
    ...item,
    image: normalizeImage(item.image),
  }));

  return {
    errCode: 0,
    errMessage: 'OK',
    data: rows,
    count: result.count,
  };
}

async function updateBanner(data) {
  if (!data.id || !data.image || !data.description || !data.name) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const banner = await db.Banner.findOne({
    where: { id: data.id },
    raw: false,
  });

  if (!banner) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Banner not found!',
    };
  }

  banner.name = data.name;
  banner.description = data.description;
  banner.image = data.image;
  await banner.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteBanner(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const banner = await db.Banner.findOne({
    where: { id },
    raw: false,
  });

  if (!banner) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Banner not found!',
    };
  }

  await banner.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

module.exports = {
  createNewBanner,
  getDetailBanner,
  getAllBanner,
  updateBanner,
  deleteBanner,
};

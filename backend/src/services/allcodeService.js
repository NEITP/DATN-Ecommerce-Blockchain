'use strict';

const { Op, fn, col } = require('sequelize');
const db = require('../models');
const { parsePagination, cleanKeyword } = require('../utils/pagination');

async function handleCreateNewAllCode(data) {
  if (!data.type || !data.value || !data.code) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const existing = await db.Allcode.findOne({
    where: { code: data.code },
    raw: true,
  });

  if (existing) {
    return {
      httpStatus: 409,
      errCode: 2,
      errMessage: 'Mã code đã tồn tại!',
    };
  }

  const created = await db.Allcode.create({
    type: String(data.type).trim(),
    value: String(data.value).trim(),
    code: String(data.code).trim(),
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: created,
  };
}

async function getAllCodeService(typeInput) {
  if (!typeInput) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const allcodes = await db.Allcode.findAll({
    where: { type: typeInput },
    raw: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: allcodes,
  };
}

async function handleUpdateAllCode(data) {
  if (!data.value || !data.code || !data.id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const record = await db.Allcode.findOne({
    where: { id: data.id },
    raw: false,
  });

  if (!record) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: "The allCode isn't exist",
    };
  }

  record.value = String(data.value).trim();
  record.code = String(data.code).trim();
  await record.save();

  return {
    errCode: 0,
    errMessage: 'OK',
    data: record,
  };
}

async function getDetailAllCodeById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const data = await db.Allcode.findOne({
    where: { id },
    raw: true,
  });

  if (!data) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: "The allCode isn't exist",
    };
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data,
  };
}

async function handleDeleteAllCode(allcodeId) {
  if (!allcodeId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const found = await db.Allcode.findOne({
    where: { id: allcodeId },
    raw: false,
  });

  if (!found) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: "The allCode isn't exist",
    };
  }

  await found.destroy();

  return {
    errCode: 0,
    errMessage: 'The allCode is deleted',
    message: 'The allCode is deleted',
  };
}

async function getListAllCodeService(query = {}) {
  const pagination = parsePagination(query);
  const keyword = cleanKeyword(query.keyword);

  const where = {};
  if (query.type) {
    where.type = query.type;
  }
  if (keyword) {
    where.value = { [Op.substring]: keyword };
  }

  const result = await db.Allcode.findAndCountAll({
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

async function getAllCategoryBlog(typeInput) {
  if (!typeInput) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameters!',
    };
  }

  const [allcodes, counts] = await Promise.all([
    db.Allcode.findAll({
      where: { type: typeInput },
      raw: true,
    }),
    db.Blog.findAll({
      attributes: ['subjectId', [fn('COUNT', col('id')), 'countPost']],
      where: { statusId: 'S1' },
      group: ['subjectId'],
      raw: true,
    }),
  ]);

  const countMap = new Map(counts.map((c) => [c.subjectId, Number(c.countPost) || 0]));
  const enriched = allcodes.map((codeRow) => ({
    ...codeRow,
    countPost: countMap.get(codeRow.code) || 0,
  }));

  return {
    errCode: 0,
    errMessage: 'OK',
    data: enriched,
  };
}

module.exports = {
  handleCreateNewAllCode,
  getAllCodeService,
  handleUpdateAllCode,
  getDetailAllCodeById,
  handleDeleteAllCode,
  getListAllCodeService,
  getAllCategoryBlog,
};

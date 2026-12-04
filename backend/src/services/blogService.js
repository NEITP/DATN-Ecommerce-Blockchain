'use strict';

const { Op } = require('sequelize');
const db = require('../models');
const { serializeUser, normalizeImage } = require('../utils/serializer');
const { parsePagination, cleanKeyword } = require('../utils/pagination');

function formatBlogRow(blogInstance) {
  const plain = typeof blogInstance.get === 'function' ? blogInstance.get({ plain: true }) : { ...blogInstance };
  plain.image = normalizeImage(plain.image);
  if (plain.userData) {
    plain.userData = serializeUser(plain.userData);
  }
  return plain;
}

async function createNewBlog(data, actorUser) {
  const userId = actorUser ? actorUser.id : data.userId;
  if (!data.title || !data.contentMarkdown || !data.contentHTML || !data.image || !data.subjectId || !userId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const created = await db.Blog.create({
    shortdescription: data.shortdescription || '',
    title: data.title,
    subjectId: data.subjectId,
    statusId: 'S1',
    image: data.image,
    contentMarkdown: data.contentMarkdown,
    contentHTML: data.contentHTML,
    userId,
    view: 0,
  });

  return {
    httpStatus: 201,
    errCode: 0,
    errMessage: 'OK',
    data: formatBlogRow(created),
  };
}

async function getDetailBlogById(id) {
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const blog = await db.Blog.findOne({
    where: { id },
    include: [
      { model: db.Allcode, as: 'subjectData', attributes: ['value', 'code'] },
      { model: db.User, as: 'userData' },
    ],
    raw: false,
  });

  if (!blog) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Blog not found!',
    };
  }

  // Atomic view increment without creating unnecessary audit noise
  await db.Blog.increment('view', { by: 1, where: { id } });
  const formatted = formatBlogRow(blog);
  formatted.view = (Number(formatted.view) || 0) + 1;

  return {
    errCode: 0,
    errMessage: 'OK',
    data: formatted,
  };
}

async function getAllBlog(query = {}) {
  const pagination = parsePagination(query);
  const keyword = cleanKeyword(query.keyword);

  const where = { statusId: 'S1' };
  if (query.subjectId && query.subjectId !== '' && query.subjectId !== 'ALL' && query.subjectId !== 'undefined') {
    where.subjectId = query.subjectId;
  }
  if (keyword) {
    where.title = { [Op.substring]: keyword };
  }

  const result = await db.Blog.findAndCountAll({
    where,
    include: [
      { model: db.Allcode, as: 'subjectData', attributes: ['value', 'code'] },
      { model: db.User, as: 'userData' },
      { model: db.Comment, as: 'commentData', attributes: ['id', 'content', 'userId', 'parentId', 'createdAt'] },
    ],
    distinct: true,
    order: [['createdAt', 'DESC']],
    ...pagination,
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: result.rows.map(formatBlogRow),
    count: result.count,
  };
}

async function updateBlog(data) {
  if (!data.id || !data.title || !data.contentMarkdown || !data.contentHTML || !data.image || !data.subjectId) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const blog = await db.Blog.findOne({ where: { id: data.id }, raw: false });
  if (!blog) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Blog not found!',
    };
  }

  blog.title = data.title;
  blog.contentMarkdown = data.contentMarkdown;
  blog.contentHTML = data.contentHTML;
  blog.image = data.image;
  blog.subjectId = data.subjectId;
  blog.shortdescription = data.shortdescription || '';

  await blog.save();

  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function deleteBlog(data) {
  const id = data?.id ?? data;
  if (!id) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Missing required parameter!',
    };
  }

  const blog = await db.Blog.findOne({ where: { id }, raw: false });
  if (!blog) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'Blog not found!',
    };
  }

  await blog.destroy();
  return {
    errCode: 0,
    errMessage: 'OK',
  };
}

async function getFeatureBlog(query = {}) {
  const limit = Math.min(Number.parseInt(query.limit, 10) || 5, 50);

  const blogs = await db.Blog.findAll({
    where: { statusId: 'S1' },
    include: [
      { model: db.Allcode, as: 'subjectData', attributes: ['value', 'code'] },
      { model: db.User, as: 'userData' },
    ],
    order: [['view', 'DESC']],
    limit,
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: blogs.map(formatBlogRow),
  };
}

async function getNewBlog(query = {}) {
  const limit = Math.min(Number.parseInt(query.limit, 10) || 5, 50);

  const blogs = await db.Blog.findAll({
    where: { statusId: 'S1' },
    include: [
      { model: db.Allcode, as: 'subjectData', attributes: ['value', 'code'] },
      { model: db.User, as: 'userData' },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    raw: false,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: blogs.map(formatBlogRow),
  };
}

module.exports = {
  createNewBlog,
  getDetailBlogById,
  getAllBlog,
  updateBlog,
  deleteBlog,
  getFeatureBlog,
  getNewBlog,
};

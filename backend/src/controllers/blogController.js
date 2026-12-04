'use strict';

const blogService = require('../services/blogService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewBlog(req, res, next) {
  try {
    return sendServiceResponse(res, await blogService.createNewBlog(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getDetailBlogById(req, res, next) {
  try {
    return sendServiceResponse(res, await blogService.getDetailBlogById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function getAllBlog(req, res, next) {
  try {
    return sendServiceResponse(res, await blogService.getAllBlog(req.query));
  } catch (error) {
    return next(error);
  }
}

async function updateBlog(req, res, next) {
  try {
    return sendServiceResponse(res, await blogService.updateBlog(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteBlog(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await blogService.deleteBlog({ id }));
  } catch (error) {
    return next(error);
  }
}

async function getFeatureBlog(req, res, next) {
  try {
    return sendServiceResponse(res, await blogService.getFeatureBlog(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getNewBlog(req, res, next) {
  try {
    return sendServiceResponse(res, await blogService.getNewBlog(req.query));
  } catch (error) {
    return next(error);
  }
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

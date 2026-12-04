'use strict';

const allcodeService = require('../services/allcodeService');
const { sendServiceResponse } = require('../utils/errors');

async function handleCreateNewAllCode(req, res, next) {
  try {
    const result = await allcodeService.handleCreateNewAllCode(req.body);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function getAllCodeService(req, res, next) {
  try {
    const result = await allcodeService.getAllCodeService(req.query.type);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function getAllCategoryBlog(req, res, next) {
  try {
    const result = await allcodeService.getAllCategoryBlog(req.query.type);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleUpdateAllCode(req, res, next) {
  try {
    const result = await allcodeService.handleUpdateAllCode(req.body);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function getDetailAllCodeById(req, res, next) {
  try {
    const result = await allcodeService.getDetailAllCodeById(req.query.id);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleDeleteAllCode(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    const result = await allcodeService.handleDeleteAllCode(id);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function getListAllCodeService(req, res, next) {
  try {
    const result = await allcodeService.getListAllCodeService(req.query);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  handleCreateNewAllCode,
  getAllCodeService,
  getAllCategoryBlog,
  handleUpdateAllCode,
  getDetailAllCodeById,
  handleDeleteAllCode,
  getListAllCodeService,
};

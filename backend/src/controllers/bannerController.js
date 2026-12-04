'use strict';

const bannerService = require('../services/bannerService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewBanner(req, res, next) {
  try {
    return sendServiceResponse(res, await bannerService.createNewBanner(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailBanner(req, res, next) {
  try {
    return sendServiceResponse(res, await bannerService.getDetailBanner(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function getAllBanner(req, res, next) {
  try {
    return sendServiceResponse(res, await bannerService.getAllBanner(req.query));
  } catch (error) {
    return next(error);
  }
}

async function updateBanner(req, res, next) {
  try {
    return sendServiceResponse(res, await bannerService.updateBanner(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteBanner(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await bannerService.deleteBanner({ id }));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewBanner,
  getDetailBanner,
  getAllBanner,
  updateBanner,
  deleteBanner,
};

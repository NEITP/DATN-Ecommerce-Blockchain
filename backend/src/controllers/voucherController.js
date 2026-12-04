'use strict';

const voucherService = require('../services/voucherService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewTypeVoucher(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.createNewTypeVoucher(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailTypeVoucherById(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.getDetailTypeVoucherById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function getAllTypeVoucher(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.getAllTypeVoucher(req.query));
  } catch (error) {
    return next(error);
  }
}

async function updateTypeVoucher(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.updateTypeVoucher(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteTypeVoucher(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await voucherService.deleteTypeVoucher({ id }));
  } catch (error) {
    return next(error);
  }
}

async function getSelectTypeVoucher(_req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.getSelectTypeVoucher());
  } catch (error) {
    return next(error);
  }
}

async function createNewVoucher(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.createNewVoucher(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailVoucherById(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.getDetailVoucherById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function getAllVoucher(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.getAllVoucher(req.query));
  } catch (error) {
    return next(error);
  }
}

async function updateVoucher(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.updateVoucher(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteVoucher(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await voucherService.deleteVoucher({ id }));
  } catch (error) {
    return next(error);
  }
}

async function saveUserVoucher(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.saveUserVoucher(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getAllVoucherByUserId(req, res, next) {
  try {
    return sendServiceResponse(res, await voucherService.getAllVoucherByUserId(req.query, req.user));
  } catch (error) {
    return next(error);
  }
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

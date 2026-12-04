'use strict';

const receiptService = require('../services/receiptService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewReceipt(req, res, next) {
  try {
    return sendServiceResponse(res, await receiptService.createNewReceipt(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getDetailReceiptById(req, res, next) {
  try {
    return sendServiceResponse(res, await receiptService.getDetailReceiptById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function getAllReceipt(req, res, next) {
  try {
    return sendServiceResponse(res, await receiptService.getAllReceipt(req.query));
  } catch (error) {
    return next(error);
  }
}

async function updateReceipt(req, res, next) {
  try {
    return sendServiceResponse(res, await receiptService.updateReceipt(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteReceipt(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await receiptService.deleteReceipt({ id }));
  } catch (error) {
    return next(error);
  }
}

async function createNewReceiptDetail(req, res, next) {
  try {
    return sendServiceResponse(res, await receiptService.createNewReceiptDetail(req.body));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewReceipt,
  getDetailReceiptById,
  getAllReceipt,
  updateReceipt,
  deleteReceipt,
  createNewReceiptDetail,
};

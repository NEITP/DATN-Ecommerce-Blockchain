'use strict';

const blockchainLogService = require('../services/blockchainLogService');
const { sendServiceResponse } = require('../utils/errors');

async function getAllBlockchainLog(req, res, next) {
  try {
    return sendServiceResponse(res, await blockchainLogService.getAllBlockchainLog(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getAllBlockchainLogLC(req, res, next) {
  try {
    return sendServiceResponse(res, await blockchainLogService.getAllBlockchainLogLC(req.query));
  } catch (error) {
    return next(error);
  }
}

async function triggerSync(_req, res, next) {
  try {
    return sendServiceResponse(res, await blockchainLogService.triggerBlockchainSync());
  } catch (error) {
    return next(error);
  }
}

async function verifyLogById(req, res, next) {
  try {
    return sendServiceResponse(res, await blockchainLogService.verifyBlockchainLogById(req.params.id));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllBlockchainLog,
  getAllBlockchainLogLC,
  triggerSync,
  verifyLogById,
};

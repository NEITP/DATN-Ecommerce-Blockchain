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

const dashboard = require('../services/auditDashboard');
module.exports = {
  async overview(req, res, next) {
    try { return sendServiceResponse(res, await dashboard.overview()); }
    catch (error) { return next(error); }
  },
  async timeline(req, res, next) {
    try { return sendServiceResponse(res, await dashboard.timeline(req.params.id)); }
    catch (error) { return next(error); }
  },
  getAllBlockchainLog,
  getAllBlockchainLogLC,
  triggerSync,
  verifyLogById,
};

'use strict';

const statisticService = require('../services/statisticService');
const { sendServiceResponse } = require('../utils/errors');

async function getCountCardStatistic(_req, res, next) {
  try {
    return sendServiceResponse(res, await statisticService.getCountCardStatistic());
  } catch (error) {
    return next(error);
  }
}

async function getCountStatusOrder(req, res, next) {
  try {
    return sendServiceResponse(res, await statisticService.getCountStatusOrder(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getStatisticByMonth(req, res, next) {
  try {
    return sendServiceResponse(res, await statisticService.getStatisticByMonth(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getStatisticByDay(req, res, next) {
  try {
    return sendServiceResponse(res, await statisticService.getStatisticByDay(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getStatisticOverturn(req, res, next) {
  try {
    return sendServiceResponse(res, await statisticService.getStatisticOverturn(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getStatisticProfit(req, res, next) {
  try {
    return sendServiceResponse(res, await statisticService.getStatisticProfit(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getStatisticStockProduct(req, res, next) {
  try {
    return sendServiceResponse(res, await statisticService.getStatisticStockProduct(req.query));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCountCardStatistic,
  getCountStatusOrder,
  getStatisticByMonth,
  getStatisticByDay,
  getStatisticOverturn,
  getStatisticProfit,
  getStatisticStockProduct,
};

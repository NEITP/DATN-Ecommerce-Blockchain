'use strict';

const orderService = require('../services/orderService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewOrder(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.createNewOrder(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getAllOrders(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.getAllOrders(req.query));
  } catch (error) {
    return next(error);
  }
}

async function getDetailOrderById(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.getDetailOrderById(req.query.id, req.user));
  } catch (error) {
    return next(error);
  }
}

async function updateStatusOrder(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.updateStatusOrder(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getAllOrdersByUser(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.getAllOrdersByUser(req.query.userId, req.user));
  } catch (error) {
    return next(error);
  }
}

async function paymentOrder(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.paymentOrder(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function paymentOrderSuccess(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.paymentOrderSuccess(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function paymentOrderVnpay(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.paymentOrderVnpay(req));
  } catch (error) {
    return next(error);
  }
}

async function handleVnpayIpn(req, res, next) {
  try {
    const ipnResponse = await orderService.handleVnpayIpn(req.query);
    return res.status(200).json(ipnResponse);
  } catch (error) {
    return next(error);
  }
}

async function confirmOrderVnpay(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.confirmOrderVnpay(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function paymentOrderVnpaySuccess(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.paymentOrderVnpaySuccess(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function confirmOrder(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.confirmOrder(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getAllOrdersByShipper(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.getAllOrdersByShipper(req.query, req.user));
  } catch (error) {
    return next(error);
  }
}

async function updateImageOrder(req, res, next) {
  try {
    return sendServiceResponse(res, await orderService.updateImageOrder(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewOrder,
  getAllOrders,
  getDetailOrderById,
  updateStatusOrder,
  getAllOrdersByUser,
  paymentOrder,
  paymentOrderSuccess,
  paymentOrderVnpay,
  handleVnpayIpn,
  confirmOrderVnpay,
  paymentOrderVnpaySuccess,
  confirmOrder,
  getAllOrdersByShipper,
  updateImageOrder,
};

'use strict';

const shopCartService = require('../services/shopCartService');
const { sendServiceResponse } = require('../utils/errors');

async function addShopCart(req, res, next) {
  try {
    return sendServiceResponse(res, await shopCartService.addShopCart(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getAllShopCartByUserId(req, res, next) {
  try {
    return sendServiceResponse(res, await shopCartService.getAllShopCartByUserId(req.user));
  } catch (error) {
    return next(error);
  }
}

async function deleteItemShopCart(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await shopCartService.deleteItemShopCart({ id }, req.user));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  addShopCart,
  getAllShopCartByUserId,
  deleteItemShopCart,
};

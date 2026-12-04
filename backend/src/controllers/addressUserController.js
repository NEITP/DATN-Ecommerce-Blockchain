'use strict';

const addressUserService = require('../services/addressUserService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewAddressUser(req, res, next) {
  try {
    return sendServiceResponse(res, await addressUserService.createNewAddressUser(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getAllAddressUserByUserId(req, res, next) {
  try {
    return sendServiceResponse(
      res,
      await addressUserService.getAllAddressUserByUserId(req.query.userId, req.user)
    );
  } catch (error) {
    return next(error);
  }
}

async function deleteAddressUser(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await addressUserService.deleteAddressUser({ id }, req.user));
  } catch (error) {
    return next(error);
  }
}

async function editAddressUser(req, res, next) {
  try {
    return sendServiceResponse(res, await addressUserService.editAddressUser(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function getDetailAddressUserById(req, res, next) {
  try {
    return sendServiceResponse(
      res,
      await addressUserService.getDetailAddressUserById(req.query.id, req.user)
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewAddressUser,
  getAllAddressUserByUserId,
  deleteAddressUser,
  editAddressUser,
  getDetailAddressUserById,
};

'use strict';

const typeshipService = require('../services/typeshipService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewTypeShip(req, res, next) {
  try {
    return sendServiceResponse(res, await typeshipService.createNewTypeShip(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailTypeshipById(req, res, next) {
  try {
    return sendServiceResponse(res, await typeshipService.getDetailTypeshipById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function getAllTypeship(req, res, next) {
  try {
    return sendServiceResponse(res, await typeshipService.getAllTypeship(req.query));
  } catch (error) {
    return next(error);
  }
}

async function updateTypeship(req, res, next) {
  try {
    return sendServiceResponse(res, await typeshipService.updateTypeship(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteTypeship(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await typeshipService.deleteTypeship({ id }));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewTypeShip,
  getDetailTypeshipById,
  getAllTypeship,
  updateTypeship,
  deleteTypeship,
};

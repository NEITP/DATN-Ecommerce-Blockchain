'use strict';

const supplierService = require('../services/supplierService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewSupplier(req, res, next) {
  try {
    return sendServiceResponse(res, await supplierService.createNewSupplier(req.body));
  } catch (error) {
    return next(error);
  }
}

async function getDetailSupplierById(req, res, next) {
  try {
    return sendServiceResponse(res, await supplierService.getDetailSupplierById(req.query.id));
  } catch (error) {
    return next(error);
  }
}

async function getAllSupplier(req, res, next) {
  try {
    return sendServiceResponse(res, await supplierService.getAllSupplier(req.query));
  } catch (error) {
    return next(error);
  }
}

async function updateSupplier(req, res, next) {
  try {
    return sendServiceResponse(res, await supplierService.updateSupplier(req.body));
  } catch (error) {
    return next(error);
  }
}

async function deleteSupplier(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    return sendServiceResponse(res, await supplierService.deleteSupplier({ id }));
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewSupplier,
  getDetailSupplierById,
  getAllSupplier,
  updateSupplier,
  deleteSupplier,
};

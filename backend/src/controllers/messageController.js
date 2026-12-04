'use strict';

const messageService = require('../services/messageService');
const { sendServiceResponse } = require('../utils/errors');

async function createNewRoom(req, res, next) {
  try {
    return sendServiceResponse(res, await messageService.createNewRoom(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function sendMessage(req, res, next) {
  try {
    return sendServiceResponse(res, await messageService.sendMessage(req.body, req.user));
  } catch (error) {
    return next(error);
  }
}

async function loadMessage(req, res, next) {
  try {
    return sendServiceResponse(res, await messageService.loadMessage(req.query, req.user));
  } catch (error) {
    return next(error);
  }
}

async function listRoomOfUser(req, res, next) {
  try {
    return sendServiceResponse(res, await messageService.listRoomOfUser(req.user));
  } catch (error) {
    return next(error);
  }
}

async function listRoomOfAdmin(_req, res, next) {
  try {
    return sendServiceResponse(res, await messageService.listRoomOfAdmin());
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createNewRoom,
  sendMessage,
  loadMessage,
  listRoomOfUser,
  listRoomOfAdmin,
};

'use strict';

const userService = require('../services/userService');
const { sendServiceResponse } = require('../utils/errors');

async function handleCreateNewUser(req, res, next) {
  try {
    const result = await userService.handleCreateNewUser(req.body, req.user);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleUpdateUser(req, res, next) {
  try {
    const result = await userService.updateUserData(req.body, req.user);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleDeleteUser(req, res, next) {
  try {
    const id = req.body?.id ?? req.query?.id;
    const result = await userService.deleteUser(id, req.user);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleLogin(req, res, next) {
  try {
    const result = await userService.handleLogin(req.body);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleSocialLogin(req, res, next) {
  try {
    const result = await userService.handleSocialLogin(req.body);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleRegisterPhone(req, res, next) {
  try {
    const result = await userService.handleRegisterPhone(req.body);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleChangePassword(req, res, next) {
  try {
    const result = await userService.handleChangePassword(req.body, req.user);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function getAllUser(req, res, next) {
  try {
    const result = await userService.getAllUser(req.query);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function getDetailUserById(req, res, next) {
  try {
    const result = await userService.getDetailUserById(req.query.id, req.user);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function getDetailUserByEmail(req, res, next) {
  try {
    const result = await userService.getDetailUserByEmail(req.query.email);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleSendVerifyEmailUser(req, res, next) {
  try {
    const result = await userService.handleSendVerifyEmailUser(req.user);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleVerifyEmailUser(req, res, next) {
  try {
    const result = await userService.handleVerifyEmailUser(req.body, req.user);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleSendEmailForgotPassword(req, res, next) {
  try {
    const result = await userService.handleSendEmailForgotPassword(req.body.email);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function handleForgotPassword(req, res, next) {
  try {
    const result = await userService.handleForgotPassword(req.body);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

async function checkPhonenumberEmail(req, res, next) {
  try {
    const result = await userService.checkPhonenumberEmail(req.query);
    return sendServiceResponse(res, result);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  handleCreateNewUser,
  handleUpdateUser,
  handleDeleteUser,
  handleLogin,
  handleSocialLogin,
  handleRegisterPhone,
  handleChangePassword,
  getAllUser,
  getDetailUserById,
  getDetailUserByEmail,
  handleSendVerifyEmailUser,
  handleVerifyEmailUser,
  handleSendEmailForgotPassword,
  handleForgotPassword,
  checkPhonenumberEmail,
};

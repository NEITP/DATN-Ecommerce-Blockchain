'use strict';

class AppError extends Error {
  constructor(message, { statusCode = 400, errCode = 1, details = undefined } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errCode = errCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Send standardized API response, honoring HTTP status from service result if provided.
 */
function sendServiceResponse(res, result, defaultSuccessStatus = 200) {
  if (!result || typeof result !== 'object') {
    return res.status(defaultSuccessStatus).json({
      errCode: 0,
      errMessage: 'OK',
      data: result,
    });
  }

  const { httpStatus, ...payload } = result;
  if (httpStatus) {
    return res.status(httpStatus).json(payload);
  }

  if (payload.errCode === 0 || payload.errCode === undefined) {
    return res.status(defaultSuccessStatus).json(payload);
  }

  // Map non-zero errCodes to appropriate 4xx status unless explicitly server error
  const status = payload.errCode === -1 ? 500 : 400;
  return res.status(status).json(payload);
}

module.exports = {
  AppError,
  sendServiceResponse,
};

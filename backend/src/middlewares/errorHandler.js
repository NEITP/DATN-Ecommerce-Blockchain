'use strict';

const multer = require('multer');

function notFoundHandler(req, res) {
  return res.status(404).json({
    errCode: 404,
    errMessage: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function globalErrorHandler(err, _req, res, _next) {
  if (res.headersSent) {
    return;
  }

  // Multer upload errors
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds maximum allowed size (5MB)'
        : err.message;
    return res.status(400).json({
      errCode: 400,
      errMessage: message,
    });
  }

  // Invalid JSON body syntax error
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      errCode: 400,
      errMessage: 'Malformed JSON request payload',
    });
  }

  // CORS origin rejection
  if (err.message === 'CORS_NOT_ALLOWED') {
    return res.status(403).json({
      errCode: 403,
      errMessage: 'Origin not allowed by CORS policy',
    });
  }

  // Sequelize validation / unique constraint errors
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      errCode: 409,
      errMessage: err.errors?.[0]?.message || 'Duplicate value violates unique constraint',
    });
  }
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({
      errCode: 400,
      errMessage: err.errors?.[0]?.message || 'Database validation failed',
    });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({
      errCode: 400,
      errMessage: 'Referenced record does not exist or cannot be deleted because it is in use',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const errCode = err.errCode !== undefined ? err.errCode : (statusCode >= 500 ? -1 : statusCode);
  const isProd = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) {
    console.error('[ServerError]', err);
  }

  return res.status(statusCode).json({
    errCode,
    errMessage: statusCode >= 500 && isProd ? 'Internal server error' : (err.message || 'Internal server error'),
    ...(!isProd && err.details ? { details: err.details } : {}),
  });
}

module.exports = {
  notFoundHandler,
  globalErrorHandler,
};

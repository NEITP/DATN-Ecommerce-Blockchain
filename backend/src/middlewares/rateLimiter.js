'use strict';

const rateLimit = require('express-rate-limit');

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.DISABLE_RATE_LIMIT === 'true',
  message: {
    errCode: 429,
    errMessage: 'Too many authentication attempts. Please try again later.',
  },
});

const generalRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: Number(process.env.API_RATE_LIMIT_MAX) || 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.DISABLE_RATE_LIMIT === 'true',
  message: {
    errCode: 429,
    errMessage: 'Too many requests. Please slow down.',
  },
});

module.exports = {
  authRateLimiter,
  generalRateLimiter,
};

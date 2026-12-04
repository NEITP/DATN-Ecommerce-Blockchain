'use strict';

const jwt = require('jsonwebtoken');

const DEV_FALLBACK_SECRET = 'datn-dev-only-jwt-secret-change-in-production-32chars';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  return DEV_FALLBACK_SECRET;
}

function getJwtIssuer() {
  return process.env.JWT_ISSUER || 'DATN-Ecommerce';
}

function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN || '3d';
}

/**
 * Signs a JWT with standard Unix-second `iat` and `exp` claims.
 * Accepts either a user object ({ id, roleId }) or a numeric/string userId.
 */
function signAccessToken(userOrId, options = {}) {
  const secret = options.secret || getJwtSecret();
  const issuer = options.issuer || getJwtIssuer();
  const expiresIn = options.expiresIn || getJwtExpiresIn();

  const isObj = userOrId && typeof userOrId === 'object';
  const userId = isObj ? userOrId.id : userOrId;
  const roleId = isObj ? userOrId.roleId : undefined;

  if (userId === undefined || userId === null || userId === '') {
    throw new Error('Cannot sign JWT without user id');
  }

  const payload = {
    sub: String(userId),
    id: Number.isFinite(Number(userId)) ? Number(userId) : userId,
    ...(roleId ? { roleId } : {}),
  };

  return jwt.sign(payload, secret, {
    issuer,
    expiresIn,
  });
}

function verifyAccessToken(token, options = {}) {
  const secret = options.secret || getJwtSecret();
  const issuer = options.issuer || getJwtIssuer();

  return jwt.verify(token, secret, { issuer });
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  getJwtSecret,
  getJwtIssuer,
  getJwtExpiresIn,
};

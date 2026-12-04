'use strict';

const db = require('../models');
const { verifyAccessToken } = require('../utils/jwt');
const { serializeUser } = require('../utils/serializer');
const { ADMIN_ROLES, ROLES, SHIPPER_ROLES, USER_STATUS } = require('../utils/constants');

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

async function resolveAuthenticatedUser(token) {
  const decoded = verifyAccessToken(token);
  const userId = decoded.sub || decoded.id;
  if (!userId) {
    return { error: 'Invalid token payload', status: 401 };
  }

  const user = await db.User.findOne({
    where: { id: userId },
    raw: true,
  });

  if (!user) {
    return { error: 'User account not found', status: 401 };
  }

  if (user.statusId !== USER_STATUS.ACTIVE) {
    return { error: 'User account is inactive or suspended', status: 401 };
  }

  return { user: serializeUser(user) };
}

/**
 * Validates `Authorization: Bearer <jwt>`, checks user exists and statusId === 'S1',
 * and attaches safe serialized user object to `req.user`.
 */
async function verifyTokenUser(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        errCode: 401,
        errMessage: 'Authentication required. Missing Bearer token.',
      });
    }

    let resolved;
    try {
      resolved = await resolveAuthenticatedUser(token);
    } catch (jwtErr) {
      const isTokenError =
        jwtErr.name === 'JsonWebTokenError' ||
        jwtErr.name === 'TokenExpiredError' ||
        jwtErr.name === 'NotBeforeError';
      if (isTokenError) {
        return res.status(401).json({
          errCode: 401,
          errMessage: jwtErr.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token',
        });
      }
      throw jwtErr;
    }

    if (resolved.error) {
      return res.status(resolved.status).json({
        errCode: resolved.status,
        errMessage: resolved.error,
      });
    }

    req.user = resolved.user;
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireRoles(allowedRoles, forbiddenMessage = 'Forbidden: insufficient permissions') {
  return (req, res, next) => {
    verifyTokenUser(req, res, (err) => {
      if (err) return next(err);
      if (!req.user || !allowedRoles.includes(req.user.roleId)) {
        return res.status(403).json({
          errCode: 403,
          errMessage: forbiddenMessage,
        });
      }
      return next();
    });
  };
}

const verifyTokenAdmin = requireRoles(ADMIN_ROLES, 'Forbidden: Admin or Staff access required');
const verifyTokenSuperAdmin = requireRoles([ROLES.ADMIN], 'Forbidden: Super Admin (R1) access required');
const verifyTokenShipper = requireRoles(SHIPPER_ROLES, 'Forbidden: Shipper or Admin access required');

/**
 * Attaches `req.user` if a valid Bearer token is present; otherwise continues unauthenticated.
 */
async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    try {
      const resolved = await resolveAuthenticatedUser(token);
      req.user = resolved.user || null;
    } catch {
      req.user = null;
    }
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

module.exports = {
  extractBearerToken,
  verifyTokenUser,
  verifyTokenAdmin,
  verifyTokenSuperAdmin,
  verifyTokenShipper,
  optionalAuth,
};

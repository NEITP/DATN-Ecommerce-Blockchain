'use strict';

const SENSITIVE_USER_FIELDS = Object.freeze([
  'password',
  'usertoken',
  'verifyEmailToken',
  'verifyEmailExpiresAt',
  'resetPasswordToken',
  'resetPasswordExpiresAt',
]);

function toPlain(record) {
  if (!record) return null;
  if (typeof record.get === 'function') {
    return record.get({ plain: true });
  }
  if (typeof record.toJSON === 'function') {
    return record.toJSON();
  }
  return { ...record };
}

function normalizeImage(image) {
  if (image === null || image === undefined || image === '') {
    return '';
  }
  if (Buffer.isBuffer(image)) {
    return image.toString('utf8');
  }
  if (typeof image === 'object' && image.type === 'Buffer' && Array.isArray(image.data)) {
    return Buffer.from(image.data).toString('utf8');
  }
  return String(image);
}

/**
 * Strips all sensitive credentials/tokens from any user record and normalizes avatar image.
 */
function serializeUser(user) {
  if (!user) return null;
  const plain = toPlain(user);
  for (const field of SENSITIVE_USER_FIELDS) {
    delete plain[field];
  }
  if ('image' in plain) {
    plain.image = normalizeImage(plain.image);
  }
  return plain;
}

/**
 * Formats an OrderProduct object for API responses:
 * - Preserves both modern `isPaymentOnline` (boolean) and legacy `isPaymentOnlien` (0/1)
 * - Strips sensitive user/shipper fields if included
 * - Normalizes delivery proof image
 */
function formatOrderCompat(order) {
  if (!order) return null;
  const plain = toPlain(order);

  const isOnline = Boolean(plain.isPaymentOnline);
  plain.isPaymentOnline = isOnline;
  plain.isPaymentOnlien = isOnline ? 1 : 0;

  if ('image' in plain) {
    plain.image = normalizeImage(plain.image);
  }
  if (plain.userData) {
    plain.userData = serializeUser(plain.userData);
  }
  if (plain.shipperData) {
    plain.shipperData = serializeUser(plain.shipperData);
  }
  if (plain.addressUser && plain.addressUser.userData) {
    plain.addressUser.userData = serializeUser(plain.addressUser.userData);
  }
  return plain;
}

module.exports = {
  SENSITIVE_USER_FIELDS,
  toPlain,
  normalizeImage,
  serializeUser,
  formatOrderCompat,
};

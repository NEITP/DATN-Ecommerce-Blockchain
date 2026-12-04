'use strict';

const ROLES = Object.freeze({
  ADMIN: 'R1',
  CUSTOMER: 'R2',
  SHIPPER: 'R3',
  STAFF: 'R4',
});

const ADMIN_ROLES = Object.freeze([ROLES.ADMIN, ROLES.STAFF]);
const SHIPPER_ROLES = Object.freeze([ROLES.ADMIN, ROLES.SHIPPER, ROLES.STAFF]);

const USER_STATUS = Object.freeze({
  ACTIVE: 'S1',
  INACTIVE: 'S2',
});

const PRODUCT_STATUS = Object.freeze({
  ACTIVE: 'S1',
  INACTIVE: 'S2',
});

const ORDER_STATUS = Object.freeze({
  PENDING_CONFIRM: 'S3',
  CONFIRMED: 'S4',
  SHIPPING: 'S5',
  DELIVERED: 'S6',
  CANCELLED: 'S7',
});

const PAYMENT_METHODS = Object.freeze({
  COD: 'COD',
  PAYPAL: 'PAYPAL',
  VNPAY: 'VNPAY',
});

const PAYMENT_STATUS = Object.freeze({
  UNPAID: 'UNPAID',
  PENDING: 'PENDING',
  PAID: 'PAID',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
});

const EXCHANGE_RATES = Object.freeze({
  USD: Number(process.env.USD_EXCHANGE_RATE) || 24300,
});

const TOKEN_TTL_MS = Object.freeze({
  VERIFY_EMAIL: 15 * 60 * 1000, // 15 minutes
  RESET_PASSWORD: 15 * 60 * 1000, // 15 minutes
});

module.exports = {
  ROLES,
  ADMIN_ROLES,
  SHIPPER_ROLES,
  USER_STATUS,
  PRODUCT_STATUS,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  EXCHANGE_RATES,
  TOKEN_TTL_MS,
};

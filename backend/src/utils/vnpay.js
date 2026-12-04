'use strict';

const crypto = require('crypto');

/**
 * Formats a Date into VNPay's required `YYYYMMDDHHmmss` in Asia/Ho_Chi_Minh (UTC+7).
 */
function formatVnpayDate(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    parts[part.type] = part.value;
  }
  // Guard against midnight "24" edge case in some ICU implementations
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return `${parts.year}${parts.month}${parts.day}${hour}${parts.minute}${parts.second}`;
}

/**
 * Sorts VNPay parameters alphabetically and URL-encodes values using '+' for spaces
 * per VNPay v2.1.0 specification.
 */
function sortVnpayParams(obj) {
  const sorted = {};
  const keys = Object.keys(obj || {})
    .filter((k) => obj[k] !== undefined && obj[k] !== null && obj[k] !== '')
    .sort();

  for (const key of keys) {
    const encodedKey = encodeURIComponent(key);
    const encodedValue = encodeURIComponent(String(obj[key])).replace(/%20/g, '+');
    sorted[encodedKey] = encodedValue;
  }
  return sorted;
}

function buildQueryString(sortedParams) {
  return Object.keys(sortedParams)
    .map((key) => `${key}=${sortedParams[key]}`)
    .join('&');
}

function signVnpayParams(sortedParams, secretKey) {
  if (!secretKey) {
    throw new Error('VNP_HASHSECRET is not configured');
  }
  const signData = buildQueryString(sortedParams);
  return crypto
    .createHmac('sha512', secretKey)
    .update(Buffer.from(signData, 'utf-8'))
    .digest('hex');
}

function buildVnpayPaymentUrl({
  amountVnd,
  txnRef,
  orderInfo = 'Thanh toan don hang',
  orderType = 'other',
  ipAddr = '127.0.0.1',
  bankCode = '',
  locale = 'vn',
  tmnCode = process.env.VNP_TMNCODE,
  secretKey = process.env.VNP_HASHSECRET,
  vnpUrl = process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  returnUrl = process.env.VNP_RETURNURL,
  now = new Date(),
}) {
  if (!tmnCode || !secretKey || !returnUrl) {
    throw new Error('VNPay environment variables (VNP_TMNCODE, VNP_HASHSECRET, VNP_RETURNURL) are not fully configured');
  }

  const numericAmount = Math.round(Number(amountVnd));
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('VNPay amount must be a positive VND amount');
  }

  const normalizedIp = String(ipAddr || '127.0.0.1').split(',')[0].trim();
  const cleanIp = normalizedIp === '::1' ? '127.0.0.1' : normalizedIp.replace(/^::ffff:/, '');

  const createDate = formatVnpayDate(now);
  const expireDate = formatVnpayDate(new Date(now.getTime() + 15 * 60 * 1000));

  const rawParams = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Locale: locale || 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: String(txnRef),
    vnp_OrderInfo: String(orderInfo || `Thanh toan don hang ${txnRef}`),
    vnp_OrderType: String(orderType || 'other'),
    vnp_Amount: numericAmount * 100,
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: cleanIp,
    vnp_CreateDate: createDate,
    vnp_ExpireDate: expireDate,
  };

  if (bankCode && String(bankCode).trim() !== '') {
    rawParams.vnp_BankCode = String(bankCode).trim();
  }

  const sortedParams = sortVnpayParams(rawParams);
  const secureHash = signVnpayParams(sortedParams, secretKey);
  sortedParams.vnp_SecureHash = secureHash;

  const url = `${vnpUrl}?${buildQueryString(sortedParams)}`;
  return { url, txnRef: String(txnRef), createDate, params: sortedParams };
}

/**
 * Verifies VNPay HMAC-SHA512 signature using timing-safe comparison.
 */
function verifyVnpaySignature(rawParams, secretKey = process.env.VNP_HASHSECRET) {
  if (!rawParams || typeof rawParams !== 'object' || !secretKey) {
    return false;
  }

  const receivedHash = rawParams.vnp_SecureHash;
  if (typeof receivedHash !== 'string' || !/^[0-9a-fA-F]{128}$/.test(receivedHash)) {
    return false;
  }

  const paramsToSign = { ...rawParams };
  delete paramsToSign.vnp_SecureHash;
  delete paramsToSign.vnp_SecureHashType;

  const sortedParams = sortVnpayParams(paramsToSign);
  const expectedHash = signVnpayParams(sortedParams, secretKey);

  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), 'hex');
  const expectedBuf = Buffer.from(expectedHash.toLowerCase(), 'hex');
  if (receivedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(receivedBuf, expectedBuf);
}

/**
 * Full verification of VNPay callback/return payload:
 * - Signature valid via timingSafeEqual
 * - vnp_ResponseCode === '00'
 * - vnp_TransactionStatus === '00'
 * - vnp_Amount matches expectedAmountVnd * 100
 */
function validateVnpayCallback(rawParams, { expectedAmountVnd, secretKey = process.env.VNP_HASHSECRET } = {}) {
  if (!verifyVnpaySignature(rawParams, secretKey)) {
    return { valid: false, reason: 'Invalid VNPay signature', code: '97' };
  }

  if (expectedAmountVnd !== undefined && expectedAmountVnd !== null) {
    const receivedAmount = Number(rawParams.vnp_Amount);
    const expectedAmount = Math.round(Number(expectedAmountVnd) * 100);
    if (!Number.isFinite(receivedAmount) || receivedAmount !== expectedAmount) {
      return { valid: false, reason: 'Invalid VNPay amount', code: '04' };
    }
  }

  if (String(rawParams.vnp_ResponseCode) !== '00') {
    return {
      valid: false,
      reason: `VNPay payment failed (responseCode=${rawParams.vnp_ResponseCode})`,
      code: String(rawParams.vnp_ResponseCode || '99'),
      paymentFailed: true,
    };
  }

  if (String(rawParams.vnp_TransactionStatus) !== '00') {
    return {
      valid: false,
      reason: `VNPay transaction not completed (transactionStatus=${rawParams.vnp_TransactionStatus})`,
      code: String(rawParams.vnp_TransactionStatus || '99'),
      paymentFailed: true,
    };
  }

  return { valid: true, code: '00' };
}

module.exports = {
  formatVnpayDate,
  sortVnpayParams,
  signVnpayParams,
  buildVnpayPaymentUrl,
  verifyVnpaySignature,
  validateVnpayCallback,
};

'use strict';

/**
 * Parses legacy timestamp strings (ms or s) as well as ISO/date strings.
 */
function parseFlexibleTimestamp(val) {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val.getTime();
  }
  const str = String(val).trim();
  if (/^\d+$/.test(str)) {
    const num = Number(str);
    // Treat 10-digit values as seconds, 13-digit as milliseconds
    return str.length <= 10 ? num * 1000 : num;
  }
  const parsed = Date.parse(str);
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Checks whether `nowMs` falls within [voucher.fromDate, voucher.toDate].
 */
function validateVoucherWindow(voucher, nowMs = Date.now()) {
  if (!voucher) {
    return { valid: false, reason: 'Voucher not found' };
  }
  const fromMs = parseFlexibleTimestamp(voucher.fromDate);
  const toMs = parseFlexibleTimestamp(voucher.toDate);

  if (fromMs !== null && nowMs < fromMs) {
    return { valid: false, reason: 'Voucher is not yet active' };
  }
  if (toMs !== null && nowMs > toMs) {
    return { valid: false, reason: 'Voucher has expired' };
  }
  return { valid: true };
}

/**
 * Pure server-side voucher discount calculator.
 * Always clamps discount to [0, subtotal] so order total is never negative.
 */
function calculateVoucherDiscount(subtotal, typeVoucher) {
  const safeSubtotal = Math.max(0, Math.round(Number(subtotal) || 0));
  if (!typeVoucher) {
    return { valid: true, discount: 0 };
  }

  const minValue = Number(typeVoucher.minValue) || 0;
  if (safeSubtotal < minValue) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum order value for this voucher is ${minValue}`,
    };
  }

  const value = Math.max(0, Number(typeVoucher.value) || 0);
  const maxValue = Math.max(0, Number(typeVoucher.maxValue) || 0);
  const kind = String(typeVoucher.typeVoucher || '').toLowerCase();

  let discount = 0;
  if (kind === 'percent') {
    const pctDiscount = Math.round((safeSubtotal * Math.min(value, 100)) / 100);
    discount = maxValue > 0 ? Math.min(pctDiscount, maxValue) : pctDiscount;
  } else {
    // Fixed cash discount (supports legacy rows where value or maxValue carries cash amount)
    const cashDiscount = value > 0 ? value : maxValue;
    discount = maxValue > 0 ? Math.min(cashDiscount, maxValue) : cashDiscount;
  }

  discount = Math.min(Math.max(0, Math.round(discount)), safeSubtotal);
  return { valid: true, discount };
}

/**
 * Pure order total calculator given server-fetched item prices, shippingFee, and optional typeVoucher.
 */
function computeOrderTotals({ items = [], shippingFee = 0, typeVoucher = null }) {
  let subtotal = 0;
  for (const item of items) {
    const qty = Number(item.quantity);
    const unitPrice = Number(item.unitPrice ?? item.realPrice ?? 0);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error('Item quantity must be a positive integer');
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Error('Item price must be a non-negative number');
    }
    subtotal += Math.round(unitPrice) * qty;
  }

  const safeShipping = Math.max(0, Math.round(Number(shippingFee) || 0));
  const discountResult = calculateVoucherDiscount(subtotal, typeVoucher);
  if (!discountResult.valid) {
    return {
      valid: false,
      reason: discountResult.reason,
      subtotal,
      discountAmount: 0,
      shippingFee: safeShipping,
      totalPrice: subtotal + safeShipping,
    };
  }

  const discountAmount = discountResult.discount;
  const totalPrice = Math.max(0, subtotal - discountAmount + safeShipping);

  return {
    valid: true,
    subtotal,
    discountAmount,
    shippingFee: safeShipping,
    totalPrice,
  };
}

module.exports = {
  parseFlexibleTimestamp,
  validateVoucherWindow,
  calculateVoucherDiscount,
  computeOrderTotals,
};

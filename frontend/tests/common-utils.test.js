import test from 'node:test';
import assert from 'node:assert/strict';
import pricing from '../../backend/src/utils/pricing.js';
import {
  getAuthToken, safeParseUser, clearAuthStorage, resolveImageUrl,
  calculateDiscountedPrice, getEstimatedUnitPrice, calculateCartSubtotal, calculateCheckoutEstimate,
  isVoucherEligible, getOrderTotal, getOrderUnitPrice,
} from '../src/utils/CommonUtils.js';

function storage(values = {}) {
  const data = new Map(Object.entries(values));
  return {
    getItem: (key) => data.has(key) ? data.get(key) : null,
    removeItem: (key) => data.delete(key),
  };
}

test('getAuthToken handles missing and quoted tokens', () => {
  globalThis.localStorage = storage();
  assert.equal(getAuthToken(), null);
  globalThis.localStorage = storage({ token: '"abc"' });
  assert.equal(getAuthToken(), 'abc');
  globalThis.localStorage = { getItem() { throw new Error('blocked'); } };
  assert.equal(getAuthToken(), null);
});

test('safeParseUser rejects invalid data', () => {
  for (const raw of [null, '', 'undefined', 'null', '{', '{}', '[]']) {
    globalThis.localStorage = storage({ userData: raw });
    assert.equal(safeParseUser(), null);
  }
  globalThis.localStorage = storage({ userData: JSON.stringify({ id: 7, name: 'Test' }) });
  assert.deepEqual(safeParseUser(), { id: 7, name: 'Test' });
});

test('clearAuthStorage removes only auth keys', () => {
  globalThis.localStorage = storage({ userData: '{}', token: 'abc', other: 'keep' });
  clearAuthStorage();
  assert.equal(localStorage.getItem('userData'), null);
  assert.equal(localStorage.getItem('token'), null);
  assert.equal(localStorage.getItem('other'), 'keep');
  globalThis.localStorage = { removeItem() { throw new Error('blocked'); } };
  assert.doesNotThrow(clearAuthStorage);
});

test('resolveImageUrl handles fallback and common paths', () => {
  assert.equal(resolveImageUrl(null, '/fallback.png'), '/fallback.png');
  assert.equal(resolveImageUrl('  ', '/fallback.png'), '/fallback.png');
  assert.equal(resolveImageUrl('https://example.com/a.png'), 'https://example.com/a.png');
  assert.equal(resolveImageUrl('uploads/a.png'), '/uploads/a.png');
  assert.equal(resolveImageUrl('/uploads/a.png'), '/uploads/a.png');
});

test('missing voucher preserves subtotal', () => assert.equal(calculateDiscountedPrice('100', null), 100));
const voucher = (typeVoucher, value, maxValue) => ({ typeVoucherOfVoucherData: { typeVoucher, value, maxValue } });
test('percent voucher applies percentage', () => assert.equal(calculateDiscountedPrice(100, voucher('percent', 20)), 80));
test('percent voucher respects cap', () => assert.equal(calculateDiscountedPrice(100, voucher('percent', 50, 20)), 80));
test('fixed voucher cannot make total negative', () => assert.equal(calculateDiscountedPrice(20, voucher('fixed', 30)), 0));
test('nested voucher data is supported', () => assert.equal(calculateDiscountedPrice(100, { voucherData: voucher('fixed', 30) }), 70));

test('voucher estimates match backend discount rules', () => {
  const cases = [
    [100.5, { typeVoucher: 'percent', value: 10 }],
    [200, { typeVoucher: 'PERCENT', value: 30 }],
    [100, { typeVoucher: 'percent', value: 150 }],
    [100, { typeVoucher: 'percent', value: -10, maxValue: -5 }],
    [200, { typeVoucher: 'fixed', value: -5, maxValue: 20 }],
    [100.2, { typeVoucher: 'fixed', value: 10.7 }],
    [100, { typeVoucher: 'percent', value: 20, minValue: 120 }],
  ];
  for (const [subtotal, typeInfo] of cases) {
    const safeSubtotal = Math.max(0, Math.round(Number(subtotal) || 0));
    const { discount } = pricing.calculateVoucherDiscount(subtotal, typeInfo);
    assert.equal(calculateDiscountedPrice(subtotal, { typeVoucherOfVoucherData: typeInfo }), safeSubtotal - discount);
  }
});

test('cart unit estimate rounds discounted price and uses server fallback', () => {
  assert.equal(getEstimatedUnitPrice({ discountPrice: 10.6, originalPrice: 20 }), 11);
  assert.equal(getEstimatedUnitPrice({ discountPrice: 0, originalPrice: 12.4 }), 12);
  assert.equal(getEstimatedUnitPrice({}), 0);
});

test('cart subtotal rounds each unit before multiplying quantities', () => {
  const items = [
    { productDetail: { discountPrice: 10.6 }, quantity: 2 },
    { productDetail: { discountPrice: 0, originalPrice: 5.4 }, quantity: 3 },
  ];
  assert.equal(calculateCartSubtotal(items), 37);
});

test('empty cart estimate is zero', () => {
  assert.equal(calculateCartSubtotal([]), 0);
  assert.equal(calculateCartSubtotal(null), 0);
});

test('checkout estimates match backend totals for valid cart prices', () => {
  const cart = [
    { productDetail: { discountPrice: 10.6, originalPrice: 20 }, quantity: 2 },
    { productDetail: { discountPrice: 0, originalPrice: 5.4 }, quantity: 3 },
  ];
  const items = [{ unitPrice: 10.6, quantity: 2 }, { unitPrice: 5.4, quantity: 3 }];
  const cases = [
    [5.6, null],
    [5.6, { typeVoucher: 'percent', value: 20, maxValue: 5 }],
    [20, { typeVoucher: 'fixed', value: 50, minValue: 45 }],
    [-5, { typeVoucher: 'fixed', value: 10 }],
  ];
  for (const [shippingFee, typeInfo] of cases) {
    const backend = pricing.computeOrderTotals({ items, shippingFee, typeVoucher: typeInfo });
    const voucherData = typeInfo ? { voucherData: { typeVoucherOfVoucherData: typeInfo } } : null;
    const estimate = calculateCheckoutEstimate(cart, shippingFee, voucherData);
    assert.deepEqual(estimate, {
      subtotal: backend.subtotal,
      discountAmount: backend.discountAmount,
      shippingFee: backend.shippingFee,
      totalPrice: backend.totalPrice,
    });
  }
});

test('voucher eligibility matches exact backend time boundaries, quota and minimum subtotal', () => {
  const start = Date.UTC(2026, 1, 4, 10);
  const end = start + 3600000;
  const data = {
    fromDate: String(start / 1000), toDate: new Date(end).toISOString(),
    amount: 5, usedAmount: 4, typeVoucherOfVoucherData: { minValue: 100 },
  };
  for (const now of [start - 1, start, end, end + 1]) {
    assert.equal(isVoucherEligible(data, 100, now), pricing.validateVoucherWindow(data, now).valid);
  }
  assert.equal(isVoucherEligible({ ...data, fromDate: String(start) }, 100, start), true);
  assert.equal(isVoucherEligible(data, 99, start), false);
  assert.equal(isVoucherEligible({ ...data, usedAmount: 5 }, 100, start), false);
});

test('order history uses saved totals and unit prices even when catalogue prices change', () => {
  const line = { realPrice: '150', productDetail: { discountPrice: 500 }, quantity: 2 };
  const order = { orderDetail: [line], shippingFee: 0, typeShipData: { price: 50 },
    discountAmount: 20, voucherData: voucher('percent', 50) };
  assert.equal(getOrderUnitPrice(line), 150);
  assert.equal(getOrderUnitPrice({ ...line, realPrice: 0 }), 0);
  assert.equal(getOrderTotal({ ...order, totalPrice: '270' }), 270);
  assert.equal(getOrderTotal({ ...order, totalPrice: 0 }), 0);
  assert.equal(getOrderTotal(order), 280);
  assert.equal(getOrderTotal({ ...order, discountAmount: null, shippingFee: null }), 200);
  assert.equal(getOrderTotal({ orderDetail: [{ quantity: 2, productDetail: { originalPrice: 25 } }] }), 50);
});

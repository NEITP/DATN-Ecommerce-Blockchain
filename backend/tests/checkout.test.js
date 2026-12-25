'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { quantitiesByVariant, assertCartMatches } = require('../src/utils/checkout');

const cart = quantitiesByVariant([
  { productdetailsizeId: 12, quantity: 2 },
  { productdetailsizeId: 18, quantity: 1 },
]);

test('checkout compares quantities by variant, independent of order, duplicates and client prices', () => {
  const items = [
    { productDetailSizeId: 18, quantity: '1', unitPrice: 1 },
    { productDetailSizeId: 12, quantity: 1 },
    { productDetailSizeId: 12, quantity: 1 },
  ];
  assert.doesNotThrow(() => assertCartMatches(items, cart));
  assert.deepEqual(quantitiesByVariant([{ productId: '12', quantity: '2' }]), new Map([[12, 2]]));
});

test('checkout rejects missing, additional or modified variants and replay after checkout', () => {
  const items = [{ productDetailSizeId: 12, quantity: 2 }, { productDetailSizeId: 18, quantity: 1 }];
  for (const changed of [items.slice(1), [...items, { productDetailSizeId: 22, quantity: 1 }],
    [items[0], { productDetailSizeId: 18, quantity: 2 }]]) {
    assert.throws(() => assertCartMatches(changed, cart), { statusCode: 409, errCode: 13 });
  }
  assert.throws(() => assertCartMatches(items, new Map()), { statusCode: 409 });
});

test('invalid checkout data never falls back to a different cart or truncated quantities', () => {
  for (const invalid of [null, {}, [], [null]]) {
    assert.throws(() => assertCartMatches(invalid, cart), { statusCode: 400 });
  }
  for (const value of [0, -1, 1.5, '2x', true, [], Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => quantitiesByVariant([{ productDetailSizeId: 1, quantity: value }]), { statusCode: 400 });
    assert.throws(() => quantitiesByVariant([{ productDetailSizeId: value, quantity: 1 }]), { statusCode: 400 });
  }
});

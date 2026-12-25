'use strict';

const { AppError } = require('./errors');

function positiveInteger(value) {
  const number = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

// Merge quantities before locking variants. Never read order prices from the client.
function quantitiesByVariant(items) {
  const quantities = new Map();
  for (const item of items) {
    const id = positiveInteger(item?.productDetailSizeId ?? item?.productdetailsizeId ?? item?.productId);
    const qty = positiveInteger(item?.quantity);
    if (!id || !qty) {
      throw new AppError('Invalid product variant ID or quantity', { errCode: 5 });
    }
    const total = (quantities.get(id) || 0) + qty;
    if (!Number.isSafeInteger(total)) {
      throw new AppError('Invalid total quantity', { errCode: 5 });
    }
    quantities.set(id, total);
  }
  return quantities;
}

function assertCartMatches(items, cart) {
  if (!Array.isArray(items) || !items.length) {
    throw new AppError('Order must contain at least one item', { errCode: 4 });
  }
  const expected = quantitiesByVariant(items);
  if (expected.size !== cart.size || [...expected].some(([id, qty]) => cart.get(id) !== qty)) {
    throw new AppError('Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại trước khi đặt hàng.', {
      statusCode: 409,
      errCode: 13,
    });
  }
}

module.exports = { positiveInteger, quantitiesByVariant, assertCartMatches };

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

process.env.NODE_ENV = 'test';
process.env.BLOCKCHAIN_ENABLED = 'false';

const SRC_ROOT = path.resolve(__dirname, '..', 'src');

function collectJsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

test('All modules in src/ load with zero syntax, import, or export errors', () => {
  const files = collectJsFiles(SRC_ROOT);
  assert.ok(files.length >= 60, `Expected at least 60 source files, found ${files.length}`);

  for (const filePath of files) {
    const relPath = path.relative(SRC_ROOT, filePath);
    let loaded;
    assert.doesNotThrow(() => {
      loaded = require(filePath);
    }, `Failed to require src/${relPath}`);
    assert.ok(
      loaded !== undefined && loaded !== null,
      `Module src/${relPath} exported null/undefined`
    );
  }
});

test('Express router in src/routes/api.js mounts all expected endpoints with valid handler functions', () => {
  const apiRouter = require('../src/routes/api');
  assert.equal(typeof apiRouter, 'function');
  assert.ok(Array.isArray(apiRouter.stack));

  const registeredRoutes = new Set();
  for (const layer of apiRouter.stack) {
    if (!layer.route) continue;
    const routePath = layer.route.path;
    const methods = Object.keys(layer.route.methods).filter((m) => layer.route.methods[m]);
    for (const method of methods) {
      registeredRoutes.add(`${method.toUpperCase()} ${routePath}`);
    }
    for (const routeLayer of layer.route.stack) {
      assert.equal(
        typeof routeLayer.handle,
        'function',
        `Handler for ${methods.join(',').toUpperCase()} ${routePath} is not a function`
      );
    }
  }

  const requiredEndpoints = [
    'GET /health',
    'POST /upload',
    'POST /create-new-user',
    'POST /login',
    'POST /auth/social-login',
    'POST /auth/register-phone',
    'PUT /update-user',
    'DELETE /delete-user',
    'POST /changepassword',
    'GET /get-all-user',
    'GET /get-detail-user-by-id',
    'POST /send-verify-email',
    'POST /verify-email',
    'POST /send-forgotpassword-email',
    'POST /forgotpassword-email',
    'GET /check-phonenumber-email',
    'GET /get-new-blog',
    'DELETE /delete-address-user',
    'PUT /edit-address-user',
    'POST /create-new-order',
    'GET /get-all-order',
    'GET /get-detail-order',
    'PUT /update-status-order',
    'POST /payment-order',
    'POST /payment-order-success',
    'POST /payment-order-vnpay',
    'GET /vnpay_ipn',
    'POST /vnpay_return',
    'POST /payment-order-vnpay-success',
    'PUT /confirm-order',
    'GET /get-all-order-by-shipper',
    'PUT /update-image-order',
    'GET /get-all-receipt',
    'GET /get-detail-receipt',
    'GET /get-all-supplier',
    'GET /get-detail-supplier',
    'GET /get-all-voucher-by-userid',
    'GET /get-product-shopcart',
    'GET /get-all-blockchainlog',
    'GET /get-all-blockchainlogLC',
    'POST /blockchain/sync',
    'GET /blockchain/verify/:id',
  ];

  for (const endpoint of requiredEndpoints) {
    assert.ok(
      registeredRoutes.has(endpoint),
      `Missing required API route: ${endpoint}`
    );
  }
});

test('Sequelize models index loads all 23 domain models', () => {
  const db = require('../src/models');
  const expectedModels = [
    'AddressUser',
    'Allcode',
    'Banner',
    'BlockchainLog',
    'Blog',
    'Comment',
    'Message',
    'OrderDetail',
    'OrderProduct',
    'Product',
    'ProductDetail',
    'ProductDetailSize',
    'ProductImage',
    'Receipt',
    'ReceiptDetail',
    'RoomMessage',
    'ShopCart',
    'Supplier',
    'TypeShip',
    'TypeVoucher',
    'User',
    'Voucher',
    'VoucherUsed',
  ];

  for (const modelName of expectedModels) {
    assert.ok(db[modelName], `Missing Sequelize model: ${modelName}`);
  }
});

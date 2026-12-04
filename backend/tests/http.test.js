'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.BLOCKCHAIN_ENABLED = 'false';
process.env.CORS_ORIGINS = 'http://localhost:5000,http://127.0.0.1:5000';

const app = require('../src/app');
const { sequelize } = require('../src/config/database');

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await sequelize.close().catch(() => {});
});

test('GET /api/health returns 200 with structured db & blockchain health and Helmet security headers', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);

  // Verify Helmet security headers
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin');
  assert.equal(res.headers.get('x-powered-by'), null);

  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.ok(body.timestamp);
  assert.ok(body.db && typeof body.db === 'object');
  assert.ok(body.blockchain && typeof body.blockchain === 'object');
  assert.equal(body.blockchain.enabled, false);
});

test('CORS enforces configured origin allowlist', async () => {
  const allowedRes = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'http://localhost:5000' },
  });
  assert.equal(allowedRes.status, 200);
  assert.equal(allowedRes.headers.get('access-control-allow-origin'), 'http://localhost:5000');

  const blockedRes = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://evil-untrusted-origin.example' },
  });
  assert.equal(blockedRes.status, 403);
  const body = await blockedRes.json();
  assert.equal(body.errCode, 403);
});

test('Protected endpoints reject unauthenticated requests with HTTP 401', async () => {
  const protectedEndpoints = [
    { method: 'GET', path: '/api/get-all-order' },
    { method: 'GET', path: '/api/get-detail-user-by-id?id=1' },
    { method: 'GET', path: '/api/get-all-receipt' },
    { method: 'GET', path: '/api/get-all-blockchainlog' },
    { method: 'GET', path: '/api/get-all-user' },
    { method: 'GET', path: '/api/get-all-blockchainlogLC' },
    { method: 'POST', path: '/api/blockchain/sync' },
    { method: 'GET', path: '/api/blockchain/verify/1' },
    { method: 'GET', path: '/api/get-all-voucher-by-userid' },
    { method: 'GET', path: '/api/get-product-shopcart' },
    { method: 'DELETE', path: '/api/delete-user' },
    { method: 'PUT', path: '/api/confirm-order' },
  ];

  for (const ep of protectedEndpoints) {
    const res = await fetch(`${baseUrl}${ep.path}`, { method: ep.method });
    assert.equal(
      res.status,
      401,
      `Expected 401 for unauthenticated ${ep.method} ${ep.path}, got ${res.status}`
    );
    const body = await res.json();
    assert.equal(body.errCode, 401);
  }
});

test('Protected endpoints reject malformed or invalid Bearer tokens with HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/get-all-order`, {
    headers: { Authorization: 'Bearer not-a-valid-jwt-token' },
  });
  assert.equal(res.status, 401);
  const body = await res.json();
  assert.equal(body.errCode, 401);
});

test('Unknown routes return 404 JSON from notFoundHandler', async () => {
  const res1 = await fetch(`${baseUrl}/api/non-existent-endpoint`);
  assert.equal(res1.status, 404);
  const body1 = await res1.json();
  assert.equal(body1.errCode, 404);
  assert.match(body1.errMessage, /Route not found/i);

  const res2 = await fetch(`${baseUrl}/totally-unknown-path`);
  assert.equal(res2.status, 404);
  const body2 = await res2.json();
  assert.equal(body2.errCode, 404);
});

test('Malformed JSON request body returns clean HTTP 400 error', async () => {
  const res = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"email": "broken-json',
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.errCode, 400);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-metrics-check-1234567890';

const app = require('../src/app');

test('GET /metrics returns Prometheus text exposition outside /api', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fetch(`http://127.0.0.1:${port}/api/health`);
    const res = await fetch(`http://127.0.0.1:${port}/metrics`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/plain/);
    const text = await res.text();
    assert.match(text, /datn_process_uptime_seconds/);
    assert.match(text, /datn_http_requests_total/);
    assert.match(text, /datn_http_errors_total/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

'use strict';

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');

process.env.NODE_ENV = 'test';
process.env.BLOCKCHAIN_ENABLED = 'false';

const app = require('../src/app');
const apiRouter = require('../src/routes/api');
const db = require('../src/models');

after(() => db.sequelize.close());

test('OpenAPI 3.0.3 spec documents every mounted route in src/routes/api.js and serves Swagger UI', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // 1. Fetch OpenAPI JSON specification
  const specRes = await fetch(`${baseUrl}/api/docs/openapi.json`);
  assert.equal(specRes.status, 200);
  const spec = await specRes.json();
  assert.equal(spec.openapi, '3.0.3');
  assert.ok(spec.info?.title && spec.info?.version);
  assert.ok(spec.components?.securitySchemes?.bearerAuth?.scheme === 'bearer');
  assert.ok(spec.paths && typeof spec.paths === 'object');

  // 2. Verify every single mounted route in api.js is documented in spec.paths (zero drift)
  const mounted = [];
  for (const layer of apiRouter.stack) {
    if (!layer.route) continue;
    const rawPath = layer.route.path;
    if (rawPath.startsWith('/docs')) continue;
    const openApiPath = '/api' + rawPath.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    for (const method of Object.keys(layer.route.methods)) {
      if (layer.route.methods[method]) {
        mounted.push({ method: method.toLowerCase(), path: openApiPath });
      }
    }
  }
  assert.ok(mounted.length >= 90, `expected >= 90 mounted API routes, found ${mounted.length}`);

  const missing = [];
  for (const { method, path } of mounted) {
    if (!spec.paths[path] || !spec.paths[path][method]) {
      missing.push(`${method.toUpperCase()} ${path}`);
    }
  }
  assert.deepEqual(missing, [], `Undocumented API routes found: ${missing.join(', ')}`);

  // 3. Verify interactive docs HTML & CSP-safe script load cleanly
  const htmlRes = await fetch(`${baseUrl}/api/docs`);
  assert.equal(htmlRes.status, 200);
  assert.match(htmlRes.headers.get('content-type') || '', /text\/html/i);
  const html = await htmlRes.text();
  assert.match(html, /OpenAPI|Swagger/i);
  assert.match(html, /\/api\/docs\/ui\.js/);

  const jsRes = await fetch(`${baseUrl}/api/docs/ui.js`);
  assert.equal(jsRes.status, 200);
  assert.match(jsRes.headers.get('content-type') || '', /javascript/i);
});

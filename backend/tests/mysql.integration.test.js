'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

test('seeded admin authenticates against MySQL', { skip: process.env.RUN_MYSQL_INTEGRATION !== '1' }, async (t) => {
  process.env.NODE_ENV = 'test';
  process.env.BLOCKCHAIN_ENABLED = 'false';
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  assert.ok(email && password, 'Set seed credentials for the integration test');
  const app = require('../src/app');
  const { sequelize } = require('../src/config/database');
  const server = http.createServer(app);
  t.after(async () => {
    if (server.listening) await new Promise((resolve) => server.close(resolve));
    await sequelize.close();
  });
  await sequelize.authenticate();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const [users] = await sequelize.query('SELECT email, password, roleId FROM users WHERE email = ?', { replacements: [email] });
  assert.equal(users.length, 1);
  assert.equal(users[0].roleId, 'R1');
  assert.notEqual(users[0].password, password);
  const login = (value) => fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: value }),
  });
  const rejected = await login(`${password}-wrong`);
  assert.equal(rejected.status, 401);
  assert.equal((await rejected.json()).errCode, 3);
  const accepted = await login(password);
  assert.equal(accepted.status, 200);
  const body = await accepted.json();
  assert.equal(body.errCode, 0);
  assert.equal(body.user.email, email);
  assert.equal(body.user.password, undefined);
  assert.ok(body.accessToken);
  const denied = await fetch(`${baseUrl}/api/get-all-user`);
  assert.equal(denied.status, 401);
  const authorized = await fetch(`${baseUrl}/api/get-all-user`, {
    headers: { Authorization: `Bearer ${body.accessToken}` },
  });
  assert.equal(authorized.status, 200);
});

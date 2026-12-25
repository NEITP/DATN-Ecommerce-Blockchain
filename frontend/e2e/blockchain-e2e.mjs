import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { chromium } from 'playwright-core';

// True browser-to-Ganache E2E: Customer COD checkout -> Ganache sync -> Admin 3-layer verify -> Tamper detection.
const backend = createRequire(new URL('../../backend/package.json', import.meta.url));
const blockchain = createRequire(new URL('../../blockchain/package.json', import.meta.url));

test('browser COD checkout -> real Ganache sync -> Admin 3-layer verify -> live tamper detection', {
  skip: process.env.RUN_CHAIN_INTEGRATION !== '1',
}, async (t) => {
  const env = process.env;
  assert.equal(env.NODE_ENV, 'test');
  assert.match(env.DB_NAME_TEST || '', /_test$/);
  assert.match(env.TEST_RPC_URL || '', /^http:\/\/127\.0\.0\.1:\d+$/);

  const deployDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eiser-e2e-chain-'));
  t.after(() => fs.rmSync(deployDir, { recursive: true, force: true }));

  Object.assign(env, {
    BLOCKCHAIN_ENABLED: 'true',
    BLOCKCHAIN_RPC_URL: env.TEST_RPC_URL,
    BLOCKCHAIN_CONTRACT_ADDRESS: '',
    BLOCKCHAIN_PRIVATE_KEY: '',
    BLOCKCHAIN_DEPLOYMENT_PATH: path.join(deployDir, 'deployment.json'),
    BLOCKCHAIN_SYNC_BATCH_SIZE: '20',
    SKIP_BLOCKCHAIN_AUDIT: 'false',
  });

  const { deploy } = blockchain('./scripts/deploy');
  await deploy({ rpcUrl: env.TEST_RPC_URL });

  const express = backend('express');
  const host = express();
  const server = host.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());

  const origin = `http://127.0.0.1:${server.address().port}`;
  env.CORS_ORIGINS = origin;

  const api = backend('./src/app');
  const db = backend('./src/models');
  const { initBlockchain, getBlockchainContext } = backend('./src/config/blockchain');
  const { signAccessToken } = backend('./src/utils/jwt');
  t.after(() => db.sequelize.close());
  t.after(() => getBlockchainContext().provider?.destroy());
  assert.equal(db.sequelize.getDatabaseName(), env.DB_NAME_TEST);
  await initBlockchain();

  host.use((req, res, next) => (req.path.startsWith('/api/') ? api(req, res) : next()));
  host.use(express.static('dist'));
  host.get('*', (_req, res) => res.sendFile(path.resolve('dist/index.html')));

  // Provision isolated customer, product, cart and locate seeded admin
  const key = randomUUID().slice(0, 8);
  const customer = await db.User.create({ email: `chain-e2e-${key}@example.test`, password: 'unused', roleId: 'R2' });
  const admin = await db.User.findOne({ where: { roleId: 'R1' } });
  assert.ok(admin, 'Seeded R1 admin required');
  const address = await db.AddressUser.create({ userId: customer.id, shipName: 'Khách E2E', shipAdress: 'Hà Nội' });
  const product = await db.Product.create({ name: `Giày kiểm chứng ${key}`, categoryId: 'GIAY', brandId: 'NIKE' });
  const detail = await db.ProductDetail.create({
    productId: product.id,
    nameDetail: 'Trắng',
    originalPrice: 500000,
    discountPrice: 400000,
  });
  const size = await db.ProductDetailSize.create({ productdetailId: detail.id, sizeId: 'SIZE_L', stock: 5 });
  await db.ShopCart.create({ userId: customer.id, productdetailsizeId: size.id, quantity: 1 });

  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());

  // 1. Customer places a COD order via browser UI
  const customerCtx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  t.after(() => customerCtx.close());
  const customerPage = await customerCtx.newPage();
  customerPage.setDefaultTimeout(10000);
  const customerErrors = [];
  customerPage.on('pageerror', (e) => customerErrors.push(e.message));
  await customerPage.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
  const customerToken = signAccessToken(customer);
  await customerPage.addInitScript(({ token, id }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userData', JSON.stringify({ id, roleId: 'R2', firstName: 'Khách' }));
  }, { token: customerToken, id: customer.id });

  await customerPage.goto(`${origin}/shopcart`);
  await customerPage.getByRole('radio', { name: /30\.000/ }).check();
  await customerPage.getByRole('button', { name: 'Đi đến thanh toán' }).click();
  await customerPage.getByText('Hà Nội', { exact: true }).waitFor();
  await customerPage.getByText('Thanh toán khi nhận hàng (COD)').click();
  const orderResponsePromise = customerPage.waitForResponse(`${origin}/api/create-new-order`);
  await customerPage.getByRole('button', { name: 'Đặt hàng', exact: true }).click();
  const orderResponse = await orderResponsePromise;
  assert.equal(orderResponse.status(), 201);
  const { data: order } = await orderResponse.json();
  await customerPage.waitForURL(`**/user/order/${customer.id}`);
  await customerPage.locator('.order-journey').first().waitFor();
  assert.deepEqual(customerErrors, []);

  // 2. Admin logs into Blockchain Audit dashboard, syncs to Ganache, and verifies 3/3 layers
  const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  t.after(() => adminCtx.close());
  const adminPage = await adminCtx.newPage();
  adminPage.setDefaultTimeout(10000);
  const adminErrors = [];
  adminPage.on('pageerror', (e) => adminErrors.push(e.message));
  await adminPage.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
  const adminToken = signAccessToken(admin);
  await adminPage.addInitScript(({ token, id }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userData', JSON.stringify({ id, roleId: 'R1', firstName: 'Admin' }));
  }, { token: adminToken, id: admin.id });

  await adminPage.goto(`${origin}/admin/BlockchainLogDB`);
  await adminPage.getByText('Đã kết nối', { exact: false }).waitFor();

  // Trigger sync through API via admin session (same action as Sync button)
  const syncRes = await adminPage.request.post(`${origin}/api/blockchain/sync`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(syncRes.status(), 200);
  const syncJson = await syncRes.json();
  assert.equal(syncJson.errCode, 0);
  assert.equal(syncJson.data.failed, 0);

  // Look up the order timeline in AuditDashboard UI
  await adminPage.locator('#audit-order').fill(String(order.id));
  await adminPage.getByRole('button', { name: 'Xem lịch sử' }).click();
  await adminPage.locator('.audit-trail li button').first().waitFor();
  await adminPage.locator('.audit-trail li button').first().click();
  await adminPage.getByText('Đã xác minh cả ba lớp, bao gồm hợp đồng trên chuỗi.').waitFor();
  await adminPage.getByText('Đã xác thực On-Chain').waitFor();
  await adminPage.getByRole('button', { name: 'Đóng' }).click();

  // 3. Simulate direct MySQL tampering on the isolated test log row and verify UI catches it
  const logRow = await db.BlockchainLog.findOne({
    where: { tableName: 'orderproducts', recordId: order.id, action: 'create' },
    order: [['id', 'ASC']],
  });
  assert.ok(logRow, 'Order audit log row must exist');
  const originalSnapshot = logRow.dataSnapshot;
  const tampered = JSON.stringify({ ...JSON.parse(originalSnapshot), totalPrice: 0 });
  try {
    await db.sequelize.query('UPDATE blockchainlogs SET dataSnapshot = ? WHERE id = ?', {
      replacements: [tampered, logRow.id],
    });
    await adminPage.locator('.audit-trail li button').first().click();
    await adminPage.getByText('Phát hiện dữ liệu không khớp.').waitFor();
    await adminPage.getByText('Không khớp On-Chain').waitFor();
    await adminPage.getByRole('button', { name: 'Đóng' }).click();
  } finally {
    await db.sequelize.query('UPDATE blockchainlogs SET dataSnapshot = ? WHERE id = ?', {
      replacements: [originalSnapshot, logRow.id],
    });
  }

  // 4. Confirm restored record verifies cleanly again
  await adminPage.locator('.audit-trail li button').first().click();
  await adminPage.getByText('Đã xác minh cả ba lớp, bao gồm hợp đồng trên chuỗi.').waitFor();
  assert.deepEqual(adminErrors, []);
});

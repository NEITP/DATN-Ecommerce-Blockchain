'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('COD checkout → offline queue → Ganache batch → three checks and a changed copy', {
  skip: process.env.RUN_CHAIN_INTEGRATION !== '1',
}, async t => {
  const env = process.env;
  assert.equal(env.NODE_ENV, 'test');
  assert.match(env.DB_NAME_TEST || '', /_test$/);
  assert.match(env.TEST_RPC_URL || '', /^http:\/\/127\.0\.0\.1:\d+$/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eiser-audit-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  Object.assign(env, {
    BLOCKCHAIN_ENABLED: 'true', BLOCKCHAIN_RPC_URL: 'http://127.0.0.1:1',
    BLOCKCHAIN_CONTRACT_ADDRESS: '', BLOCKCHAIN_PRIVATE_KEY: '',
    BLOCKCHAIN_DEPLOYMENT_PATH: path.join(dir, 'deployment.json'),
    BLOCKCHAIN_SYNC_BATCH_SIZE: '12', SKIP_BLOCKCHAIN_AUDIT: 'false',
  });
  const app = require('../src/app');
  const db = require('../src/models');
  const { signAccessToken } = require('../src/utils/jwt');
  const { getBlockchainContext } = require('../src/config/blockchain');
  const { syncPendingLogs } = require('../src/workers/blockchainSyncWorker');
  const { deploy } = require('../../blockchain/scripts/deploy');
  assert.ok(!env.DATABASE_URL);
  assert.equal(db.sequelize.getDatabaseName(), env.DB_NAME_TEST);
  t.after(() => db.sequelize.close());
  t.after(() => getBlockchainContext().provider?.destroy());
  await deploy({ rpcUrl: env.TEST_RPC_URL });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const request = async (user, url, status = 200, body) => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + url, {
      headers: { Authorization: 'Bearer ' + signAccessToken(user), 'Content-Type': 'application/json' },
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    });
    const payload = await response.json();
    assert.equal(response.status, status, payload.errMessage);
    return payload.data;
  };
  const user = await db.User.create({ email: randomUUID() + '@example.test', password: 'unused' });
  const admin = await db.User.findOne({ where: { roleId: 'R1' } });
  const address = await db.AddressUser.create({ userId: user.id, shipName: 'Fixture' });
  const ship = await db.TypeShip.findOne();
  const product = await db.Product.create({ name: 'Audit fixture' });
  const detail = await db.ProductDetail.create({ productId: product.id, nameDetail: 'Test', originalPrice: 90000, discountPrice: 80000 });
  const size = await db.ProductDetailSize.create({ productdetailId: detail.id, stock: 2 });
  await db.ShopCart.create({ userId: user.id, productdetailsizeId: size.id, quantity: 1 });
  const order = await request(user, 'create-new-order', 201, { addressUserId: address.id, typeShipId: ship.id });
  assert.equal((await size.reload()).stock, 1);
  const timeline = 'blockchain/orders/' + order.id + '/timeline';
  await request(user, timeline, 403);
  const [log] = await request(admin, timeline);
  assert.equal(log.statusId, 'S3');
  assert.equal(log.syncStatus, 'PENDING');
  assert.ok(!('dataSnapshot' in log));
  const verify = 'blockchain/verify/' + log.id;
  assert.equal((await syncPendingLogs()).skipped, true);
  assert.equal((await request(admin, verify)).verdict, 'UNCONFIRMED');
  env.BLOCKCHAIN_RPC_URL = env.TEST_RPC_URL;
  const before = await request(admin, 'blockchain/overview');
  const result = await syncPendingLogs({ maxBatches: 10 });
  assert.equal(result.failed, 0);
  assert.ok(result.synced > result.txHashes.length);
  const { provider } = getBlockchainContext();
  const receipts = await Promise.all(result.txHashes.map(hash => provider.getTransactionReceipt(hash)));
  const after = await request(admin, 'blockchain/overview');
  assert.equal(after.pending, 0);
  assert.ok(after.lastMinute >= result.synced);
  assert.equal(BigInt(after.gasUsed) - BigInt(before.gasUsed || 0), receipts.reduce((s, r) => s + r.gasUsed, 0n));
  assert.equal(BigInt(after.feeWei) - BigInt(before.feeWei || 0), receipts.reduce((s, r) => s + r.fee, 0n));
  assert.equal((await syncPendingLogs()).synced, 0);
  assert.equal((await request(admin, timeline))[0].syncStatus, 'SYNCED');
  const evidence = await request(admin, verify);
  assert.equal(evidence.verdict, 'VERIFIED');
  assert.ok(evidence.dbHashMatch && evidence.chainLinkValid && evidence.onChainVerified);

  // Only change the in-memory snapshot returned to the verifier, never the database.
  const original = db.BlockchainLog.findOne.bind(db.BlockchainLog);
  const stub = t.mock.method(db.BlockchainLog, 'findOne', async options => {
    const row = await original(options);
    return options.where.id === log.id ? { ...row, dataSnapshot: '{"totalPrice":0}' } : row;
  });
  const changed = await request(admin, verify);
  assert.equal(changed.verdict, 'MISMATCH');
  assert.ok(!changed.dbHashMatch && changed.chainLinkValid && changed.onChainVerified === false);
  stub.mock.restore();
  assert.equal((await request(admin, verify)).verdict, 'VERIFIED');
});

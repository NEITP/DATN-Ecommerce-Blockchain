'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
process.env.NODE_ENV = 'test';
process.env.BLOCKCHAIN_ENABLED = 'false';
const db = require('../src/models');
const logs = require('../src/services/blockchainLogService');
const orders = require('../src/services/orderService');
const stats = require('../src/services/statisticService');
const { GENESIS_HASH, computeAuditHash } = require('../src/utils/hash');
after(() => db.sequelize.close());

test('offline audit distinguishes a matching snapshot from on-chain confirmation', async t => {
  const fields = { tableName: 'orderproducts', recordId: 3, action: 'create',
    dataSnapshot: { id: 3 }, previousHash: GENESIS_HASH };
  const row = { ...fields, id: 1, dataSnapshot: JSON.stringify(fields.dataSnapshot),
    hash: computeAuditHash(fields), syncStatus: 'PENDING' };
  t.mock.method(db.BlockchainLog, 'findOne', async q => q.where.id === 1 ? row : null);
  for (const status of ['PENDING', 'FAILED', 'SYNCED']) {
    row.syncStatus = status;
    const { data } = await logs.verifyBlockchainLogById(1);
    assert.equal(data.dbHashMatch, true);
    assert.equal(data.chainLinkValid, true);
    assert.equal(data.onChainVerified, null);
    assert.equal(data.verified, false);
    assert.equal(data.verdict, 'UNCONFIRMED');
  }
  row.dataSnapshot = '{"id":4}';
  assert.equal((await logs.verifyBlockchainLogById(1)).data.verdict, 'MISMATCH');
});

test('saved zero revenue and shipping are independent of current price lists', async t => {
  const order = { updatedAt: new Date(2026, 0, 14, 12), totalPrice: '0', shippingFee: 0,
    discountAmount: 100000, typeShipData: { price: 30000 }, orderDetail: [{ realPrice: 100000, quantity: 1 }] };
  t.mock.method(db.OrderProduct, 'findAll', async () => [{ get: () => order }]);
  const year = await stats.getStatisticByMonth({ year: 2026 });
  assert.equal(year.data.arrayMonthValue[0], 0);
  order.totalPrice = null;
  const month = await stats.getStatisticByDay({ year: 2026, month: 1 });
  assert.equal(month.data.arrayDayValue[13], 0);
});

test('delivery is confirmed by staff or assigned shipper, not a customer', async t => {
  t.mock.method(db.sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: 'UPDATE' } }));
  const order = { statusId: 'S5', addressUser: { userId: 7 }, paymentMethod: 'COD',
    shipperId: 8, save: async () => {} };
  t.mock.method(db.OrderProduct, 'findOne', async () => order);
  const request = { id: 1, statusId: 'S6' };
  await assert.rejects(orders.updateStatusOrder(request, { id: 7, roleId: 'R2' }), { statusCode: 403 });
  await orders.updateStatusOrder(request, { id: 8, roleId: 'R3' });
  assert.equal(order.paymentStatus, 'PAID');
});

test('unpaid online orders cannot be dispatched', async t => {
  t.mock.method(db.sequelize, 'transaction', async fn => fn({ LOCK: { UPDATE: 'UPDATE' } }));
  const order = { statusId: 'S3', paymentStatus: 'PENDING', paymentMethod: 'PAYPAL', save: async () => {} };
  t.mock.method(db.OrderProduct, 'findOne', async () => order);
  await assert.rejects(orders.updateStatusOrder({ id: 1, statusId: 'S4' }, { id: 1, roleId: 'R1' }),
    { statusCode: 409 });
});

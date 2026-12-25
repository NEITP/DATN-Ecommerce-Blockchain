'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');

test('concurrent checkouts with blockchain audit enabled produce zero deadlocks and an unbroken hash chain', {
  skip: process.env.RUN_MYSQL_INTEGRATION !== '1',
}, async (t) => {
  assert.equal(process.env.NODE_ENV, 'test');
  assert.match(process.env.DB_NAME_TEST || '', /_test$/);
  process.env.BLOCKCHAIN_ENABLED = 'false';
  process.env.SKIP_BLOCKCHAIN_AUDIT = 'false';
  process.env.DISABLE_RATE_LIMIT = 'true';

  const app = require('../src/app');
  const db = require('../src/models');
  const { signAccessToken } = require('../src/utils/jwt');
  const { verifyBlockchainLogById } = require('../src/services/blockchainLogService');
  t.after(() => db.sequelize.close());

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const ship = await db.TypeShip.findOne({ order: [['id', 'ASC']] });
  const key = randomUUID().slice(0, 8);
  const product = await db.Product.create({ name: `Concurrent item ${key}`, categoryId: 'AO', brandId: 'NIKE' });
  const detail = await db.ProductDetail.create({
    productId: product.id,
    nameDetail: 'Đen',
    originalPrice: 300000,
    discountPrice: 250000,
  });

  // 8 distinct customers checking out 8 distinct size variants concurrently
  const workers = [];
  for (let i = 0; i < 8; i += 1) {
    const user = await db.User.create({ email: `conc-${key}-${i}@example.test`, password: 'unused', roleId: 'R2' });
    const address = await db.AddressUser.create({ userId: user.id, shipName: `Buyer ${i}`, shipAdress: 'Hà Nội' });
    const size = await db.ProductDetailSize.create({ productdetailId: detail.id, sizeId: 'SIZE_M', stock: 20 });
    workers.push({ user, address, size, token: signAccessToken(user) });
  }

  const beforeMaxId = (await db.BlockchainLog.max('id')) || 0;

  const responses = await Promise.all(
    workers.map(async ({ address, size, token }, idx) => {
      const res = await fetch(`${baseUrl}/create-new-order`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          addressUserId: address.id,
          typeShipId: ship.id,
          note: `concurrent-${idx}`,
          arrDataShopCart: [{ productId: size.id, quantity: 1 }],
        }),
      });
      const json = await res.json();
      return { status: res.status, json };
    })
  );

  for (const r of responses) {
    assert.equal(r.status, 201, `Expected HTTP 201, got ${r.status}: ${r.json.errMessage}`);
  }

  const newLogs = await db.BlockchainLog.findAll({
    where: { id: { [db.Sequelize.Op.gt]: beforeMaxId } },
    order: [['id', 'ASC']],
    raw: true,
  });
  assert.ok(newLogs.length >= 24, `Expected >= 24 audit logs (3 per order x 8), got ${newLogs.length}`);

  // Verify every new log links cleanly to the exact previous row (zero hash chain forks)
  for (const row of newLogs) {
    const check = await verifyBlockchainLogById(row.id);
    assert.equal(check.errCode, 0);
    assert.equal(check.data.dbHashMatch, true, `dbHashMatch failed on log #${row.id}`);
    assert.equal(check.data.chainLinkValid, true, `chainLinkValid failed (fork!) on log #${row.id}`);
  }
});

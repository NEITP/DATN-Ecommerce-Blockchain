'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');

test('customer order endpoints include sanitized statusHistory without admin audit metadata', {
  skip: process.env.RUN_MYSQL_INTEGRATION !== '1',
}, async (t) => {
  assert.equal(process.env.NODE_ENV, 'test');
  assert.match(process.env.DB_NAME_TEST || '', /_test$/);
  process.env.BLOCKCHAIN_ENABLED = 'false';

  const app = require('../src/app');
  const db = require('../src/models');
  const { signAccessToken } = require('../src/utils/jwt');
  assert.ok(!process.env.DATABASE_URL);
  assert.equal(db.sequelize.getDatabaseName(), process.env.DB_NAME_TEST);
  t.after(() => db.sequelize.close());

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const reqApi = async (actor, endpoint, method = 'GET', body) => {
    const res = await fetch(`${baseUrl}/${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${signAccessToken(actor)}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  };

  const customer = await db.User.create({ email: `track-${randomUUID()}@example.test`, password: 'unused', roleId: 'R2' });
  const admin = await db.User.findOne({ where: { roleId: 'R1' } });
  const address = await db.AddressUser.create({ userId: customer.id, shipName: 'Khách theo dõi', shipAdress: 'Hà Nội' });
  const ship = await db.TypeShip.findOne();
  const product = await db.Product.create({ name: 'Sản phẩm theo dõi', categoryId: 'AO', brandId: 'NIKE' });
  const detail = await db.ProductDetail.create({ productId: product.id, nameDetail: 'Trắng', originalPrice: 200000, discountPrice: 180000 });
  const size = await db.ProductDetailSize.create({ productdetailId: detail.id, sizeId: 'SIZE_M', stock: 5 });
  await db.ShopCart.create({ userId: customer.id, productdetailsizeId: size.id, quantity: 1 });

  const created = await reqApi(customer, 'create-new-order', 'POST', {
    addressUserId: address.id,
    typeShipId: ship.id,
    note: 'Ghi chú nội bộ cần bảo vệ',
  });
  assert.equal(created.status, 201);
  const orderId = created.json.data.id;

  // Transition S3 -> S4 -> S5 -> S6 as admin
  for (const statusId of ['S4', 'S5', 'S6']) {
    const res = await reqApi(admin, 'update-status-order', 'PUT', { id: orderId, statusId });
    assert.equal(res.status, 200);
  }

  // Customer fetches order list
  const listRes = await reqApi(customer, `get-all-order-by-user?id=${customer.id}`);
  assert.equal(listRes.status, 200);
  const customerOrder = listRes.json.data.flatMap((a) => a.order || []).find((o) => o.id === orderId);
  assert.ok(customerOrder, 'customer order must be present');
  assert.deepEqual(
    customerOrder.statusHistory.map((h) => h.statusId),
    ['S3', 'S4', 'S5', 'S6']
  );

  // Customer fetches order detail
  const detailRes = await reqApi(customer, `get-detail-order?id=${orderId}`);
  assert.equal(detailRes.status, 200);
  assert.deepEqual(
    detailRes.json.data.statusHistory.map((h) => h.statusId),
    ['S3', 'S4', 'S5', 'S6']
  );

  // Strict customer DTO check: no admin audit/blockchain metadata leaked
  for (const entry of detailRes.json.data.statusHistory) {
    assert.deepEqual(Object.keys(entry).sort(), ['createdAt', 'statusId']);
    assert.ok(entry.createdAt);
  }
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

test('MySQL releases abandoned reservations once and rejects late settlements', {
  skip: process.env.RUN_MYSQL_INTEGRATION !== '1',
}, async t => {
  assert.equal(process.env.NODE_ENV, 'test');
  assert.ok(process.env.DB_NAME_TEST && !process.env.DATABASE_URL);
  process.env.VNP_HASHSECRET = randomUUID();
  const db = require('../src/models');
  const orders = require('../src/services/orderService');
  const { signVnpayParams, sortVnpayParams } = require('../src/utils/vnpay');
  t.after(() => db.sequelize.close());
  assert.equal(db.sequelize.getDatabaseName(), process.env.DB_NAME_TEST);
  const user = await db.User.create({ email: randomUUID() + '@example.test', password: 'unused' });
  const address = await db.AddressUser.create({ userId: user.id, shipName: 'Test' });
  const ship = await db.TypeShip.findOne();
  const product = await db.Product.create({ name: 'Expiry fixture' });
  const detail = await db.ProductDetail.create({ productId: product.id, nameDetail: 'Test' });
  const size = await db.ProductDetailSize.create({ productdetailId: detail.id, stock: 2 });
  const type = await db.TypeVoucher.create({ typeVoucher: 'percent', value: 10 });
  const voucher = await db.Voucher.create({ typeVoucherId: type.id, codeVoucher: randomUUID(),
    amount: 1, fromDate: '1', toDate: String(Date.now() + 3600000) });
  const wallet = await db.VoucherUsed.create({ voucherId: voucher.id, userId: user.id, status: 1 });
  const base = { addressUserId: address.id, typeShipId: ship.id, totalPrice: 50000, statusId: 'S3',
    paymentMethod: 'VNPAY', paymentStatus: 'PENDING', createdAt: new Date(Date.now() - 3600000) };
  const pay = await db.OrderProduct.create({ ...base, txnRef: randomUUID(), voucherId: voucher.id });
  const pp = await db.OrderProduct.create({ ...base, paymentMethod: 'PAYPAL', paypalOrderId: randomUUID() });
  for (const row of [pay, pp]) {
    await db.OrderDetail.create({ orderId: row.id, quantity: 1, realPrice: 50000, productId: size.id });
  }
  const keep = await Promise.all([{ paymentStatus: 'PAID' }, { createdAt: new Date() },
    { paymentMethod: 'COD', paymentStatus: 'UNPAID' }].map(attrs => db.OrderProduct.create({ ...base, ...attrs })));
  await Promise.all([orders.expirePendingPayments(), orders.expirePendingPayments()]);
  assert.equal((await size.reload()).stock, 4);
  assert.equal((await wallet.reload()).status, 0);
  assert.equal((await pay.reload()).statusId, 'S7');
  assert.equal((await pp.reload()).paymentStatus, 'FAILED');
  for (const other of keep) assert.equal((await other.reload()).statusId, 'S3');
  const callback = { vnp_TxnRef: pay.txnRef, vnp_ResponseCode: '00', vnp_TransactionStatus: '00', vnp_Amount: '5000000' };
  callback.vnp_SecureHash = signVnpayParams(sortVnpayParams(callback), process.env.VNP_HASHSECRET);
  assert.equal((await orders.confirmOrderVnpay(callback, user)).httpStatus, 409);
  assert.equal((await orders.paymentOrderSuccess({ token: pp.paypalOrderId }, user)).httpStatus, 409);
  assert.equal((await pay.reload()).statusId, 'S7');
  assert.equal((await size.reload()).stock, 4);
});

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright-core';

// Run the built storefront and Express API on one loopback origin, with a disposable MySQL DB.
const backend = createRequire(new URL('../../backend/package.json', import.meta.url));

test('cart, voucher, COD checkout, saved prices and cancellation against MySQL', async t => {
  assert.equal(process.env.RUN_MYSQL_INTEGRATION, '1', 'Use a disposable MySQL test database');
  assert.equal(process.env.NODE_ENV, 'test');
  assert.ok(process.env.DB_NAME_TEST && !process.env.DATABASE_URL);
  process.env.BLOCKCHAIN_ENABLED = 'false';

  const express = backend('express');
  const host = express();
  const server = host.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  process.env.CORS_ORIGINS = origin;
  // The stale-cart tests must stop before any gateway request.
  process.env.PAYPAL_API_BASE = origin;
  process.env.PAYPAL_CLIENT_ID = 'test-only';
  process.env.PAYPAL_CLIENT_SECRET = 'test-only';
  const api = backend('./src/app');
  const db = backend('./src/models');
  t.after(() => db.sequelize.close());
  assert.ok(!process.env.DATABASE_URL, 'Unset DATABASE_URL in .env for the isolated checkout test');
  assert.equal(db.sequelize.getDatabaseName(), process.env.DB_NAME_TEST);
  host.use((req, res, next) => req.path.startsWith('/api/') ? api(req, res) : next());
  host.use(express.static('dist'));
  host.get('*', (_req, res) => res.sendFile(path.resolve('dist/index.html')));

  const key = randomUUID();
  const user = await db.User.create({ email: `${key}@example.test`, password: 'unused' });
  const address = await db.AddressUser.create({ userId: user.id, shipName: 'Demo', shipAdress: 'Hà Nội' });
  const product = await db.Product.create({ name: 'Áo thử nghiệm' });
  const detail = await db.ProductDetail.create({
    productId: product.id, nameDetail: 'Đen', originalPrice: 120000, discountPrice: 100000,
  });
  const size = await db.ProductDetailSize.create({ productdetailId: detail.id, stock: 8 });
  const cart = await db.ShopCart.create({ userId: user.id, productdetailsizeId: size.id, quantity: 2 });
  const type = await db.TypeVoucher.create({
    typeVoucher: 'percent', value: 20, maxValue: 35000, minValue: 150000,
  });
  const voucher = await db.Voucher.create({
    codeVoucher: key, typeVoucherId: type.id, amount: 1,
    fromDate: String(Date.now() - 60000), toDate: String(Date.now() + 3600000),
  });
  const wallet = await db.VoucherUsed.create({ userId: user.id, voucherId: voucher.id });

  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
  const token = backend('./src/utils/jwt').signAccessToken(user);
  await page.addInitScript(({ token, id }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userData', JSON.stringify({ id, roleId: 'R2' }));
  }, { token, id: user.id });
  await page.goto(`${origin}/shopcart`);
  const expectMoney = (selector, value) => page.locator(selector).filter({ hasText: value }).waitFor();
  await expectMoney('.wrap-price .text-price', '200.000');
  const quantity = page.getByRole('spinbutton');
  await quantity.fill('0');
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  assert.equal(await quantity.inputValue(), '2');
  await quantity.fill('10');
  await page.getByText('Chỉ còn 8 sản phẩm').waitFor();
  assert.equal(await quantity.inputValue(), '2');
  await page.getByRole('radio', { name: /30\.000/ }).check();
  await expectMoney('.wrap-price .text-price', '230.000');
  await page.getByText('Chọn Hoặc Nhập Mã').click();
  await page.getByRole('button', { name: 'Dùng ngay' }).click();
  await expectMoney('.wrap-price .text-price', '195.000');
  await quantity.fill('1');
  await expectMoney('.wrap-price .text-price', '130.000');
  await page.getByText('Đã bỏ mã giảm giá vì đơn hàng không còn đủ điều kiện').waitFor();
  await quantity.fill('2');
  await expectMoney('.wrap-price .text-price', '230.000');
  await page.getByText('Chọn Hoặc Nhập Mã').click();
  await page.getByRole('button', { name: 'Dùng ngay' }).click();
  await expectMoney('.wrap-price .text-price', '195.000');

  const goToCheckout = async total => {
    await page.getByRole('button', { name: 'Đi đến thanh toán' }).click();
    await page.getByText('Hà Nội', { exact: true }).waitFor();
    await expectMoney('.money', total);
    await page.getByText('Thanh toán khi nhận hàng (COD)').click();
  };
  const submit = async () => {
    const response = page.waitForResponse(`${origin}/api/create-new-order`);
    await page.getByRole('button', { name: 'Đặt hàng', exact: true }).click();
    return response;
  };

  // Simulate an edit in another tab. No stock or voucher may be consumed.
  await goToCheckout('195.000');
  await cart.update({ quantity: 3 });
  const stale = await submit();
  assert.equal(stale.status(), 409);
  for (const endpoint of ['payment-order', 'payment-order-vnpay']) {
    const response = await page.request.post(`${origin}/api/${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: stale.request().postDataJSON(),
    });
    assert.equal(response.status(), 409);
    assert.equal((await response.json()).errCode, 13);
  }
  await page.waitForURL('**/shopcart');
  await expectMoney('.wrap-price .text-price', '295.000');
  await goToCheckout('295.000');

  // A voucher invalidated after review must roll back even the stock decrement.
  await type.update({ minValue: 400000 });
  const rejected = await submit();
  assert.equal(rejected.status(), 400);
  assert.equal((await rejected.json()).errCode, 12);
  assert.equal((await size.reload()).stock, 8);
  assert.equal((await wallet.reload()).status, 0);
  assert.equal((await cart.reload()).quantity, 3);
  assert.equal(await db.OrderProduct.count({ where: { addressUserId: address.id } }), 0);

  await type.update({ minValue: 150000 });
  const accepted = await submit();
  assert.equal(accepted.status(), 201);
  assert.deepEqual(accepted.request().postDataJSON().items, [{ productDetailSizeId: size.id, quantity: 3 }]);
  const { data, totals } = await accepted.json();
  assert.deepEqual(totals, { valid: true, subtotal: 300000, shippingFee: 30000,
    discountAmount: 35000, totalPrice: 295000 });
  assert.equal((await size.reload()).stock, 5);
  assert.equal((await wallet.reload()).status, 1);
  assert.equal(await db.ShopCart.count({ where: { userId: user.id } }), 0);
  const duplicate = await page.request.post(`${origin}/api/create-new-order`, {
    headers: { Authorization: `Bearer ${token}` },
    data: accepted.request().postDataJSON(),
  });
  assert.equal(duplicate.status(), 409);
  assert.equal(await db.OrderProduct.count({ where: { addressUserId: address.id } }), 1);
  assert.ok(await db.BlockchainLog.findOne({ where: {
    tableName: 'orderproducts', recordId: data.id, action: 'create',
  } }));

  await page.waitForURL(`**/user/order/${user.id}`);
  await detail.update({ discountPrice: 90000 });
  await page.reload();
  await expectMoney('.box-list-order .box-price', '100.000');
  await expectMoney('.container-list-order .content-bottom .name', '295.000');
  const cancelled = page.waitForResponse(`${origin}/api/update-status-order`);
  await page.getByText('Hủy đơn', { exact: true }).click();
  assert.equal((await cancelled).status(), 200);
  assert.equal((await size.reload()).stock, 8);
  assert.equal((await wallet.reload()).status, 0);
  await page.getByText('Đã hủy', { exact: false }).first().waitFor();
  const shipping = await db.OrderProduct.create({ addressUserId: address.id, typeShipId: data.typeShipId,
    statusId: 'S5', paymentMethod: 'COD', totalPrice: 100000 });
  await page.reload();
  await page.locator('.box-list-order .content-right').filter({ hasText: 'Đang giao hàng' }).waitFor();
  assert.equal(await page.getByText('Đã nhận hàng', { exact: true }).count(), 0);
  assert.equal(shipping.statusId, 'S5');
  assert.deepEqual(errors, []);
});

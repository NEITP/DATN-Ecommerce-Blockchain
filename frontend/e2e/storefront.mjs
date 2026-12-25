// Run after npm run build with node --test e2e/storefront.mjs. All API data is synthetic.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const categories = [
    ['GIAY', 'Giày dép', 'Giày trắng cổ thấp', 'feature-product/f-p-1'],
    ['PHUKIEN', 'Phụ kiện', 'Túi da hồng', 'feature-product/f-p-2'],
    ['QUAN', 'Quần', 'Quần bò dáng đứng', 'inspired-product/i2'],
    ['PHUKIEN', 'Phụ kiện', 'Đồng hồ đen', 'new-product/n2'],
    ['GIAY', 'Giày dép', 'Giày chạy bộ', 'new-product/n1'],
];
const products = Array.from({ length: 120 }, (_, i) => {
    const [categoryId, value, name, image] = categories[i % 5];
    const brandId = ['Nike', 'Zara', 'Uniqlo', 'Adidas'][i % 4];
    return {
        id: i + 1, name: name + ' ' + (i + 1), categoryId, categoryData: { value }, brandId,
        brandData: { value: brandId }, material: 'Da', view: 101 + i, contentHTML: '<p>Thời trang thường ngày</p>',
        productDetail: [{
            id: 100 + i, nameDetail: 'Tiêu chuẩn', originalPrice: 550000, discountPrice: 390000 + i * 1000,
            productImage: [{ id: 1, image: '/resources/img/product/' + image + '.jpg' }],
            productDetailSize: ['S', 'M', 'L', 'XL'].map((s, index) => ({
                id: 10 * i + index + 1, sizeData: { value: s }, stock: index === 0 ? 0 : 9,
            })),
        }],
    };
});

function fixture(url) {
    switch (url.pathname) {
        case '/api/get-product-new': return products.slice(0, 8);
        case '/api/get-product-feature': return products.slice(4, 12);
        case '/api/get-product-recommend': return products.slice(0, 12);
        case '/api/get-all-product-user': return products;
        case '/api/get-all-product-admin': return products.slice(0, 15);
        case '/api/get-detail-product-by-id': return products.find(p => p.id === Number(url.searchParams.get('id')));
        case '/api/get-count-card-statistic': return { countOrder: 257, countProduct: 120, countReview: 52, countUser: 81 };
        case '/api/get-count-status-order': return { arrayLable: ['Đã giao', 'Đang giao', 'Chờ xác nhận'], arrayValue: [9, 4, 8] };
        case '/api/get-statistic-by-month': return {
            arrayMonthLable: Array.from({ length: 12 }, (_, i) => 'T' + (1 + i)),
            arrayMonthValue: [90, 150, 95, 240, 285, 200, 460, 550, 490, 500, 620, 620].map(n => n * 10000),
        };
        case '/api/get-statistic-by-day': return { arrayDayLable: ['1', '2', '3'], arrayDayValue: [200000, 350000, 100000] };
        default: return [];
    }
}

test('responsive storefront and admin with browser-local collections', async t => {
    const server = await preview({ preview: { port: 0, host: '127.0.0.1', proxy: {} } });
    t.after(() => server.httpServer.close());
    const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    for (const width of [1440, 375]) {
        await t.test(width + 'px', async t => {
            const page = await browser.newPage({ viewport: { width, height: width === 375 ? 812 : 960 } });
            t.after(() => page.close());
            const errors = [];
            page.on('pageerror', err => errors.push(err.message));
            page.setDefaultTimeout(6000);
            await page.route('**/*', route => {
                const url = new URL(route.request().url());
                if (url.origin !== origin || url.pathname.startsWith('/socket.io')) return route.abort();
                if (!url.pathname.startsWith('/api/')) return route.continue();
                const data = fixture(url);
                return route.fulfill({ json: { errCode: 0, data, count: Array.isArray(data) ? data.length : 0 } });
            });
            await page.routeWebSocket('**/socket.io/**', () => {});
            async function capture(name) {
                await page.evaluate(() => document.fonts.ready);
                if (process.env.SCREENSHOTS) {
                    await page.screenshot({ path: path.join(process.env.SCREENSHOTS, name + '-' + width + '.png') });
                }
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, name);
            }
            async function login(id, roleId = 'R2') {
                await page.evaluate(({ id, roleId }) => {
                    localStorage.setItem('token', 'fixture');
                    localStorage.setItem('userData', JSON.stringify({ id, roleId, firstName: 'Minh' }));
                }, { id, roleId });
            }

            await page.goto(origin);
            await page.locator('.es-item').first().waitFor();
            await capture('home');
            await page.getByLabel('Tìm nhanh sản phẩm').fill('dong ho den');
            await page.locator('.es-suggestions a').first().waitFor();
            await capture('instant');
            await page.getByLabel('Tìm nhanh sản phẩm').press('Enter');
            await page.getByText('24 sản phẩm', { exact: true }).waitFor();
            await page.getByRole('button', { name: 'Trang tiếp' }).click();
            await page.getByText('Trang 2 / 2').waitFor();
            await page.locator('.es-item a').first().click();
            await page.locator('.es-buy').waitFor();
            await page.goBack();
            await page.getByText('Trang 2 / 2').waitFor();
            assert.equal(await page.getByLabel('Tìm sản phẩm').inputValue(), 'dong ho den');

            await login(7);
            await page.goto(origin + '/shop');
            await page.getByText('120 sản phẩm', { exact: true }).waitFor();
            await capture('shop');
            if (width === 375) await page.getByRole('button', { name: 'Lọc', exact: true }).click();
            await page.getByRole('checkbox', { name: 'Giày dép' }).check();
            await page.getByRole('checkbox', { name: 'Nike' }).check();
            await page.getByRole('checkbox', { name: 'L', exact: true }).check({ force: true });
            await page.getByRole('checkbox', { name: 'Còn hàng' }).check();
            await page.locator('.es-filters:visible').getByLabel('Giá đến').fill('390000');
            await capture('filters');
            if (width === 375) await page.getByRole('button', { name: 'Xem 1 sản phẩm' }).click();
            assert.equal(await page.locator('.es-item').count(), 1);
            await page.locator('.es-item a').click();
            await page.locator('.es-buy').waitFor();
            await capture('detail');
            assert.equal(await page.locator('.es-size[aria-pressed=true]').innerText(), 'L');
            await page.locator('.es-actions .es-heart').click();
            const cart = page.waitForRequest('**/api/add-shopcart');
            await page.getByRole('button', { name: 'Thêm vào giỏ' }).click();
            assert.deepEqual((await cart).postDataJSON(), { userId: 7, productdetailsizeId: 3, quantity: 1 });
            await page.goto(origin + '/wishlist');
            await page.locator('.es-item').waitFor();
            await capture('wishlist');
            await page.locator('.es-tabs').getByText('Đã xem gần đây').click();
            await page.locator('.es-item').waitFor();
            await capture('recent');
            await login(8);
            await page.goto(origin + '/wishlist');
            await page.getByText('Bạn chưa lưu sản phẩm yêu thích nào.').waitFor();
            await page.goto(origin + '/recently-viewed');
            await page.getByText('Bạn chưa xem sản phẩm nào gần đây.').waitFor();

            await login(9, 'R1');
            await page.goto(origin + '/admin');
            await page.locator('.ea-metrics').getByText('120').waitFor();
            await page.waitForFunction(() => document.querySelectorAll('canvas').length === 3);
            await capture('dashboard');
            if (width === 375) await page.getByLabel('Menu quản trị').click();
            await page.locator('.ea-sidebar').getByText('Sản phẩm', { exact: true }).click();
            await capture('admin-nav');
            await page.locator('.ea-sidebar').getByText('Danh sách sản phẩm').click();
            await page.locator('tbody tr').first().waitFor();
            await capture('admin-products');
            assert.deepEqual(errors, []);
        });
    }
});

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8063';
const ACTORS = JSON.parse(__ENV.ACTORS_JSON || '[]');
const TYPESHIP_ID = Number(__ENV.TYPESHIP_ID || 1);
const SIZE_IDS = (__ENV.SIZE_IDS || '1').split(',').map((v) => Number(v.trim())).filter(Boolean);
const PRODUCT_IDS = (__ENV.PRODUCT_IDS || '1').split(',').map((v) => Number(v.trim())).filter(Boolean);
const USER_ID = Number(__ENV.USER_ID || 1);

const catalogLatency = new Trend('catalog_browse_ms', true);
const detailLatency = new Trend('product_detail_ms', true);
const recommendLatency = new Trend('recommend_ms', true);
const orderWriteLatency = new Trend('order_checkout_ms', true);
const errorRate = new Rate('app_error_rate');

export const options = {
  scenarios: {
    storefront_readers: {
      executor: 'constant-vus',
      vus: Number(__ENV.READ_VUS || 12),
      duration: __ENV.DURATION || '20s',
      exec: 'browseWorkload',
    },
    order_writers: {
      executor: 'constant-vus',
      vus: Number(__ENV.WRITE_VUS || 4),
      duration: __ENV.DURATION || '20s',
      exec: 'checkoutWorkload',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.02'],
    app_error_rate: ['rate<0.02'],
    catalog_browse_ms: ['p(95)<500'],
    order_checkout_ms: ['p(95)<1500'],
  },
};

export function browseWorkload() {
  const pid = PRODUCT_IDS[(__VU + __ITER) % PRODUCT_IDS.length];

  group('catalog_browse', () => {
    const res = http.get(`${BASE_URL}/api/get-all-product-user?limit=24&offset=0`);
    catalogLatency.add(res.timings.duration);
    const ok = check(res, {
      'catalog status 200': (r) => r.status === 200,
      'catalog errCode 0': (r) => r.json('errCode') === 0,
    });
    errorRate.add(!ok);
  });

  group('product_detail', () => {
    const res = http.get(`${BASE_URL}/api/get-detail-product-by-id?id=${pid}`);
    detailLatency.add(res.timings.duration);
    const ok = check(res, {
      'detail status 200': (r) => r.status === 200,
    });
    errorRate.add(!ok);
  });

  group('product_recommend', () => {
    const res = http.get(`${BASE_URL}/api/get-product-recommend?userId=${USER_ID}&productId=${pid}&limit=8`);
    recommendLatency.add(res.timings.duration);
    const ok = check(res, {
      'recommend status 200': (r) => r.status === 200,
    });
    errorRate.add(!ok);
  });

  sleep(0.05);
}

export function checkoutWorkload() {
  if (!ACTORS.length) {
    sleep(0.2);
    return;
  }

  const actor = ACTORS[(__VU - 1) % ACTORS.length];
  const sizeId = SIZE_IDS[(__VU - 1) % SIZE_IDS.length];
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${actor.token}`,
  };

  group('cod_order_write', () => {
    const res = http.post(
      `${BASE_URL}/api/create-new-order`,
      JSON.stringify({
        addressUserId: actor.addressId,
        typeShipId: TYPESHIP_ID,
        note: `k6-vu${__VU}-iter${__ITER}`,
        arrDataShopCart: [{ productId: sizeId, quantity: 1 }],
      }),
      { headers }
    );
    orderWriteLatency.add(res.timings.duration);
    const ok = check(res, {
      'order status 201': (r) => r.status === 201,
      'order errCode 0': (r) => r.json('errCode') === 0,
    });
    errorRate.add(!ok);
  });

  sleep(0.05);
}

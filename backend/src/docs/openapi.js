'use strict';

const TAG_RULES = [
  { test: /^\/api\/(health|upload)$/, tag: 'System & Upload' },
  { test: /^\/api\/(login|create-new-user|auth\/|update-user|delete-user|changepassword|get-all-user|get-detail-user|send-verify-email|verify-email|send-forgotpassword|forgotpassword|check-phonenumber)/, tag: 'Users & Auth' },
  { test: /^\/api\/.*all-?code|category-blog/, tag: 'Allcode Metadata' },
  { test: /^\/api\/.*product/, tag: 'Products & Catalog' },
  { test: /^\/api\/.*banner/, tag: 'Banners' },
  { test: /^\/api\/.*blog/, tag: 'Blogs' },
  { test: /^\/api\/.*typeship/, tag: 'Shipping Methods' },
  { test: /^\/api\/.*voucher/, tag: 'Vouchers' },
  { test: /^\/api\/.*(review|comment)/, tag: 'Reviews & Comments' },
  { test: /^\/api\/.*shopcart/, tag: 'Shopping Cart' },
  { test: /^\/api\/(.*order|payment-|vnpay_)/, tag: 'Orders & Payments' },
  { test: /^\/api\/.*address-user/, tag: 'User Addresses' },
  { test: /^\/api\/(create-new-room|sendMessage|loadMessage|listRoom)/, tag: 'Realtime Chat' },
  { test: /^\/api\/get-(count-|statistic-)/, tag: 'Admin Statistics' },
  { test: /^\/api\/.*supplier/, tag: 'Suppliers' },
  { test: /^\/api\/.*receipt/, tag: 'Inventory Receipts' },
  { test: /^\/api\/(get-all-blockchainlog|blockchain\/)/, tag: 'Blockchain Audit' },
];

const OVERRIDES = {
  'GET /api/health': {
    summary: 'Health check for API, MySQL, and Blockchain RPC',
    public: true,
    responses: {
      200: { description: 'Service healthy', content: { 'application/json': { schema: { $ref: '#/components/schemas/HealthResponse' } } } },
    },
  },
  'POST /api/login': {
    summary: 'Authenticate user with email & password',
    public: true,
    requestBody: {
      required: true,
      content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
    },
  },
  'GET /api/get-all-product-user': {
    summary: 'List active storefront products with filters',
    public: true,
    parameters: [
      { name: 'categoryId', in: 'query', schema: { type: 'string' } },
      { name: 'brandId', in: 'query', schema: { type: 'string' } },
      { name: 'keyword', in: 'query', schema: { type: 'string' } },
      { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
      { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
    ],
  },
  'GET /api/get-product-recommend': {
    summary: 'Get personalized or context-aware hybrid product recommendations',
    public: true,
    parameters: [
      { name: 'userId', in: 'query', schema: { type: 'integer' } },
      { name: 'productId', in: 'query', schema: { type: 'integer' }, description: 'Context product ID on detail page' },
      { name: 'limit', in: 'query', schema: { type: 'integer', default: 8, maximum: 50 } },
    ],
  },
  'POST /api/create-new-order': {
    summary: 'Create server-authoritative COD order inside DB transaction',
    requestBody: {
      required: true,
      content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateOrderRequest' } } },
    },
    responses: {
      201: { description: 'Order created and stock decremented atomically' },
      400: { description: 'Invalid voucher or order parameters' },
      409: { description: 'Insufficient stock or stale cart mismatch' },
    },
  },
  'GET /api/get-all-order-by-user': {
    summary: 'List authenticated customer orders with sanitized statusHistory timeline',
    parameters: [{ name: 'id', in: 'query', schema: { type: 'integer' } }],
  },
  'GET /api/get-detail-order': {
    summary: 'Get order detail with customer-safe statusHistory timeline',
    parameters: [{ name: 'id', in: 'query', required: true, schema: { type: 'integer' } }],
  },
  'PUT /api/update-status-order': {
    summary: 'Transition order status with role-based guards and inventory restore on S7 cancellation',
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['id', 'statusId'],
            properties: {
              id: { type: 'integer' },
              statusId: { type: 'string', enum: ['S3', 'S4', 'S5', 'S6', 'S7', 'S8'] },
            },
          },
        },
      },
    },
  },
  'GET /api/blockchain/overview': {
    summary: 'Live Blockchain sync telemetry, queue counts, throughput, latency, and gas totals (Admin)',
    responses: {
      200: { description: 'Audit dashboard metrics', content: { 'application/json': { schema: { $ref: '#/components/schemas/BlockchainOverview' } } } },
    },
  },
  'GET /api/blockchain/orders/{id}/timeline': {
    summary: 'Admin audit timeline for an order including sync status, txHash, and blockNumber',
    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
  },
  'POST /api/blockchain/sync': {
    summary: 'Trigger immediate incremental batch sync of PENDING audit logs to Ethereum/Ganache (Admin)',
  },
  'GET /api/blockchain/verify/{id}': {
    summary: 'Run 3-layer tamper verification (DB snapshot hash, local hash chain, on-chain Smart Contract)',
    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
    responses: {
      200: { description: 'Three-layer verification verdict', content: { 'application/json': { schema: { $ref: '#/components/schemas/VerificationResult' } } } },
    },
  },
};

function inferTag(openApiPath) {
  for (const rule of TAG_RULES) {
    if (rule.test.test(openApiPath)) return rule.tag;
  }
  return 'General';
}

function inferSecurity(routeLayer) {
  const names = (routeLayer.route?.stack || []).map((s) => s.name || '');
  const requiresAuth = names.some((n) =>
    ['verifyTokenUser', 'verifyTokenAdmin', 'verifyTokenSuperAdmin', 'verifyTokenShipper'].includes(n)
  );
  const roleLabel = names.includes('verifyTokenSuperAdmin')
    ? 'SuperAdmin (R1)'
    : names.includes('verifyTokenAdmin')
      ? 'Admin / Saler (R1, R4)'
      : names.includes('verifyTokenShipper')
        ? 'Shipper / Staff (R1, R3, R4)'
        : names.includes('verifyTokenUser')
          ? 'Authenticated User'
          : names.includes('optionalAuth')
            ? 'Public / Optional Bearer JWT'
            : 'Public';
  return { requiresAuth, roleLabel };
}

function buildOpenApiSpec(apiRouter) {
  const paths = {};
  const tagSet = new Set();

  for (const layer of apiRouter.stack) {
    if (!layer.route) continue;
    const rawPath = layer.route.path;
    if (rawPath.startsWith('/docs')) continue;

    const openApiPath = '/api' + rawPath.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    const pathParams = [];
    const paramMatches = openApiPath.matchAll(/\{([A-Za-z0-9_]+)\}/g);
    for (const match of paramMatches) {
      pathParams.push({
        name: match[1],
        in: 'path',
        required: true,
        schema: { type: 'string' },
      });
    }

    const { requiresAuth, roleLabel } = inferSecurity(layer);
    const tag = inferTag(openApiPath);
    tagSet.add(tag);

    if (!paths[openApiPath]) paths[openApiPath] = {};

    for (const method of Object.keys(layer.route.methods)) {
      if (!layer.route.methods[method]) continue;
      const upper = method.toUpperCase();
      const key = `${upper} ${openApiPath}`;
      const custom = OVERRIDES[key] || {};

      const op = {
        tags: [tag],
        summary: custom.summary || `${upper} ${openApiPath}`,
        description: `Access level: **${roleLabel}**.`,
        parameters: custom.parameters || (pathParams.length ? pathParams : undefined),
        security: custom.public ? [] : requiresAuth ? [{ bearerAuth: [] }] : [],
        responses: custom.responses || {
          200: {
            description: 'Successful API response',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ApiResponse' },
              },
            },
          },
          ...(requiresAuth
            ? {
                401: { description: 'Missing or invalid Bearer JWT token' },
                403: { description: 'Insufficient role or resource ownership' },
              }
            : {}),
        },
      };

      if (custom.requestBody) {
        op.requestBody = custom.requestBody;
      } else if (['post', 'put', 'patch'].includes(method)) {
        op.requestBody = {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object', additionalProperties: true },
            },
          },
        };
      }

      if (!op.parameters) delete op.parameters;
      paths[openApiPath][method] = op;
    }
  }

  return {
    openapi: '3.0.3',
    info: {
      title: 'DATN E-Commerce & Blockchain Audit API',
      version: '2.0.0',
      description:
        'Server-authoritative E-Commerce REST API with transactional inventory/voucher pricing, hybrid product recommendations, customer order tracking, and 3-layer Ethereum/EVM Blockchain audit verification.',
    },
    servers: [
      { url: 'http://localhost:8063', description: 'Local Express Backend' },
      { url: 'http://localhost:5000', description: 'Docker Nginx Reverse Proxy' },
    ],
    tags: Array.from(tagSet).map((name) => ({ name })),
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ApiResponse: {
          type: 'object',
          properties: {
            errCode: { type: 'integer', example: 0 },
            errMessage: { type: 'string', example: 'OK' },
            data: {},
            count: { type: 'integer' },
          },
        },
        HealthResponse: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'ok' },
            database: { type: 'object', properties: { connected: { type: 'boolean' } } },
            blockchain: {
              type: 'object',
              properties: {
                enabled: { type: 'boolean' },
                connected: { type: 'boolean' },
                chainId: { type: 'string', nullable: true },
                blockNumber: { type: 'integer', nullable: true },
                contractAddress: { type: 'string', nullable: true },
              },
            },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password' },
          },
        },
        CreateOrderRequest: {
          type: 'object',
          required: ['addressUserId', 'typeShipId'],
          properties: {
            addressUserId: { type: 'integer' },
            typeShipId: { type: 'integer' },
            voucherId: { type: 'integer', nullable: true },
            note: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productDetailSizeId: { type: 'integer' },
                  quantity: { type: 'integer', minimum: 1 },
                },
              },
            },
          },
        },
        BlockchainOverview: {
          type: 'object',
          properties: {
            errCode: { type: 'integer', example: 0 },
            data: {
              type: 'object',
              properties: {
                enabled: { type: 'boolean' },
                connected: { type: 'boolean' },
                chainId: { type: 'string', nullable: true },
                blockNumber: { type: 'integer', nullable: true },
                contractAddress: { type: 'string', nullable: true },
                pending: { type: 'integer' },
                failed: { type: 'integer' },
                synced: { type: 'integer' },
                lastMinute: { type: 'integer' },
                avgSeconds: { type: 'number', nullable: true },
                measuredTransactions: { type: 'integer' },
                gasUsed: { type: 'string', nullable: true },
                feeWei: { type: 'string', nullable: true },
              },
            },
          },
        },
        VerificationResult: {
          type: 'object',
          properties: {
            errCode: { type: 'integer', example: 0 },
            data: {
              type: 'object',
              properties: {
                verdict: { type: 'string', enum: ['VERIFIED', 'UNCONFIRMED', 'MISMATCH'] },
                verified: { type: 'boolean' },
                syncStatus: { type: 'string', enum: ['PENDING', 'SYNCED', 'FAILED'] },
                dbHashMatch: { type: 'boolean' },
                chainLinkValid: { type: 'boolean' },
                onChainVerified: { type: 'boolean', nullable: true },
                storedHash: { type: 'string' },
                recomputedHash: { type: 'string' },
                txHash: { type: 'string', nullable: true },
              },
            },
          },
        },
      },
    },
    paths,
  };
}

module.exports = { buildOpenApiSpec };

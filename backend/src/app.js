'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { UPLOAD_ROOT } = require('./config/upload');
const { generalRateLimiter } = require('./middlewares/rateLimiter');
const { notFoundHandler, globalErrorHandler } = require('./middlewares/errorHandler');
const apiRoutes = require('./routes/api');

function getAllowedOrigins() {
  const configured = [
    ...(process.env.CORS_ORIGINS || '').split(','),
    process.env.URL_REACT || '',
  ]
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (configured.length > 0) {
    return Array.from(new Set(configured));
  }

  return [
    'http://localhost:5000',
    'http://127.0.0.1:5000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ];
}

function buildCorsOriginValidator() {
  const allowedOrigins = getAllowedOrigins();
  return function corsOrigin(origin, callback) {
    // Allow same-origin requests, curl, health checks, and server-to-server calls (no Origin header)
    if (!origin) {
      return callback(null, true);
    }
    const normalized = origin.trim().replace(/\/+$/, '');
    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }
    return callback(new Error('CORS_NOT_ALLOWED'));
  };
}

const app = express();
const metricsState = { requests: 0, errors: 0 };

app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.on('finish', () => {
    metricsState.requests += 1;
    if (res.statusCode >= 500) {
      metricsState.errors += 1;
    }
  });
  next();
});

app.get('/metrics', (_req, res) => {
  const uptime = process.uptime();
  const payload = [
    '# HELP datn_process_uptime_seconds Seconds since backend process started.',
    '# TYPE datn_process_uptime_seconds gauge',
    `datn_process_uptime_seconds ${uptime.toFixed(3)}`,
    '# HELP datn_http_requests_total Total HTTP requests handled.',
    '# TYPE datn_http_requests_total counter',
    `datn_http_requests_total ${metricsState.requests}`,
    '# HELP datn_http_errors_total Total HTTP 5xx responses.',
    '# TYPE datn_http_errors_total counter',
    `datn_http_errors_total ${metricsState.errors}`,
    '',
  ].join('\n');
  res.type('text/plain; version=0.0.4; charset=utf-8').send(payload);
});

// Security HTTP headers (allow cross-origin image rendering for /uploads)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict allowlist CORS
app.use(
  cors({
    origin: buildCorsOriginValidator(),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
    maxAge: 600,
  })
);

// Bounded JSON / URL-encoded body parsers
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ limit: '2mb', extended: true }));

// HTTP request logging (quiet during automated tests)
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Serve uploaded images statically
app.use('/uploads', express.static(UPLOAD_ROOT, {
  fallthrough: true,
  index: false,
  maxAge: '1d',
}));

// Mount API routes with general rate limiting
app.use('/api', generalRateLimiter, apiRoutes);

// 404 & global error handling
app.use(notFoundHandler);
app.use(globalErrorHandler);

app.getAllowedOrigins = getAllowedOrigins;
app.buildCorsOriginValidator = buildCorsOriginValidator;

module.exports = app;

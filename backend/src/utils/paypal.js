'use strict';

const { EXCHANGE_RATES } = require('./constants');

function getPayPalConfig() {
  return {
    apiBase: (process.env.PAYPAL_API_BASE || 'https://api-m.sandbox.paypal.com').replace(/\/+$/, ''),
    clientId: process.env.PAYPAL_CLIENT_ID || '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    returnUrl: process.env.PAYPAL_RETURN_URL || `${process.env.URL_REACT || 'http://localhost:5000'}/payment/success`,
    cancelUrl: process.env.PAYPAL_CANCEL_URL || `${process.env.URL_REACT || 'http://localhost:5000'}/shopcart`,
  };
}

function isPayPalConfigured() {
  const { clientId, clientSecret } = getPayPalConfig();
  return Boolean(clientId && clientSecret && !clientId.startsWith('your_') && !clientSecret.startsWith('your_'));
}

function convertVndToUsd(amountVnd) {
  const usd = Number(amountVnd) / EXCHANGE_RATES.USD;
  return Math.max(0.01, Number(usd.toFixed(2))).toFixed(2);
}

async function getPayPalAccessToken() {
  const { apiBase, clientId, clientSecret } = getPayPalConfig();
  if (!clientId || !clientSecret) {
    throw new Error('PayPal credentials (PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET) are not configured');
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch(`${apiBase}/v1/oauth2/token`, {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`PayPal OAuth failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.access_token;
}

/**
 * Creates a PayPal Checkout Order via REST Orders v2 API.
 */
async function createPayPalOrder({ totalVnd, orderId, description = 'Order payment', returnUrl, cancelUrl }) {
  const cfg = getPayPalConfig();
  const accessToken = await getPayPalAccessToken();
  const usdAmount = convertVndToUsd(totalVnd);

  const response = await fetch(`${cfg.apiBase}/v2/checkout/orders`, {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: String(orderId),
          custom_id: String(orderId),
          description,
          amount: {
            currency_code: 'USD',
            value: usdAmount,
          },
        },
      ],
      application_context: {
        return_url: returnUrl || cfg.returnUrl,
        cancel_url: cancelUrl || cfg.cancelUrl,
        user_action: 'PAY_NOW',
      },
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`PayPal create order failed (${response.status}): ${payload.message || JSON.stringify(payload)}`);
  }

  const approveLink = Array.isArray(payload.links)
    ? payload.links.find((l) => l.rel === 'approve' || l.rel === 'payer-action')?.href
    : null;

  return {
    paypalOrderId: payload.id,
    status: payload.status,
    approveLink,
    usdAmount,
    raw: payload,
  };
}

/**
 * Captures a PayPal Checkout Order server-side via REST Orders v2 API.
 */
async function capturePayPalOrder(paypalOrderId) {
  if (!paypalOrderId) {
    throw new Error('Missing paypalOrderId');
  }
  const cfg = getPayPalConfig();
  const accessToken = await getPayPalAccessToken();

  const response = await fetch(`${cfg.apiBase}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`PayPal capture failed (${response.status}): ${payload.message || JSON.stringify(payload)}`);
  }

  const captureUnit = payload.purchase_units?.[0]?.payments?.captures?.[0];
  return {
    paypalOrderId: payload.id,
    status: payload.status,
    capturedAmount: captureUnit?.amount?.value ? Number(captureUnit.amount.value) : null,
    currency: captureUnit?.amount?.currency_code || 'USD',
    raw: payload,
  };
}

module.exports = {
  getPayPalConfig,
  isPayPalConfigured,
  convertVndToUsd,
  getPayPalAccessToken,
  createPayPalOrder,
  capturePayPalOrder,
};

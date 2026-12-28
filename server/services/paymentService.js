import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function getPaymentCapabilities() {
  return {
    razorpayEnabled: env.hasRazorpay,
    demoPayEnabled: !env.hasRazorpay,
    testMode: env.hasRazorpay ? env.RAZORPAY_KEY_ID.startsWith('rzp_test_') : true,
    codEnabled: true,
    razorpayKeyId: env.hasRazorpay ? env.RAZORPAY_KEY_ID : null,
    currency: 'INR',
  };
}

export function createDemoOrder({ amountInr, receipt }) {
  return {
    id: `order_demo_${crypto.randomBytes(8).toString('hex')}`,
    amount: Math.round(amountInr * 100),
    currency: 'INR',
    receipt,
    status: 'created',
    isDemo: true,
  };
}

export function createDemoReceiptSignature({ demoOrderId, demoPaymentId }) {
  return crypto
    .createHmac('sha256', env.JWT_ACCESS_SECRET)
    .update(`${demoOrderId}|${demoPaymentId}`)
    .digest('hex');
}

/**
 * Create a Razorpay order via REST API when Razorpay keys are configured.
 */
export async function createRazorpayOrder({ amountInr, receipt }) {
  if (!env.hasRazorpay) {
    throw new AppError(
      'Razorpay keys are not configured; please use Cash On Delivery (COD)',
      400
    );
  }

  const credentials = Buffer.from(
    `${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`
  ).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(amountInr * 100), // paise
      currency: 'INR',
      receipt,
      payment_capture: 1,
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new AppError(`Razorpay order creation failed: ${errBody}`, 502);
  }

  return response.json();
}

/**
 * Verify Razorpay payment signature using HMAC-SHA256 + constant-time comparison.
 */
export function verifyRazorpaySignature({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) {
  if (!env.hasRazorpay) return false;

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const providedBuf = Buffer.from(razorpaySignature || '', 'utf8');

  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

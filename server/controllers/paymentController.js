import crypto from 'crypto';
import { env } from '../config/env.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createDemoOrder,
  createDemoReceiptSignature,
  createRazorpayOrder,
  getPaymentCapabilities,
  verifyRazorpaySignature,
} from '../services/paymentService.js';
import { notifyUser } from '../services/notificationService.js';

async function loadOwnedUnpaidOrder(orderId, userId) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found', 404);
  }
  if (order.user.toString() !== userId.toString()) {
    throw new AppError('Forbidden', 403);
  }
  if (order.paymentStatus === 'paid') {
    throw new AppError('Order is already paid', 400);
  }
  return order;
}

async function markOrderAndPaymentPaid({
  order,
  userId,
  method,
  gatewayOrderId,
  gatewayPaymentId,
  gatewaySignature,
  notifyMessage,
}) {
  order.paymentMethod = method;
  order.paymentStatus = 'paid';
  await order.save();

  const payment = await Payment.findOneAndUpdate(
    { order: order._id },
    {
      $set: {
        method,
        status: 'paid',
        razorpayOrderId: gatewayOrderId,
        razorpayPaymentId: gatewayPaymentId,
        razorpaySignature: gatewaySignature,
        paidAt: new Date(),
      },
    },
    { new: true }
  );

  await notifyUser({
    recipientId: userId,
    roleTarget: 'customer',
    type: 'ORDER_UPDATE',
    title: `Payment Confirmed for ${order.orderNumber}`,
    message: notifyMessage,
    link: '/dashboard',
  });

  return { payment, order };
}

export const getPaymentConfig = asyncHandler(async (_req, res) => {
  res.json({ success: true, ...getPaymentCapabilities() });
});

export const createRazorpayOrderHandler = asyncHandler(async (req, res) => {
  const order = await loadOwnedUnpaidOrder(req.body.orderId, req.user._id);

  const rzpOrder = await createRazorpayOrder({
    amountInr: order.totalAmount,
    receipt: order.orderNumber,
  });

  await Payment.findOneAndUpdate(
    { order: order._id },
    {
      $set: {
        method: 'RAZORPAY',
        razorpayOrderId: rzpOrder.id,
        amount: order.totalAmount,
      },
    },
    { upsert: true }
  );

  res.json({
    success: true,
    razorpayOrder: rzpOrder,
    keyId: getPaymentCapabilities().razorpayKeyId,
    testMode: getPaymentCapabilities().testMode,
  });
});

export const verifyRazorpayPaymentHandler = asyncHandler(async (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
  const order = await loadOwnedUnpaidOrder(orderId, req.user._id);

  const existingPayment = await Payment.findOne({ order: order._id });
  if (!existingPayment || existingPayment.razorpayOrderId !== razorpayOrderId) {
    throw new AppError('Razorpay order ID does not match this order', 400);
  }

  const isValid = verifyRazorpaySignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  if (!isValid) {
    await Payment.findOneAndUpdate(
      { order: order._id },
      { $set: { status: 'failed' } }
    );
    throw new AppError('Invalid Razorpay payment signature', 400);
  }

  const result = await markOrderAndPaymentPaid({
    order,
    userId: req.user._id,
    method: 'RAZORPAY',
    gatewayOrderId: razorpayOrderId,
    gatewayPaymentId: razorpayPaymentId,
    gatewaySignature: razorpaySignature,
    notifyMessage: `Paid ₹${order.totalAmount} via Razorpay.`,
  });

  res.json({ success: true, ...result });
});

export const createDemoOrderHandler = asyncHandler(async (req, res) => {
  if (env.hasRazorpay) {
    throw new AppError('Demo checkout is disabled when Razorpay keys are configured', 403);
  }

  const order = await loadOwnedUnpaidOrder(req.body.orderId, req.user._id);
  const demoOrder = createDemoOrder({
    amountInr: order.totalAmount,
    receipt: order.orderNumber,
  });

  await Payment.findOneAndUpdate(
    { order: order._id },
    {
      $set: {
        method: 'DEMO_ONLINE',
        status: 'pending',
        razorpayOrderId: demoOrder.id,
        amount: order.totalAmount,
      },
    },
    { upsert: true }
  );

  res.json({ success: true, demoOrder });
});

export const confirmDemoPaymentHandler = asyncHandler(async (req, res) => {
  if (env.hasRazorpay) {
    throw new AppError('Demo checkout is disabled when Razorpay keys are configured', 403);
  }

  const { orderId, demoOrderId, channel, outcome } = req.body;
  const order = await loadOwnedUnpaidOrder(orderId, req.user._id);

  const existingPayment = await Payment.findOne({ order: order._id });
  if (!existingPayment || existingPayment.razorpayOrderId !== demoOrderId) {
    throw new AppError('Demo order ID does not match this order', 400);
  }

  if (outcome === 'failed') {
    await Payment.findOneAndUpdate(
      { order: order._id },
      { $set: { status: 'failed' } }
    );
    throw new AppError(`Simulated ${channel} payment failed (Test Mode)`, 400);
  }

  const demoPaymentId = `pay_demo_${crypto.randomBytes(8).toString('hex')}`;
  const demoSignature = createDemoReceiptSignature({ demoOrderId, demoPaymentId });

  const result = await markOrderAndPaymentPaid({
    order,
    userId: req.user._id,
    method: 'DEMO_ONLINE',
    gatewayOrderId: demoOrderId,
    gatewayPaymentId: demoPaymentId,
    gatewaySignature: demoSignature,
    notifyMessage: `Paid ₹${order.totalAmount} via Demo ${channel} (Test Mode).`,
  });

  res.json({ success: true, ...result });
});

export const listMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id })
    .populate('order', 'orderNumber status totalAmount')
    .sort({ createdAt: -1 });

  res.json({ success: true, payments });
});

export const listAllPayments = asyncHandler(async (_req, res) => {
  const payments = await Payment.find()
    .populate('user', 'name email phone')
    .populate('order', 'orderNumber status deliveryOption totalAmount paymentMethod shippingAddress')
    .sort({ createdAt: -1 });

  res.json({ success: true, payments });
});

export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['pending', 'paid', 'failed', 'refunded'].includes(status)) {
    throw new AppError('Invalid payment status', 400);
  }

  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    throw new AppError('Payment record not found', 404);
  }

  payment.status = status;
  if (status === 'paid' && !payment.paidAt) {
    payment.paidAt = new Date();
  }
  await payment.save();

  await Order.findByIdAndUpdate(payment.order, {
    $set: { paymentStatus: status },
  });

  res.json({ success: true, payment });
});

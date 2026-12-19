import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createRazorpayOrder,
  getPaymentCapabilities,
  verifyRazorpaySignature,
} from '../services/paymentService.js';
import { notifyUser } from '../services/notificationService.js';

export const getPaymentConfig = asyncHandler(async (_req, res) => {
  res.json({ success: true, ...getPaymentCapabilities() });
});

export const createRazorpayOrderHandler = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (order.user.toString() !== req.user._id.toString()) {
    throw new AppError('Forbidden', 403);
  }

  if (order.paymentStatus === 'paid') {
    throw new AppError('Order is already paid', 400);
  }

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
  });
});

export const verifyRazorpayPaymentHandler = asyncHandler(async (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (order.user.toString() !== req.user._id.toString()) {
    throw new AppError('Forbidden', 403);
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

  order.paymentMethod = 'RAZORPAY';
  order.paymentStatus = 'paid';
  await order.save();

  const payment = await Payment.findOneAndUpdate(
    { order: order._id },
    {
      $set: {
        method: 'RAZORPAY',
        status: 'paid',
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        paidAt: new Date(),
      },
    },
    { new: true }
  );

  await notifyUser({
    recipientId: req.user._id,
    roleTarget: 'customer',
    type: 'ORDER_UPDATE',
    title: `Payment Confirmed for ${order.orderNumber}`,
    message: `Paid ₹${order.totalAmount} via Razorpay.`,
    link: '/dashboard',
  });

  res.json({ success: true, payment, order });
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

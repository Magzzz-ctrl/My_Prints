import crypto from 'crypto';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Inventory } from '../models/Inventory.js';
import { Payment } from '../models/Payment.js';
import { DesignUpload } from '../models/DesignUpload.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateExpectedDelivery } from '../services/scheduleService.js';
import { notifyAllAdmins, notifyUser } from '../services/notificationService.js';
import { uploadBufferToCloudinary } from '../services/cloudinaryService.js';

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MP-${datePart}-${randPart}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const { items, deliveryOption, paymentMethod, isUrgent, shippingAddress } = req.body;

  const resolvedItems = [];
  let subtotal = 0;
  let totalQuantity = 0;

  for (const item of items) {
    const product = await Product.findOne({ _id: item.productId, isActive: true });
    if (!product) {
      throw new AppError(`Product ${item.productId} not found or inactive`, 404);
    }

    // Atomically check and decrement inventory
    const updatedInventory = await Inventory.findOneAndUpdate(
      {
        product: product._id,
        color: item.color,
        size: item.size,
        stockCount: { $gte: item.quantity },
      },
      { $inc: { stockCount: -item.quantity } },
      { new: true }
    );

    if (!updatedInventory) {
      throw new AppError(
        `Insufficient stock for ${product.name} (${item.color} / ${item.size})`,
        409
      );
    }

    if (updatedInventory.stockCount <= updatedInventory.lowStockThreshold) {
      await notifyAllAdmins({
        type: 'LOW_STOCK',
        title: 'Low Stock Alert',
        message: `${product.name} (${item.color} / ${item.size}) has ${updatedInventory.stockCount} left.`,
        link: '/admin',
      });
    }

    let verifiedFrontDesign = null;
    if (item.designUploadId) {
      verifiedFrontDesign = await DesignUpload.findOne({
        _id: item.designUploadId,
        user: req.user._id,
      });
      if (!verifiedFrontDesign) {
        throw new AppError('Unauthorized or missing front design upload', 403);
      }
    }

    let verifiedBackDesign = null;
    if (item.backDesignUploadId) {
      verifiedBackDesign = await DesignUpload.findOne({
        _id: item.backDesignUploadId,
        user: req.user._id,
      });
      if (!verifiedBackDesign) {
        throw new AppError('Unauthorized or missing backside design upload', 403);
      }
    }

    const lineTotal = product.basePrice * item.quantity;
    subtotal += lineTotal;
    totalQuantity += item.quantity;

    resolvedItems.push({
      product: product._id,
      productName: product.name,
      color: item.color,
      colorHex: item.colorHex || '#09090b',
      size: item.size,
      quantity: item.quantity,
      unitPrice: product.basePrice,
      printSide: item.printSide || 'front',
      designUpload: verifiedFrontDesign?._id || null,
      customImageUrl: verifiedFrontDesign?.imageUrl || item.customImageUrl || '',
      overlayPreviewUrl:
        verifiedFrontDesign?.overlayPreviewUrl || item.overlayPreviewUrl || '',
      placementConfig: item.placementConfig || {
        shirtTemplate: 'black',
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
      },
      backDesignUpload: verifiedBackDesign?._id || null,
      backImageUrl: verifiedBackDesign?.imageUrl || item.backImageUrl || '',
      backOverlayPreviewUrl:
        verifiedBackDesign?.overlayPreviewUrl || item.backOverlayPreviewUrl || '',
      backPlacementConfig: item.backPlacementConfig || {
        shirtTemplate: 'black',
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
      },
      printInstructions: item.printInstructions || '',
    });
  }

  const deliveryFee =
    deliveryOption === 'Express' ? 149 : subtotal >= 999 ? 0 : 49;
  const totalAmount = subtotal + deliveryFee;

  // Dual-mode payment safety: use Razorpay if configured, otherwise allow Demo Online Sandbox or COD
  const effectiveMethod =
    paymentMethod === 'RAZORPAY' && env.hasRazorpay
      ? 'RAZORPAY'
      : paymentMethod === 'DEMO_ONLINE' || (paymentMethod === 'RAZORPAY' && !env.hasRazorpay)
      ? 'DEMO_ONLINE'
      : 'COD';

  const schedule = await calculateExpectedDelivery({
    quantity: totalQuantity,
    deliveryOption,
    isUrgent,
    reserve: true,
  });

  const priorityScore =
    10 + (deliveryOption === 'Express' ? 20 : 0) + (isUrgent ? 50 : 0);

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    user: req.user._id,
    items: resolvedItems,
    deliveryOption,
    expectedDeliveryDate: schedule.expectedDeliveryDate,
    scheduledDateKey: schedule.scheduledDateKey,
    status: 'Order Submitted',
    isUrgent: Boolean(isUrgent),
    priorityScore,
    shippingAddress,
    subtotal,
    deliveryFee,
    totalAmount,
    paymentMethod: effectiveMethod,
    paymentStatus: 'pending',
    statusHistory: [
      {
        status: 'Order Submitted',
        note: `Order placed (${effectiveMethod}, ${deliveryOption} delivery)`,
        updatedBy: req.user._id,
      },
    ],
  });

  await Payment.create({
    order: order._id,
    user: req.user._id,
    method: effectiveMethod,
    status: 'pending',
    amount: totalAmount,
    currency: 'INR',
  });

  await notifyUser({
    recipientId: req.user._id,
    roleTarget: 'customer',
    type: 'ORDER_UPDATE',
    title: `Order ${order.orderNumber} Submitted`,
    message: `Your custom order is queued. Expected delivery: ${schedule.expectedDeliveryDate.toDateString()}.`,
    link: '/dashboard',
    metadata: { orderId: order._id },
  });

  await notifyAllAdmins({
    type: isUrgent ? 'URGENT' : 'ORDER_UPDATE',
    title: isUrgent
      ? `URGENT New Order ${order.orderNumber}`
      : `New Order ${order.orderNumber}`,
    message: `${req.user.name} ordered ${totalQuantity} shirt(s) (${deliveryOption}).`,
    link: '/admin',
    metadata: { orderId: order._id, isUrgent: Boolean(isUrgent) },
  });

  res.status(201).json({ success: true, order, schedule });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate('items.product', 'name slug thumbnailUrl')
    .sort({ createdAt: -1 });

  res.json({ success: true, orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate(
    'items.product',
    'name slug thumbnailUrl'
  );
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (
    req.user.role !== 'admin' &&
    order.user.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Forbidden: you cannot access this order', 403);
  }

  res.json({ success: true, order });
});

export const listAllOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }
  if (req.query.urgent === 'true') {
    filter.isUrgent = true;
  }

  const orders = await Order.find(filter)
    .populate('user', 'name email phone preferredLanguage')
    .populate('items.product', 'name slug category fabricWeightGsm')
    .sort({ priorityScore: -1, createdAt: -1 });

  res.json({ success: true, orders });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  order.status = status;
  if (status === 'Delivered' && order.paymentMethod === 'COD') {
    order.paymentStatus = 'paid';
    await Payment.findOneAndUpdate(
      { order: order._id },
      { $set: { status: 'paid', paidAt: new Date() } }
    );
  }

  order.statusHistory.push({
    status,
    note: note || `Status updated to ${status}`,
    updatedBy: req.user._id,
  });

  await order.save();

  await notifyUser({
    recipientId: order.user,
    roleTarget: 'customer',
    type: 'ORDER_UPDATE',
    title: `Order ${order.orderNumber}: ${status}`,
    message: note || `Your order moved to "${status}".`,
    link: '/dashboard',
    metadata: { orderId: order._id, status },
  });

  res.json({ success: true, order });
});

export const uploadMockupVersion = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (!req.file) {
    throw new AppError('Mockup image file is required', 400);
  }

  const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'myprints/mockups');
  const nextVersion = order.mockupVersions.length + 1;

  order.mockupVersions.push({
    version: nextVersion,
    imageUrl: uploaded.secure_url,
    publicId: uploaded.public_id,
    uploadedBy: req.user._id,
    notes: req.body.notes || `Mockup version v${nextVersion} ready for your review.`,
    status: 'pending',
  });

  order.status = 'Design Review';
  order.statusHistory.push({
    status: 'Design Review',
    note: `Admin uploaded mockup v${nextVersion} for customer approval`,
    updatedBy: req.user._id,
  });

  await order.save();

  await notifyUser({
    recipientId: order.user,
    roleTarget: 'customer',
    type: 'MOCKUP_READY',
    title: `Mockup v${nextVersion} Ready for ${order.orderNumber}`,
    message: 'Please review the design mockup and Approve or Request Modifications.',
    link: '/dashboard',
    metadata: { orderId: order._id, version: nextVersion },
  });

  res.status(201).json({ success: true, order });
});

export const respondToMockup = asyncHandler(async (req, res) => {
  const { decision, feedback } = req.body;
  const { id, versionId } = req.params;

  const order = await Order.findById(id);
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (
    req.user.role !== 'admin' &&
    order.user.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Forbidden', 403);
  }

  const mockup = order.mockupVersions.id(versionId);
  if (!mockup) {
    throw new AppError('Mockup version not found', 404);
  }

  mockup.status = decision;
  mockup.customerFeedback = feedback || '';
  mockup.respondedAt = new Date();

  const nextStatus =
    decision === 'approved' ? 'Design Approved' : 'Design Changes Requested';
  order.status = nextStatus;
  order.statusHistory.push({
    status: nextStatus,
    note: feedback
      ? `Mockup v${mockup.version} ${decision}: ${feedback}`
      : `Customer marked mockup v${mockup.version} as ${decision}`,
    updatedBy: req.user._id,
  });

  await order.save();

  await notifyAllAdmins({
    type: 'ORDER_UPDATE',
    title: `Mockup ${decision.replace('_', ' ')} (${order.orderNumber})`,
    message: feedback || `Customer responded to mockup v${mockup.version}.`,
    link: '/admin',
    metadata: { orderId: order._id, decision },
  });

  res.json({ success: true, order });
});

export const markOrderUrgent = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (
    req.user.role !== 'admin' &&
    order.user.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Forbidden', 403);
  }

  if (!order.isUrgent) {
    order.isUrgent = true;
    order.priorityScore = Math.max(order.priorityScore + 50, 80);
    order.statusHistory.push({
      status: order.status,
      note: 'Order escalated to URGENT priority',
      updatedBy: req.user._id,
    });
    await order.save();

    await notifyAllAdmins({
      type: 'URGENT',
      title: `URGENT Escalation: ${order.orderNumber}`,
      message: `${req.user.name} requested urgent production priority for order ${order.orderNumber}.`,
      link: '/admin',
      metadata: { orderId: order._id },
    });
  }

  res.json({ success: true, order });
});

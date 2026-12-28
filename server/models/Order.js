import mongoose from 'mongoose';
import { TSHIRT_SIZES } from './Product.js';

export const ORDER_STATUSES = [
  'Order Submitted',
  'Design Review',
  'Design Approved',
  'Design Changes Requested',
  'Printing Started',
  'Printing Completed',
  'Ready For Delivery',
  'Delivered',
];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productName: { type: String, required: true },
    color: { type: String, required: true },
    colorHex: { type: String, default: '#09090b' },
    size: { type: String, enum: TSHIRT_SIZES, required: true },
    quantity: { type: Number, required: true, min: 1, max: 500 },
    unitPrice: { type: Number, required: true, min: 0 },
    printSide: { type: String, enum: ['front', 'back', 'both'], default: 'front' },
    designUpload: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DesignUpload',
      default: null,
    },
    customImageUrl: { type: String, default: '' },
    overlayPreviewUrl: { type: String, default: '' },
    placementConfig: {
      shirtTemplate: {
        type: String,
        enum: ['black', 'white', 'oversized'],
        default: 'black',
      },
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      scale: { type: Number, default: 1 },
      rotation: { type: Number, default: 0 },
    },
    backDesignUpload: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DesignUpload',
      default: null,
    },
    backImageUrl: { type: String, default: '' },
    backOverlayPreviewUrl: { type: String, default: '' },
    backPlacementConfig: {
      shirtTemplate: {
        type: String,
        enum: ['black', 'white', 'oversized'],
        default: 'black',
      },
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      scale: { type: Number, default: 1 },
      rotation: { type: Number, default: 0 },
    },
    printInstructions: { type: String, default: '', maxlength: 1000 },
  },
  { _id: false }
);

const mockupVersionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    imageUrl: { type: String, required: true },
    publicId: { type: String, default: '' },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: { type: String, default: '', maxlength: 500 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'changes_requested'],
      default: 'pending',
    },
    customerFeedback: { type: String, default: '', maxlength: 1000 },
    respondedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      validate: [(v) => v.length > 0, 'Order must contain at least one item'],
    },
    deliveryOption: {
      type: String,
      enum: ['Standard', 'Express'],
      default: 'Standard',
    },
    expectedDeliveryDate: {
      type: Date,
      required: true,
      index: true,
    },
    scheduledDateKey: {
      type: String,
      default: '',
      index: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Order Submitted',
      index: true,
    },
    mockupVersions: {
      type: [mockupVersionSchema],
      default: [],
    },
    isUrgent: {
      type: Boolean,
      default: false,
      index: true,
    },
    priorityScore: {
      type: Number,
      default: 10,
      index: true,
    },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: { type: String, default: '' },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['RAZORPAY', 'DEMO_ONLINE', 'COD'],
      default: 'COD',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    statusHistory: {
      type: [
        {
          status: { type: String, enum: ORDER_STATUSES, required: true },
          note: { type: String, default: '' },
          updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
          updatedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

orderSchema.index({ priorityScore: -1, createdAt: -1 });

export const Order = mongoose.model('Order', orderSchema);

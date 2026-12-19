import mongoose from 'mongoose';
import { TSHIRT_SIZES } from './Product.js';

const inventorySchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    color: {
      type: String,
      required: true,
      trim: true,
    },
    size: {
      type: String,
      required: true,
      enum: TSHIRT_SIZES,
    },
    stockCount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    reservedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 10,
    },
  },
  { timestamps: true }
);

inventorySchema.index({ product: 1, color: 1, size: 1 }, { unique: true });

inventorySchema.virtual('isLowStock').get(function () {
  return this.stockCount <= this.lowStockThreshold;
});

inventorySchema.set('toJSON', { virtuals: true });

export const Inventory = mongoose.model('Inventory', inventorySchema);

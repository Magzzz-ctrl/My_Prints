import mongoose from 'mongoose';

export const TSHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    brand: {
      type: String,
      trim: true,
      default: 'MV Fashion',
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['classic', 'oversized', 'premium', 'hoodie'],
      default: 'classic',
      index: true,
    },
    fabricWeightGsm: {
      type: Number,
      default: 180,
    },
    fitType: {
      type: String,
      default: 'Regular Fit',
    },
    basePrice: {
      type: Number,
      required: true,
      min: 0,
    },
    expressFee: {
      type: Number,
      default: 149,
      min: 0,
    },
    availableColors: {
      type: [
        {
          name: { type: String, required: true },
          hex: { type: String, required: true },
          templateKey: {
            type: String,
            enum: ['black', 'white', 'oversized'],
            default: 'black',
          },
        },
      ],
      default: [],
    },
    availableSizes: {
      type: [String],
      enum: TSHIRT_SIZES,
      default: TSHIRT_SIZES,
    },
    templateImages: {
      black: { type: String, default: '' },
      white: { type: String, default: '' },
      oversized: { type: String, default: '' },
    },
    thumbnailUrl: {
      type: String,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export const Product = mongoose.model('Product', productSchema);

import mongoose from 'mongoose';

const designUploadSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
    },
    imageUrl: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      required: true,
      index: true,
    },
    width: {
      type: Number,
      default: 0,
    },
    height: {
      type: Number,
      default: 0,
    },
    format: {
      type: String,
      default: 'png',
    },
    bytes: {
      type: Number,
      default: 0,
    },
    shirtTemplate: {
      type: String,
      enum: ['black', 'white', 'oversized'],
      default: 'black',
    },
    side: {
      type: String,
      enum: ['front', 'back'],
      default: 'front',
    },
    colorHex: {
      type: String,
      default: '#09090b',
    },
    overlayPreviewUrl: {
      type: String,
      default: '',
    },
    placementConfig: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      scale: { type: Number, default: 1 },
      rotation: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const DesignUpload = mongoose.model('DesignUpload', designUploadSchema);

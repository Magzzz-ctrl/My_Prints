import { DesignUpload } from '../models/DesignUpload.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  buildShirtOverlayUrl,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.js';

export const uploadDesign = asyncHandler(async (req, res) => {
  const designFile = req.files?.design?.[0] || req.file;
  const previewFile = req.files?.preview?.[0];

  if (!designFile) {
    throw new AppError('Please attach an image file to upload', 400);
  }

  const shirtTemplate = ['black', 'white', 'oversized'].includes(req.body.shirtTemplate)
    ? req.body.shirtTemplate
    : 'black';
  const side = req.body.side === 'back' ? 'back' : 'front';
  const colorHex = req.body.colorHex || '';

  const result = await uploadBufferToCloudinary(designFile.buffer, 'myprints/designs');

  const placementConfig = {
    x: Number(req.body.x || 0),
    y: Number(req.body.y || 0),
    scale: Number(req.body.scale || 1),
    rotation: Number(req.body.rotation || 0),
  };

  let overlayPreviewUrl = '';
  if (previewFile) {
    const previewUpload = await uploadBufferToCloudinary(
      previewFile.buffer,
      'myprints/previews'
    );
    overlayPreviewUrl = previewUpload.secure_url;
  } else {
    overlayPreviewUrl = buildShirtOverlayUrl(
      result.public_id,
      shirtTemplate,
      placementConfig,
      colorHex
    );
  }

  const design = await DesignUpload.create({
    user: req.user._id,
    originalFilename: designFile.originalname,
    imageUrl: result.secure_url,
    publicId: result.public_id,
    width: result.width || 0,
    height: result.height || 0,
    format: result.format || 'png',
    bytes: result.bytes || designFile.size,
    shirtTemplate,
    side,
    colorHex: colorHex || '#09090b',
    overlayPreviewUrl,
    placementConfig,
  });

  res.status(201).json({ success: true, design });
});

export const listMyDesigns = asyncHandler(async (req, res) => {
  const designs = await DesignUpload.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, designs });
});

export const listAllDesigns = asyncHandler(async (_req, res) => {
  const designs = await DesignUpload.find()
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 });
  res.json({ success: true, designs });
});

export const deleteDesign = asyncHandler(async (req, res) => {
  const design = await DesignUpload.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!design) {
    throw new AppError('Design upload not found', 404);
  }

  res.json({ success: true, message: 'Design deleted from your library' });
});

import { cloudinary } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Upload an in-memory image buffer directly to Cloudinary (zero local disk storage).
 */
export async function uploadBufferToCloudinary(buffer, folder = 'myprints/designs') {
  if (!env.hasCloudinary) {
    throw new AppError(
      'Cloudinary credentials are not configured in server/.env',
      503
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['png', 'jpg', 'jpeg', 'webp', 'svg'],
        transformation: [{ quality: 'auto:good', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          return reject(new AppError(`Cloudinary upload failed: ${error.message}`, 502));
        }
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

/**
 * Generate a zero-cost Cloudinary overlay transformation URL.
 * Uses Cloudinary's dynamic URL transformations to composite/resize artwork cleanly.
 */
export function buildShirtOverlayUrl(
  publicId,
  shirtTemplate = 'black',
  _placement = {},
  colorHex = ''
) {
  if (!env.CLOUDINARY_CLOUD_NAME || !publicId) return '';

  const cleanHex = colorHex ? colorHex.replace('#', '') : '';
  const bgHex =
    /^[0-9a-fA-F]{6}$/.test(cleanHex)
      ? cleanHex
      : shirtTemplate === 'white'
      ? 'f8fafc'
      : shirtTemplate === 'oversized'
      ? '1e293b'
      : '09090b';

  // Single padded artwork URL (never layer publicId on top of itself)
  return `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/w_800,h_800,c_pad,b_rgb:${bgHex}/f_auto,q_auto/${publicId}`;
}

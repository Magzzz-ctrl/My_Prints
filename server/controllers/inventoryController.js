import { Inventory } from '../models/Inventory.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notifyAllAdmins } from '../services/notificationService.js';

export const listInventory = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.productId) filter.product = req.query.productId;

  const inventory = await Inventory.find(filter)
    .populate('product', 'name slug category brand')
    .sort({ stockCount: 1 });

  res.json({ success: true, inventory });
});

export const updateInventory = asyncHandler(async (req, res) => {
  const { productId, color, size, stockCount, lowStockThreshold } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const updateData = { stockCount };
  if (lowStockThreshold !== undefined) {
    updateData.lowStockThreshold = lowStockThreshold;
  }

  const item = await Inventory.findOneAndUpdate(
    { product: productId, color, size },
    { $set: updateData },
    { upsert: true, new: true, runValidators: true }
  ).populate('product', 'name slug brand');

  if (item.stockCount <= item.lowStockThreshold) {
    await notifyAllAdmins({
      type: 'LOW_STOCK',
      title: 'Low Stock Alert',
      message: `${product.name} (${color} / ${size}) is down to ${item.stockCount} units.`,
      link: '/admin',
      metadata: { inventoryId: item._id, productId, color, size },
    });
  }

  res.json({ success: true, item });
});

import { Product } from '../models/Product.js';
import { Inventory } from '../models/Inventory.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listProducts = asyncHandler(async (req, res) => {
  const { category, search, featured } = req.query;
  const filter = { isActive: true };

  if (category && category !== 'all') filter.category = category;
  if (featured === 'true') filter.featured = true;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { tags: { $in: [new RegExp(search, 'i')] } },
    ];
  }

  const products = await Product.find(filter).sort({ featured: -1, createdAt: -1 }).lean();

  // Attach aggregated inventory stock per product
  const productIds = products.map((p) => p._id);
  const inventoryDocs = await Inventory.find({ product: { $in: productIds } }).lean();

  const inventoryByProduct = new Map();
  for (const item of inventoryDocs) {
    const key = item.product.toString();
    if (!inventoryByProduct.has(key)) inventoryByProduct.set(key, []);
    inventoryByProduct.get(key).push(item);
  }

  const enriched = products.map((p) => {
    const inv = inventoryByProduct.get(p._id.toString()) || [];
    const totalStock = inv.reduce((sum, i) => sum + i.stockCount, 0);
    return { ...p, inventory: inv, totalStock };
  });

  res.json({ success: true, products: enriched });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const inventory = await Inventory.find({ product: product._id }).lean();
  res.json({ success: true, product: { ...product, inventory } });
});

export const createProduct = asyncHandler(async (req, res) => {
  const slug =
    req.body.slug ||
    req.body.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const product = await Product.create({ ...req.body, slug });
  res.status(201).json({ success: true, product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  res.json({ success: true, product });
});

import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Inventory } from '../models/Inventory.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toSafeObject() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.phone !== undefined) updates.phone = req.body.phone;
  if (req.body.preferredLanguage !== undefined) {
    updates.preferredLanguage = req.body.preferredLanguage;
  }
  if (req.body.address !== undefined) {
    updates.address = { ...req.user.address?.toObject?.(), ...req.body.address };
  }

  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  res.json({ success: true, user: updated.toSafeObject() });
});

export const listCustomers = asyncHandler(async (_req, res) => {
  const customers = await User.find({ role: 'customer' })
    .sort({ createdAt: -1 })
    .select('name email phone preferredLanguage isActive createdAt');

  res.json({ success: true, customers });
});

export const getAdminStats = asyncHandler(async (_req, res) => {
  const [totalOrders, pendingOrders, completedOrders, customerCount, orders, lowStockItems] =
    await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: { $ne: 'Delivered' } }),
      Order.countDocuments({ status: 'Delivered' }),
      User.countDocuments({ role: 'customer' }),
      Order.find().select('totalAmount status createdAt isUrgent paymentStatus').lean(),
      Inventory.find({ $expr: { $lte: ['$stockCount', '$lowStockThreshold'] } })
        .populate('product', 'name slug')
        .lean(),
    ]);

  const totalRevenue = orders
    .filter((o) => o.paymentStatus === 'paid' || o.status === 'Delivered')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const projectedRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const urgentCount = orders.filter((o) => o.isUrgent && o.status !== 'Delivered').length;

  // Build 7-day order & revenue trend chart data
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    const dayOrders = orders.filter(
      (o) => new Date(o.createdAt).toISOString().split('T')[0] === key
    );
    days.push({
      date: key.slice(5),
      orders: dayOrders.length,
      revenue: dayOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    });
  }

  // Status distribution for bar chart
  const statusMap = {};
  for (const o of orders) {
    statusMap[o.status] = (statusMap[o.status] || 0) + 1;
  }

  res.json({
    success: true,
    stats: {
      totalOrders,
      pendingOrders,
      completedOrders,
      customerCount,
      totalRevenue,
      projectedRevenue,
      urgentCount,
      lowStockCount: lowStockItems.length,
      lowStockItems,
      dailyTrend: days,
      statusDistribution: Object.entries(statusMap).map(([status, count]) => ({
        status,
        count,
      })),
    },
  });
});

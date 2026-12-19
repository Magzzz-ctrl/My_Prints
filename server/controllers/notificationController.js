import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false,
  });

  res.json({ success: true, notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notif) {
    throw new AppError('Notification not found', 404);
  }
  res.json({ success: true, notification: notif });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );
  res.json({ success: true });
});

export const createBroadcastNotification = asyncHandler(async (req, res) => {
  const { recipientId, title, message, type = 'SYSTEM', link = '/dashboard' } = req.body;

  if (!title || !message) {
    throw new AppError('Title and message are required', 400);
  }

  if (recipientId) {
    const notif = await Notification.create({
      recipient: recipientId,
      roleTarget: 'customer',
      type,
      title,
      message,
      link,
    });
    return res.status(201).json({ success: true, count: 1, notifications: [notif] });
  }

  const customers = await User.find({ role: 'customer', isActive: true }).select('_id');
  const docs = customers.map((c) => ({
    recipient: c._id,
    roleTarget: 'customer',
    type,
    title,
    message,
    link,
  }));

  const created = docs.length ? await Notification.insertMany(docs) : [];
  res.status(201).json({ success: true, count: created.length });
});

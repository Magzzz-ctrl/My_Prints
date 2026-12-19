import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

export async function notifyUser({
  recipientId,
  roleTarget = 'customer',
  type = 'SYSTEM',
  title,
  message,
  link = '/dashboard',
  metadata = {},
}) {
  return Notification.create({
    recipient: recipientId,
    roleTarget,
    type,
    title,
    message,
    link,
    metadata,
  });
}

export async function notifyAllAdmins({
  type = 'SYSTEM',
  title,
  message,
  link = '/admin',
  metadata = {},
}) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  if (!admins.length) return [];

  const docs = admins.map((admin) => ({
    recipient: admin._id,
    roleTarget: 'admin',
    type,
    title,
    message,
    link,
    metadata,
  }));

  return Notification.insertMany(docs);
}

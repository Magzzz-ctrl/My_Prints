import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

/**
 * Provision the real store owner/admin account from server/.env credentials.
 * Never hardcodes any credentials in source code.
 */
export async function ensureEnvAdmin({ updateExisting = false } = {}) {
  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;

  if (!email || !password) {
    return { status: 'skipped', reason: 'ADMIN_EMAIL or ADMIN_PASSWORD not set in server/.env' };
  }

  if (password.length < 8) {
    console.warn('⚠️ ADMIN_PASSWORD in server/.env must be at least 8 characters. Skipping admin bootstrap.');
    return { status: 'skipped', reason: 'ADMIN_PASSWORD too short' };
  }

  const existing = await User.findOne({ email }).select('+passwordHash');
  if (existing && !updateExisting) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
    }
    return { status: 'exists', email };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  if (existing) {
    existing.name = env.ADMIN_NAME || existing.name;
    existing.phone = env.ADMIN_PHONE || existing.phone;
    existing.role = 'admin';
    existing.isActive = true;
    existing.passwordHash = passwordHash;
    await existing.save();
    return { status: 'updated', email };
  }

  await User.create({
    name: env.ADMIN_NAME || 'Studio Owner',
    email,
    passwordHash,
    phone: env.ADMIN_PHONE || '',
    role: 'admin',
    preferredLanguage: 'en',
  });

  return { status: 'created', email };
}

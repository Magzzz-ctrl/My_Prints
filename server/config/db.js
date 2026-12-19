import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB Atlas (M0 free tier) using Mongoose.
 */
export async function connectDB() {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(env.MONGODB_URI, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

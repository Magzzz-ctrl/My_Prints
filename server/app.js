import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import productRoutes from './routes/productRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import chatbotRoutes from './routes/chatbotRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = new Set(
    [
      ...env.CLIENT_URL.split(',').map((u) => u.trim().replace(/\/+$/, '')),
      'https://my-prints-brown.vercel.app',
      ...(!env.isProd ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : []),
    ].filter(Boolean)
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const cleanOrigin = origin.trim().replace(/\/+$/, '');
        if (allowedOrigins.has(cleanOrigin)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS blocked origin: ${origin}`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  const createLimiter = (max, message) =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, message },
    });

  const apiLimiter = createLimiter(150, 'Too many requests, please try again shortly.');
  const authLimiter = createLimiter(20, 'Too many auth attempts, please wait 15 minutes.');
  const chatbotLimiter = createLimiter(25, 'Too many assistant requests, please wait a few minutes.');
  const uploadLimiter = createLimiter(20, 'Too many upload requests, please wait a few minutes.');
  const paymentLimiter = createLimiter(25, 'Too many payment requests, please wait a few minutes.');

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter);
  app.use('/api/chatbot/message', chatbotLimiter);
  app.use('/api/uploads', uploadLimiter);
  app.use('/api/payments/razorpay', paymentLimiter);
  app.use('/api/payments/demo', paymentLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'MyPrints API',
      timestamp: new Date().toISOString(),
      features: {
        cloudinary: env.hasCloudinary,
        groq: env.hasGroq,
        razorpay: env.hasRazorpay,
        codFallback: !env.hasRazorpay,
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/uploads', uploadRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/schedules', scheduleRoutes);
  app.use('/api/chatbot', chatbotRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

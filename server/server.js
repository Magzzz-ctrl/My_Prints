import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { ensureEnvAdmin } from './services/adminBootstrapService.js';

async function bootstrap() {
  await connectDB();
  const adminSync = await ensureEnvAdmin({ updateExisting: false });
  if (adminSync.status === 'created') {
    console.log(`🔐 Admin account provisioned from server/.env: ${adminSync.email}`);
  }
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 MyPrints API running on http://localhost:${env.PORT}`);
    console.log(
      `   Features -> Cloudinary: ${env.hasCloudinary ? 'ON' : 'OFF'} | Groq AI: ${
        env.hasGroq ? 'ON' : 'FALLBACK'
      } | Payment: ${env.hasRazorpay ? 'RAZORPAY + COD' : 'COD AUTO-FALLBACK'}`
    );
  });

  const shutdown = () => {
    console.log('Shutting down MyPrints server...');
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

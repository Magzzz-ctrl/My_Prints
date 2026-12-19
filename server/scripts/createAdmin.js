import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { ensureEnvAdmin } from '../services/adminBootstrapService.js';

async function run() {
  await connectDB();
  const result = await ensureEnvAdmin({ updateExisting: true });

  if (result.status === 'skipped') {
    console.error(`❌ Admin not created: ${result.reason}`);
    console.error('   Add ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (min 8 chars) to server/.env and re-run.');
    process.exitCode = 1;
  } else {
    console.log(`✅ Admin account ${result.status}: ${result.email}`);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('❌ Failed to provision admin:', err);
  process.exit(1);
});

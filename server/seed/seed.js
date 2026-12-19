import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Product, TSHIRT_SIZES } from '../models/Product.js';
import { Inventory } from '../models/Inventory.js';
import { Schedule } from '../models/Schedule.js';
import { formatDateKey } from '../services/scheduleService.js';
import { ensureEnvAdmin } from '../services/adminBootstrapService.js';

const STANDARD_COLORS = [
  { name: 'Midnight Black', hex: '#09090b', templateKey: 'black' },
  { name: 'Pure White', hex: '#f8fafc', templateKey: 'white' },
  { name: 'Royal Blue', hex: '#1d4ed8', templateKey: 'black' },
  { name: 'Crimson Red', hex: '#b91c1c', templateKey: 'black' },
  { name: 'Espresso Brown', hex: '#6b3e26', templateKey: 'black' },
];

const SAMPLE_PRODUCTS = [
  {
    name: 'Classic Essential Crewneck Tee',
    brand: 'MV Fashion Classics',
    slug: 'classic-essential-crewneck-tee',
    description:
      '180 GSM combed ringspun cotton built for crisp DTG and screen printing. Pre-shrunk with reinforced shoulder taping and ultra-smooth print surface.',
    category: 'classic',
    fabricWeightGsm: 180,
    fitType: 'Regular Fit',
    basePrice: 499,
    expressFee: 149,
    availableColors: STANDARD_COLORS,
    availableSizes: TSHIRT_SIZES,
    templateImages: {
      black: 'black-tee',
      white: 'white-tee',
      oversized: 'oversized-tee',
    },
    tags: ['bestseller', '180gsm', 'cotton', 'dtg-ready'],
    featured: true,
  },
  {
    name: 'Heavyweight Drop-Shoulder Oversized Tee',
    brand: 'MV Fashion Streetwear',
    slug: 'heavyweight-oversized-tee',
    description:
      '240 GSM French Terry streetwear silhouette with dropped shoulders and boxy drape. Ideal for bold back prints, brand merch, and college fest drops.',
    category: 'oversized',
    fabricWeightGsm: 240,
    fitType: 'Oversized Boxy',
    basePrice: 699,
    expressFee: 149,
    availableColors: [
      { name: 'Midnight Black', hex: '#09090b', templateKey: 'oversized' },
      { name: 'Pure White', hex: '#f8fafc', templateKey: 'oversized' },
      { name: 'Royal Blue', hex: '#1d4ed8', templateKey: 'oversized' },
      { name: 'Crimson Red', hex: '#b91c1c', templateKey: 'oversized' },
      { name: 'Espresso Brown', hex: '#6b3e26', templateKey: 'oversized' },
      { name: 'Charcoal Slate', hex: '#1e293b', templateKey: 'oversized' },
    ],
    availableSizes: TSHIRT_SIZES,
    templateImages: {
      black: 'black-tee',
      white: 'white-tee',
      oversized: 'oversized-tee',
    },
    tags: ['oversized', '240gsm', 'streetwear'],
    featured: true,
  },
  {
    name: 'Supima Ultra-Soft Studio Tee',
    brand: 'MV Fashion Luxe',
    slug: 'supima-ultra-soft-studio-tee',
    description:
      '200 GSM extra-long staple Supima cotton offering vibrant ink absorption and zero pilling after 50+ washes. Built for creators and startup merch.',
    category: 'premium',
    fabricWeightGsm: 200,
    fitType: 'Tailored Fit',
    basePrice: 799,
    expressFee: 149,
    availableColors: STANDARD_COLORS,
    availableSizes: TSHIRT_SIZES,
    templateImages: {
      black: 'black-tee',
      white: 'white-tee',
      oversized: 'oversized-tee',
    },
    tags: ['supima', 'premium', 'creator-choice'],
    featured: true,
  },
  {
    name: 'Campus Hackathon Bulk Pack Tee',
    brand: 'MV Fashion Campus',
    slug: 'campus-hackathon-bulk-tee',
    description:
      'Breathable 160 GSM bio-washed cotton engineered for college fests, hackathons, and club events with high-speed bulk turnaround.',
    category: 'classic',
    fabricWeightGsm: 160,
    fitType: 'Unisex Classic',
    basePrice: 399,
    expressFee: 129,
    availableColors: STANDARD_COLORS,
    availableSizes: TSHIRT_SIZES,
    templateImages: {
      black: 'black-tee',
      white: 'white-tee',
      oversized: 'oversized-tee',
    },
    tags: ['event', 'bulk', 'budget-friendly'],
    featured: false,
  },
];

async function seed() {
  await connectDB();
  console.log('🌱 Seeding My_Prints catalog, inventory & print schedules...');

  // 1. Provision real Admin from server/.env if configured
  const adminResult = await ensureEnvAdmin({ updateExisting: false });
  if (adminResult.status === 'skipped') {
    console.log('ℹ️  No ADMIN_EMAIL/ADMIN_PASSWORD in server/.env (skipping admin creation).');
  } else {
    console.log(`🔐 Admin (${adminResult.status}): ${adminResult.email}`);
  }

  // 2. Products & Inventory
  for (const prodData of SAMPLE_PRODUCTS) {
    const product = await Product.findOneAndUpdate(
      { slug: prodData.slug },
      { $set: prodData },
      { upsert: true, new: true }
    );

    for (const colorObj of product.availableColors) {
      for (const size of product.availableSizes) {
        const isLowSample = size === 'XXL' && colorObj.templateKey === 'oversized';
        await Inventory.findOneAndUpdate(
          { product: product._id, color: colorObj.name, size },
          {
            $setOnInsert: {
              stockCount: isLowSample ? 6 : 45,
              lowStockThreshold: 10,
            },
          },
          { upsert: true }
        );
      }
    }
  }

  // 3. Default Daily Print Schedules (next 7 days at 50/day capacity)
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() + i);
    const key = formatDateKey(d);
    await Schedule.findOneAndUpdate(
      { date: key },
      {
        $setOnInsert: {
          dailyCapacity: 50,
          bookedUnits: 0,
          notes: 'Standard studio shift (50 prints/day)',
        },
      },
      { upsert: true }
    );
  }

  console.log('✅ Catalog, inventory, and schedules seeded!');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});

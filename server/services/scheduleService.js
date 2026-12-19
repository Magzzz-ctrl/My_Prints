import { env } from '../config/env.js';
import { Schedule } from '../models/Schedule.js';
import { Order } from '../models/Order.js';

export function formatDateKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

/**
 * Calculate print queue slot and Expected Delivery Date from Schedules + pending orders.
 * If reserve=true, atomically reserves `quantity` units on the assigned print day.
 */
export async function calculateExpectedDelivery({
  quantity = 1,
  deliveryOption = 'Standard',
  isUrgent = false,
  reserve = false,
}) {
  const defaultCap = env.DAILY_PRINT_CAPACITY || 50;
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);

  // Look ahead up to 30 days to find available print capacity
  const candidateKeys = [];
  for (let offset = isUrgent || deliveryOption === 'Express' ? 0 : 1; offset < 30; offset += 1) {
    candidateKeys.push(formatDateKey(addDays(startDate, offset)));
  }

  const existingSchedules = await Schedule.find({
    date: { $in: candidateKeys },
  }).lean();

  const scheduleMap = new Map(existingSchedules.map((s) => [s.date, s]));

  let chosenKey = candidateKeys[candidateKeys.length - 1];
  let chosenCapacity = defaultCap;
  let chosenBooked = 0;

  for (const key of candidateKeys) {
    const slot = scheduleMap.get(key);
    const cap = slot?.dailyCapacity ?? defaultCap;
    const booked = slot?.bookedUnits ?? 0;

    if (booked + quantity <= cap || (isUrgent && booked < cap * 1.2)) {
      chosenKey = key;
      chosenCapacity = cap;
      chosenBooked = booked;
      break;
    }
  }

  if (reserve) {
    await Schedule.findOneAndUpdate(
      { date: chosenKey },
      {
        $setOnInsert: { dailyCapacity: defaultCap },
        $inc: { bookedUnits: quantity },
      },
      { upsert: true, new: true }
    );
  }

  const printDate = new Date(`${chosenKey}T00:00:00.000Z`);
  const shippingDays = deliveryOption === 'Express' || isUrgent ? 1 : 3;
  const expectedDeliveryDate = addDays(printDate, shippingDays);

  // Compute live queue stats for AI assistant transparency
  const activeOrdersAgg = await Order.aggregate([
    {
      $match: {
        status: { $nin: ['Delivered', 'Ready For Delivery'] },
      },
    },
    { $unwind: '$items' },
    { $group: { _id: null, totalUnits: { $sum: '$items.quantity' } } },
  ]);
  const pendingQueueUnits = activeOrdersAgg[0]?.totalUnits || 0;

  return {
    scheduledDateKey: chosenKey,
    printSlotDate: printDate,
    expectedDeliveryDate,
    dailyCapacity: chosenCapacity,
    slotBookedUnits: chosenBooked,
    pendingQueueUnits,
    shippingDays,
  };
}

import { Schedule } from '../models/Schedule.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateExpectedDelivery } from '../services/scheduleService.js';

export const getScheduleEstimate = asyncHandler(async (req, res) => {
  const quantity = Math.max(1, Number(req.query.quantity || 1));
  const deliveryOption = req.query.deliveryOption === 'Express' ? 'Express' : 'Standard';
  const isUrgent = req.query.isUrgent === 'true';

  const estimate = await calculateExpectedDelivery({
    quantity,
    deliveryOption,
    isUrgent,
    reserve: false,
  });

  res.json({ success: true, estimate });
});

export const listSchedules = asyncHandler(async (_req, res) => {
  const schedules = await Schedule.find().sort({ date: 1 }).limit(30);
  res.json({ success: true, schedules });
});

export const upsertSchedule = asyncHandler(async (req, res) => {
  const { date, dailyCapacity, notes } = req.body;
  const schedule = await Schedule.findOneAndUpdate(
    { date },
    { $set: { dailyCapacity, notes } },
    { upsert: true, new: true, runValidators: true }
  );
  res.json({ success: true, schedule });
});

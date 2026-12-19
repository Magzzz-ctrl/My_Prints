import mongoose from 'mongoose';

const scheduleSchema = new mongoose.Schema(
  {
    date: {
      type: String, // Format: YYYY-MM-DD
      required: true,
      unique: true,
      index: true,
    },
    dailyCapacity: {
      type: Number,
      required: true,
      min: 1,
      default: 50,
    },
    bookedUnits: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 300,
    },
  },
  { timestamps: true }
);

export const Schedule = mongoose.model('Schedule', scheduleSchema);

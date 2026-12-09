import mongoose from 'mongoose';

const dayPlanSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    morning: { type: [String], default: [] },
    placesToVisit: { type: [String], default: [] },
    lunch: { type: String, default: '' },
    afternoon: { type: [String], default: [] },
    evening: { type: [String], default: [] },
    dinner: { type: String, default: '' },
    localFoodExperience: { type: String, default: '' },
    transportTips: { type: String, default: '' },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 140,
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      maxlength: 120,
    },
    startingLocation: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    travelDates: {
      startDate: { type: Date },
      endDate: { type: Date },
    },
    duration: {
      type: Number,
      required: true,
      min: [1, 'Duration must be at least 1 day'],
      max: [30, 'Duration cannot exceed 30 days'],
    },
    travellers: {
      type: Number,
      required: true,
      min: [1, 'At least 1 traveller required'],
      max: [30, 'Travellers cannot exceed 30'],
    },
    budget: {
      amount: { type: Number, required: true, min: 0 },
      currency: { type: String, default: 'INR', uppercase: true, trim: true },
    },
    preferences: {
      travelStyle: { type: String, default: '' },
      interests: { type: [String], default: [] },
      foodPreferences: { type: String, default: 'any' },
      accommodationPreference: { type: String, default: 'mid-range' },
    },
    itinerary: {
      overview: { type: String, default: '' },
      days: { type: [dayPlanSchema], default: [] },
      travelTips: { type: [String], default: [] },
      packingSuggestions: { type: [String], default: [] },
      disclaimer: {
        type: String,
        default: 'AI-generated advisory itinerary. Verify timings, availability, and live fares before booking.',
      },
    },
    estimatedExpenses: {
      accommodation: { type: Number, default: 0, min: 0 },
      food: { type: Number, default: 0, min: 0 },
      transportation: { type: Number, default: 0, min: 0 },
      activities: { type: Number, default: 0, min: 0 },
      miscellaneous: { type: Number, default: 0, min: 0 },
      total: { type: Number, default: 0, min: 0 },
      currency: { type: String, default: 'INR', uppercase: true },
    },
    notes: {
      type: String,
      maxlength: 2000,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

tripSchema.index({ userId: 1, createdAt: -1 });
tripSchema.index({ userId: 1, destination: 1 });

export const Trip = mongoose.model('Trip', tripSchema);

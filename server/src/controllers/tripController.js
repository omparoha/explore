import { Trip } from '../models/Trip.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listTrips = asyncHandler(async (req, res) => {
  const trips = await Trip.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, {
    message: 'Trips retrieved',
    data: { trips },
  });
});

export const getTripById = asyncHandler(async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, userId: req.user._id });
  if (!trip) {
    throw new ApiError(404, 'Trip not found');
  }
  return sendSuccess(res, {
    message: 'Trip retrieved',
    data: { trip },
  });
});

export const createTrip = asyncHandler(async (req, res) => {
  const payload = req.body;
  const expenses = payload.estimatedExpenses || {};
  const computedTotal =
    Number(expenses.accommodation || 0) +
    Number(expenses.food || 0) +
    Number(expenses.transportation || 0) +
    Number(expenses.activities || 0) +
    Number(expenses.miscellaneous || 0);

  const trip = await Trip.create({
    ...payload,
    userId: req.user._id,
    title: payload.title || `${payload.destination} (${payload.duration} Days)`,
    estimatedExpenses: {
      ...expenses,
      total: expenses.total || computedTotal,
      currency: expenses.currency || payload.budget?.currency || 'INR',
    },
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Trip saved successfully',
    data: { trip },
  });
});

export const updateTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, userId: req.user._id });
  if (!trip) {
    throw new ApiError(404, 'Trip not found');
  }

  const updates = req.body;
  Object.keys(updates).forEach((key) => {
    if (updates[key] !== undefined) {
      trip[key] = updates[key];
    }
  });

  if (updates.estimatedExpenses) {
    const e = trip.estimatedExpenses;
    e.total =
      Number(e.accommodation || 0) +
      Number(e.food || 0) +
      Number(e.transportation || 0) +
      Number(e.activities || 0) +
      Number(e.miscellaneous || 0);
  }

  await trip.save();

  return sendSuccess(res, {
    message: 'Trip updated successfully',
    data: { trip },
  });
});

export const deleteTrip = asyncHandler(async (req, res) => {
  const deleted = await Trip.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) {
    throw new ApiError(404, 'Trip not found');
  }
  return sendSuccess(res, {
    message: 'Trip deleted successfully',
    data: { id: req.params.id },
  });
});

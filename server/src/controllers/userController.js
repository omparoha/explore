import { User } from '../models/User.js';
import { SavedDestination } from '../models/SavedDestination.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'User profile retrieved',
    data: {
      user: req.user.toSafeObject(),
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, travelPreferences } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (name) {
    user.name = name;
  }
  if (travelPreferences) {
    user.travelPreferences = {
      ...user.travelPreferences.toObject(),
      ...travelPreferences,
    };
  }

  await user.save();

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: {
      user: user.toSafeObject(),
    },
  });
});

export const getSavedDestinations = asyncHandler(async (req, res) => {
  const destinations = await SavedDestination.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, {
    message: 'Saved destinations retrieved',
    data: { destinations },
  });
});

export const saveDestination = asyncHandler(async (req, res) => {
  const { destination, country, image, notes } = req.body;

  const existing = await SavedDestination.findOne({
    userId: req.user._id,
    destination: { $regex: new RegExp(`^${destination.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
  });

  if (existing) {
    return sendSuccess(res, {
      message: 'Destination is already saved',
      data: { savedDestination: existing },
    });
  }

  const savedDestination = await SavedDestination.create({
    userId: req.user._id,
    destination,
    country,
    image,
    notes,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Destination saved',
    data: { savedDestination },
  });
});

export const removeSavedDestination = asyncHandler(async (req, res) => {
  const deleted = await SavedDestination.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!deleted) {
    throw new ApiError(404, 'Saved destination not found');
  }

  return sendSuccess(res, {
    message: 'Destination removed from saved list',
    data: { id: req.params.id },
  });
});

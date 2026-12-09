import {
  generateRegionalFoodGuide,
  generateTripItinerary,
} from '../services/geminiService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createItinerary = asyncHandler(async (req, res) => {
  const itinerary = await generateTripItinerary(req.body);
  return sendSuccess(res, {
    message: 'AI itinerary generated successfully',
    data: { itinerary },
  });
});

export const getFoodGuide = asyncHandler(async (req, res) => {
  const destination = (req.query.destination || '').trim();
  if (!destination) {
    throw new ApiError(400, 'Query parameter "destination" is required.');
  }
  const foodGuide = await generateRegionalFoodGuide(destination);
  return sendSuccess(res, {
    message: 'AI regional food guide generated',
    data: { foodGuide },
  });
});

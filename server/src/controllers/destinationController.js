import {
  CURATED_DESTINATIONS,
  getDestinationOverview,
  searchDestinations,
} from '../services/destinationService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const search = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) {
    throw new ApiError(400, 'Query parameter "q" is required.');
  }
  const results = await searchDestinations(q);
  return sendSuccess(res, {
    message: 'Destination search results',
    data: { results },
  });
});

export const getPopular = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    message: 'Popular destinations retrieved',
    data: { destinations: CURATED_DESTINATIONS },
  });
});

export const getOverview = asyncHandler(async (req, res) => {
  const destination = (req.query.destination || req.params.name || '').trim();
  if (!destination) {
    throw new ApiError(400, 'Destination name is required.');
  }
  const overview = await getDestinationOverview(destination);
  return sendSuccess(res, {
    message: 'Destination overview retrieved',
    data: { overview },
  });
});

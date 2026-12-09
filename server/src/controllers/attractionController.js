import { getDestinationOverview } from '../services/destinationService.js';
import { discoverAttractions } from '../services/places/placesService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAttractions = asyncHandler(async (req, res) => {
  const destination = (req.query.destination || '').trim();
  if (!destination) {
    throw new ApiError(400, 'Query parameter "destination" is required.');
  }

  let lat = req.query.lat ? Number(req.query.lat) : null;
  let lng = req.query.lng ? Number(req.query.lng) : null;

  if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) {
    const overview = await getDestinationOverview(destination);
    if (!overview.coordinates) {
      throw new ApiError(404, `Could not resolve coordinates for "${destination}".`);
    }
    lat = overview.coordinates.lat;
    lng = overview.coordinates.lng;
  }

  const result = await discoverAttractions({
    destination,
    lat,
    lng,
    category: req.query.category || 'all',
    limit: req.query.limit ? Math.min(Number(req.query.limit), 25) : 15,
  });

  return sendSuccess(res, {
    message: 'Attractions retrieved',
    data: result,
  });
});

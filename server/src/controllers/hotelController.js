import { getDestinationOverview } from '../services/destinationService.js';
import { searchHotels } from '../services/hotels/hotelService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getHotels = asyncHandler(async (req, res) => {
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

  const result = await searchHotels({
    destination,
    lat,
    lng,
    checkIn: req.query.checkIn || '',
    checkOut: req.query.checkOut || '',
    guests: req.query.guests ? Number(req.query.guests) : 2,
    category: req.query.category || 'all',
    minRating: req.query.minRating ? Number(req.query.minRating) : null,
    maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : null,
    facility: req.query.facility || '',
    limit: req.query.limit ? Math.min(Number(req.query.limit), 25) : 12,
  });

  return sendSuccess(res, {
    message: 'Hotel discovery results retrieved',
    data: result,
  });
});

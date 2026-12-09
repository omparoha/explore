import { getDestinationOverview } from '../services/destinationService.js';
import { getWeatherForCoordinates } from '../services/weatherService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getWeather = asyncHandler(async (req, res) => {
  const destination = (req.query.destination || '').trim();
  let lat = req.query.lat ? Number(req.query.lat) : null;
  let lng = req.query.lng ? Number(req.query.lng) : null;

  if ((lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) && destination) {
    const overview = await getDestinationOverview(destination);
    if (overview.coordinates) {
      lat = overview.coordinates.lat;
      lng = overview.coordinates.lng;
    }
  }

  if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) {
    throw new ApiError(400, 'Provide valid "destination" or "lat" and "lng" parameters.');
  }

  try {
    const weather = await getWeatherForCoordinates({
      lat,
      lng,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    });
    return sendSuccess(res, {
      message: 'Live weather forecast retrieved',
      data: { weather },
    });
  } catch (err) {
    return sendSuccess(res, {
      message: 'Live weather service temporarily unavailable',
      data: {
        weather: {
          available: false,
          error: err.message,
          current: null,
          daily: [],
          suggestions: ['Check local weather forecasts closer to your departure date.'],
          attribution: { provider: 'Open-Meteo', license: 'CC BY 4.0', url: 'https://open-meteo.com/' },
        },
      },
    });
  }
});

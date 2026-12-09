import axios from 'axios';
import { cache } from './cacheService.js';

const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

const WMO_DESCRIPTIONS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

function buildWeatherSuggestions(current, daily) {
  const suggestions = [];
  const temp = current?.temperature;
  const maxPrecip = Math.max(
    ...(daily || []).map((d) => Number(d.precipitationProbability || 0)),
    0
  );
  const maxTemp = Math.max(...(daily || []).map((d) => Number(d.tempMax ?? temp ?? 20)), -50);
  const minTemp = Math.min(...(daily || []).map((d) => Number(d.tempMin ?? temp ?? 20)), 60);

  if (minTemp <= 8) {
    suggestions.push('Pack layered thermal wear, a warm insulated jacket, and gloves for cool evenings.');
  } else if (maxTemp >= 32) {
    suggestions.push('High daytime temperatures expected — carry breathable cotton clothing, sunscreen, and stay hydrated.');
  } else {
    suggestions.push('Pleasant temperatures expected — pack light layers for morning and evening temperature shifts.');
  }

  if (maxPrecip >= 45) {
    suggestions.push('Rain is likely during the forecast window — pack a waterproof shell or compact umbrella and plan indoor backup stops.');
  }

  if (current?.windSpeed >= 25) {
    suggestions.push('Breezy conditions detected — check outdoor/adventure activity advisories before heading out.');
  }

  return suggestions;
}

export async function getWeatherForCoordinates({ lat, lng, startDate, endDate }) {
  const cacheKey = `weather:${Number(lat).toFixed(2)}:${Number(lng).toFixed(2)}:${startDate || ''}:${endDate || ''}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const params = {
    latitude: lat,
    longitude: lng,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: 7,
  };

  // Use trip dates if within Open-Meteo's 16-day forecast horizon
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const now = new Date();
    const diffDays = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start >= new Date(now.toDateString()) && diffDays <= 15) {
      delete params.forecast_days;
      params.start_date = start.toISOString().slice(0, 10);
      params.end_date = end.toISOString().slice(0, 10);
    }
  }

  const { data } = await axios.get(WEATHER_API, { params, timeout: 8000 });

  const current = data.current
    ? {
        temperature: data.current.temperature_2m,
        feelsLike: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        windSpeed: data.current.wind_speed_10m,
        weatherCode: data.current.weather_code,
        condition: WMO_DESCRIPTIONS[data.current.weather_code] || 'Variable conditions',
        unit: '°C',
      }
    : null;

  const daily = (data.daily?.time || []).map((date, idx) => ({
    date,
    weatherCode: data.daily.weather_code?.[idx],
    condition: WMO_DESCRIPTIONS[data.daily.weather_code?.[idx]] || 'Variable',
    tempMax: data.daily.temperature_2m_max?.[idx],
    tempMin: data.daily.temperature_2m_min?.[idx],
    precipitationProbability: data.daily.precipitation_probability_max?.[idx] ?? 0,
  }));

  const result = {
    available: true,
    timezone: data.timezone,
    current,
    daily,
    suggestions: buildWeatherSuggestions(current, daily),
    attribution: {
      provider: 'Open-Meteo',
      license: 'CC BY 4.0',
      url: 'https://open-meteo.com/',
    },
  };

  cache.set(cacheKey, result, 900);
  return result;
}

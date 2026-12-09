import axios from 'axios';
import { cache } from './cacheService.js';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const WIKI_SUMMARY_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const USER_AGENT = 'ExploreTravelPlatform/1.0 (https://github.com/explore-travel)';

export const CURATED_DESTINATIONS = [
  {
    name: 'Manali',
    country: 'India',
    region: 'Himachal Pradesh',
    tag: 'Mountains & Adventure',
    bestTime: 'March – June, Oct – Feb',
    coordinates: { lat: 32.2432, lng: 77.1892 },
    summary: 'Snow-capped Himalayan peaks, Solang Valley adventures, pine forests, and cozy mountain cafes.',
    image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80',
  },
  {
    name: 'Goa',
    country: 'India',
    region: 'Konkan Coast',
    tag: 'Beaches & Nightlife',
    bestTime: 'November – February',
    coordinates: { lat: 15.2993, lng: 74.124 },
    summary: 'Golden beaches, Portuguese heritage churches, spice plantations, and vibrant coastal seafood.',
    image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80',
  },
  {
    name: 'Jaipur',
    country: 'India',
    region: 'Rajasthan',
    tag: 'Heritage & Culture',
    bestTime: 'October – March',
    coordinates: { lat: 26.9124, lng: 75.7873 },
    summary: 'The Pink City of royal forts, intricate palaces, vibrant bazaars, and authentic Rajasthani thalis.',
    image: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80',
  },
  {
    name: 'Paris',
    country: 'France',
    region: 'Île-de-France',
    tag: 'Art & Gastronomy',
    bestTime: 'April – June, Sept – Oct',
    coordinates: { lat: 48.8566, lng: 2.3522 },
    summary: 'Iconic boulevards, world-class museums, riverside strolls along the Seine, and artisan patisseries.',
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80',
  },
  {
    name: 'Dubai',
    country: 'UAE',
    region: 'Arabian Gulf',
    tag: 'Futuristic & Desert',
    bestTime: 'November – March',
    coordinates: { lat: 25.2048, lng: 55.2708 },
    summary: 'Record-breaking skyline, desert dune safaris, historic souks, and world-renowned culinary diversity.',
    image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80',
  },
  {
    name: 'Kyoto',
    country: 'Japan',
    region: 'Kansai',
    tag: 'Temples & Tradition',
    bestTime: 'March – May, Oct – Nov',
    coordinates: { lat: 35.0116, lng: 135.7681 },
    summary: 'Ancient shrines, bamboo groves, kaiseki dining, and tranquil Zen gardens steeped in history.',
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
  },
];

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export async function searchDestinations(query) {
  const clean = (query || '').trim();
  if (!clean) return [];

  const cacheKey = `dest:search:${clean.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  try {
    const { data } = await axios.get(NOMINATIM_URL, {
      params: {
        q: clean,
        format: 'jsonv2',
        addressdetails: 1,
        limit: 6,
      },
      headers: { 'User-Agent': USER_AGENT },
      timeout: 7000,
    });

    const results = (data || []).map((item) => ({
      name: item.name || item.display_name.split(',')[0],
      displayName: item.display_name,
      country: item.address?.country || '',
      state: item.address?.state || '',
      coordinates: {
        lat: Number(item.lat),
        lng: Number(item.lon),
      },
      type: item.type || 'destination',
    }));

    cache.set(cacheKey, results, 1800);
    return results;
  } catch {
    return CURATED_DESTINATIONS.filter((d) =>
      d.name.toLowerCase().includes(clean.toLowerCase())
    ).map((d) => ({
      name: d.name,
      displayName: `${d.name}, ${d.region}, ${d.country}`,
      country: d.country,
      state: d.region,
      coordinates: d.coordinates,
      type: 'curated',
    }));
  }
}

export async function getDestinationOverview(destinationName) {
  const clean = (destinationName || '').trim();
  const cacheKey = `dest:overview:${clean.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const curated = CURATED_DESTINATIONS.find(
    (d) => d.name.toLowerCase() === clean.toLowerCase()
  );

  let geo = curated
    ? {
        name: curated.name,
        displayName: `${curated.name}, ${curated.region}, ${curated.country}`,
        country: curated.country,
        coordinates: curated.coordinates,
      }
    : null;

  if (!geo) {
    const matches = await searchDestinations(clean);
    if (matches.length > 0) {
      geo = matches[0];
    }
  }

  let wikiSummary = '';
  let wikiImages = [];
  try {
    const wikiTitle = encodeURIComponent((geo?.name || clean).replace(/\s+/g, '_'));
    const { data } = await axios.get(`${WIKI_SUMMARY_URL}/${wikiTitle}`, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 6000,
    });
    if (data?.extract) {
      wikiSummary = data.extract;
    }
    if (data?.originalimage?.source) {
      wikiImages.push({
        url: data.originalimage.source,
        caption: `${data.title || clean} (via Wikimedia / Wikipedia)`,
      });
    } else if (data?.thumbnail?.source) {
      wikiImages.push({
        url: data.thumbnail.source,
        caption: `${data.title || clean} (via Wikimedia / Wikipedia)`,
      });
    }
    if (!geo && data?.coordinates) {
      geo = {
        name: data.title || clean,
        displayName: data.title || clean,
        country: '',
        coordinates: {
          lat: data.coordinates.lat,
          lng: data.coordinates.lon,
        },
      };
    }
  } catch {
    // Wikipedia summary optional fallback
  }

  const images = [...wikiImages];
  if (curated?.image && !images.some((i) => i.url === curated.image)) {
    images.push({ url: curated.image, caption: `${curated.name} scenic view` });
  }

  const overview = {
    name: geo?.name || clean,
    displayName: geo?.displayName || clean,
    country: geo?.country || curated?.country || '',
    coordinates: geo?.coordinates || null,
    summary:
      wikiSummary ||
      curated?.summary ||
      `${clean} is a popular travel destination. Explore attractions, local cuisine, weather forecasts, and neighborhood stays below.`,
    bestTimeToVisit:
      curated?.bestTime ||
      'Check the live weather forecast below and seasonal travel notes in the AI Planner for optimal dates.',
    tag: curated?.tag || 'Destination Guide',
    images,
    sourceAttribution: [
      'Geographic coordinates via OpenStreetMap Nominatim',
      ...(wikiSummary ? ['Destination overview via Wikipedia REST API'] : []),
    ],
  };

  cache.set(cacheKey, overview, 1800);
  return overview;
}

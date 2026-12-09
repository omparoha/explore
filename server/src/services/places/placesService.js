import axios from 'axios';
import { env } from '../../config/env.js';
import { cache } from '../cacheService.js';
import { haversineDistanceKm } from '../destinationService.js';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const GEOAPIFY_PLACES_URL = 'https://api.geoapify.com/v2/places';
const GOOGLE_PLACES_TEXT_URL = 'https://places.googleapis.com/v1/places:searchText';

const ATTRACTION_CATEGORIES = {
  all: {
    osmTags: [
      '["tourism"~"attraction|museum|viewpoint|gallery|theme_park|zoo"]',
      '["historic"~"monument|castle|fort|palace|ruins|memorial"]',
      '["leisure"~"park|nature_reserve|garden"]',
      '["shop"~"mall|market"]',
    ],
    geoapify: 'tourism.sights,tourism.attraction,entertainment.museum,natural,commercial.shopping_mall',
    googleQuery: 'top tourist attractions landmarks museums parks',
  },
  historical: {
    osmTags: ['["historic"~"monument|castle|fort|palace|ruins|memorial|archaeological_site"]'],
    geoapify: 'tourism.sights,heritage',
    googleQuery: 'historical places forts monuments heritage sites',
  },
  nature: {
    osmTags: ['["tourism"="viewpoint"]', '["leisure"~"park|nature_reserve|garden"]', '["natural"~"waterfall|peak|beach"]'],
    geoapify: 'natural,leisure.park',
    googleQuery: 'nature spots scenic viewpoints parks waterfalls',
  },
  museums: {
    osmTags: ['["tourism"~"museum|gallery"]'],
    geoapify: 'entertainment.museum,entertainment.culture',
    googleQuery: 'museums art galleries cultural centers',
  },
  adventure: {
    osmTags: ['["tourism"="theme_park"]', '["sport"~"climbing|paragliding|rafting|skiing"]', '["leisure"="water_park"]'],
    geoapify: 'sport,activity',
    googleQuery: 'adventure activities trekking outdoor sports',
  },
  shopping: {
    osmTags: ['["shop"~"mall|department_store"]', '["amenity"="marketplace"]'],
    geoapify: 'commercial.shopping_mall,commercial.marketplace',
    googleQuery: 'famous markets bazaars shopping areas',
  },
  hidden_gems: {
    osmTags: ['["tourism"="viewpoint"]', '["amenity"="arts_centre"]', '["historic"="ruins"]'],
    geoapify: 'tourism.sights,natural',
    googleQuery: 'hidden gems offbeat local attractions',
  },
};

function mapOsmElementToAttraction(el, originLat, originLng) {
  const tags = el.tags || {};
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!tags.name || lat === undefined || lng === undefined) return null;

  let category = 'Attraction';
  if (tags.historic) category = 'Historical';
  else if (tags.tourism === 'museum' || tags.tourism === 'gallery') category = 'Museum';
  else if (tags.leisure || tags.natural || tags.tourism === 'viewpoint') category = 'Nature';
  else if (tags.shop || tags.amenity === 'marketplace') category = 'Shopping';
  else if (tags.sport || tags.tourism === 'theme_park') category = 'Adventure';

  const addressParts = [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean);

  return {
    id: `osm-${el.type}-${el.id}`,
    name: tags.name,
    category,
    description:
      tags.description ||
      tags.tourism ||
      tags.historic ||
      tags.leisure ||
      `${category} point of interest`,
    address: addressParts.join(', ') || 'Mapped location on OpenStreetMap',
    coordinates: { lat, lng },
    rating: null,
    reviewCount: null,
    openingHours: tags.opening_hours || null,
    website: tags.website || tags['contact:website'] || null,
    image: null,
    distanceKm: haversineDistanceKm(originLat, originLng, lat, lng),
    source: 'OpenStreetMap',
  };
}

function mapOsmElementToRestaurant(el, originLat, originLng) {
  const tags = el.tags || {};
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!tags.name || lat === undefined || lng === undefined) return null;

  const cuisine = tags.cuisine ? tags.cuisine.replace(/;/g, ', ') : 'Local & Regional';
  const dietVeg = tags['diet:vegetarian'];
  const amenity = tags.amenity || 'restaurant';

  let typeLabel = 'Restaurant';
  if (amenity === 'cafe') typeLabel = 'Cafe';
  else if (amenity === 'fast_food' || tags.street_vendor === 'yes') typeLabel = 'Street Food / Quick Bites';

  const addressParts = [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean);

  return {
    id: `osm-food-${el.type}-${el.id}`,
    name: tags.name,
    type: typeLabel,
    cuisine,
    vegetarianFriendly: dietVeg === 'yes' || dietVeg === 'only' ? true : dietVeg === 'no' ? false : null,
    address: addressParts.join(', ') || 'Mapped restaurant on OpenStreetMap',
    coordinates: { lat, lng },
    rating: null,
    reviewCount: null,
    priceLevel: null,
    openingHours: tags.opening_hours || null,
    website: tags.website || tags['contact:website'] || null,
    image: null,
    distanceKm: haversineDistanceKm(originLat, originLng, lat, lng),
    source: 'OpenStreetMap',
  };
}

async function queryOverpass(query) {
  const { data } = await axios.post(OVERPASS_URL, `data=${encodeURIComponent(query)}`, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 12000,
  });
  return data?.elements || [];
}

async function fetchGooglePlaces({ textQuery, lat, lng, maxResults = 12 }) {
  const { data } = await axios.post(
    GOOGLE_PLACES_TEXT_URL,
    {
      textQuery,
      maxResultCount: maxResults,
      locationBias: {
        circle: {
          center: { latitude: lat, longitude: lng },
          radius: 15000.0,
        },
      },
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': env.googlePlacesApiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.primaryTypeDisplayName,places.regularOpeningHours.weekdayDescriptions,places.websiteUri,places.priceLevel',
      },
      timeout: 9000,
    }
  );
  return data?.places || [];
}

async function fetchGeoapifyPlaces({ categories, lat, lng, limit = 15, radiusMeters = 10000 }) {
  const { data } = await axios.get(GEOAPIFY_PLACES_URL, {
    params: {
      categories,
      filter: `circle:${lng},${lat},${radiusMeters}`,
      bias: `proximity:${lng},${lat}`,
      limit,
      apiKey: env.geoapifyApiKey,
    },
    timeout: 9000,
  });
  return data?.features || [];
}

export async function discoverAttractions({ destination, lat, lng, category = 'all', limit = 15 }) {
  const catConfig = ATTRACTION_CATEGORIES[category] || ATTRACTION_CATEGORIES.all;
  const cacheKey = `attractions:${destination.toLowerCase()}:${category}:${limit}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const useGoogle =
    (env.placesProvider === 'google_places' || env.placesProvider === 'auto') &&
    Boolean(env.googlePlacesApiKey);
  const useGeoapify =
    !useGoogle &&
    (env.placesProvider === 'geoapify' || env.placesProvider === 'auto') &&
    Boolean(env.geoapifyApiKey);

  try {
    if (useGoogle) {
      const places = await fetchGooglePlaces({
        textQuery: `${catConfig.googleQuery} in ${destination}`,
        lat,
        lng,
        maxResults: Math.min(limit, 20),
      });
      const items = places.map((p) => {
        const pLat = p.location?.latitude;
        const pLng = p.location?.longitude;
        return {
          id: p.id,
          name: p.displayName?.text || 'Unnamed Attraction',
          category: p.primaryTypeDisplayName?.text || category,
          description: p.primaryTypeDisplayName?.text || 'Tourist attraction',
          address: p.formattedAddress || '',
          coordinates: pLat !== undefined ? { lat: pLat, lng: pLng } : null,
          rating: p.rating ?? null,
          reviewCount: p.userRatingCount ?? null,
          openingHours: p.regularOpeningHours?.weekdayDescriptions?.[0] || null,
          website: p.websiteUri || null,
          image: null,
          distanceKm: haversineDistanceKm(lat, lng, pLat, pLng),
          source: 'Google Places',
        };
      });
      const payload = {
        provider: 'google_places',
        attribution: 'Place data powered by Google',
        items,
      };
      // Google Places TOS restricts long-term caching; short transient session cache (3 min)
      cache.set(cacheKey, payload, 180);
      return payload;
    }

    if (useGeoapify) {
      const features = await fetchGeoapifyPlaces({
        categories: catConfig.geoapify,
        lat,
        lng,
        limit,
      });
      const items = features
        .filter((f) => f.properties?.name)
        .map((f) => {
          const p = f.properties;
          return {
            id: p.place_id || `geo-${p.lat}-${p.lon}`,
            name: p.name,
            category: p.categories?.[0]?.split('.').pop() || category,
            description: p.categories?.slice(0, 2).join(' · ') || 'Point of interest',
            address: p.formatted || p.address_line2 || '',
            coordinates: { lat: p.lat, lng: p.lon },
            rating: null,
            reviewCount: null,
            openingHours: p.opening_hours || null,
            website: p.website || null,
            image: null,
            distanceKm: haversineDistanceKm(lat, lng, p.lat, p.lon),
            source: 'Geoapify / OpenStreetMap',
          };
        });
      const payload = {
        provider: 'geoapify',
        attribution: 'Powered by Geoapify & OpenStreetMap contributors',
        items,
      };
      cache.set(cacheKey, payload, 900);
      return payload;
    }

    // Default live open-data discovery via OpenStreetMap Overpass API
    const unionClauses = catConfig.osmTags
      .map((tag) => `nwr${tag}(around:9000,${lat},${lng});`)
      .join('\n');
    const overpassQuery = `[out:json][timeout:10];(\n${unionClauses}\n);out center ${limit * 2};`;
    const elements = await queryOverpass(overpassQuery);

    const seen = new Set();
    const items = [];
    for (const el of elements) {
      const mapped = mapOsmElementToAttraction(el, lat, lng);
      if (mapped && !seen.has(mapped.name.toLowerCase())) {
        seen.add(mapped.name.toLowerCase());
        items.push(mapped);
        if (items.length >= limit) break;
      }
    }

    const payload = {
      provider: 'openstreetmap',
      attribution: 'Map & POI discovery data © OpenStreetMap contributors',
      items,
    };
    cache.set(cacheKey, payload, 900);
    return payload;
  } catch (err) {
    return {
      provider: 'unavailable',
      attribution: 'Live attraction discovery temporarily unavailable',
      error: err.message,
      items: [],
    };
  }
}

export async function discoverRestaurants({ destination, lat, lng, filter = 'all', limit = 15 }) {
  const cacheKey = `restaurants:${destination.toLowerCase()}:${filter}:${limit}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const useGoogle =
    (env.placesProvider === 'google_places' || env.placesProvider === 'auto') &&
    Boolean(env.googlePlacesApiKey);
  const useGeoapify =
    !useGoogle &&
    (env.placesProvider === 'geoapify' || env.placesProvider === 'auto') &&
    Boolean(env.geoapifyApiKey);

  try {
    if (useGoogle) {
      const queryText =
        filter === 'street_food'
          ? `best street food stalls local snacks in ${destination}`
          : filter === 'vegetarian'
          ? `best vegetarian restaurants in ${destination}`
          : `best local restaurants regional food in ${destination}`;

      const places = await fetchGooglePlaces({
        textQuery: queryText,
        lat,
        lng,
        maxResults: Math.min(limit, 20),
      });

      const items = places.map((p) => {
        const pLat = p.location?.latitude;
        const pLng = p.location?.longitude;
        return {
          id: p.id,
          name: p.displayName?.text || 'Unnamed Restaurant',
          type: p.primaryTypeDisplayName?.text || 'Restaurant',
          cuisine: p.primaryTypeDisplayName?.text || 'Local dining',
          vegetarianFriendly: filter === 'vegetarian' ? true : null,
          address: p.formattedAddress || '',
          coordinates: pLat !== undefined ? { lat: pLat, lng: pLng } : null,
          rating: p.rating ?? null,
          reviewCount: p.userRatingCount ?? null,
          priceLevel: p.priceLevel || null,
          openingHours: p.regularOpeningHours?.weekdayDescriptions?.[0] || null,
          website: p.websiteUri || null,
          image: null,
          distanceKm: haversineDistanceKm(lat, lng, pLat, pLng),
          source: 'Google Places',
        };
      });

      const payload = {
        provider: 'google_places',
        attribution: 'Restaurant discovery powered by Google',
        items,
      };
      cache.set(cacheKey, payload, 180);
      return payload;
    }

    if (useGeoapify) {
      const features = await fetchGeoapifyPlaces({
        categories: 'catering.restaurant,catering.cafe,catering.fast_food',
        lat,
        lng,
        limit,
      });
      const items = features
        .filter((f) => f.properties?.name)
        .map((f) => {
          const p = f.properties;
          return {
            id: p.place_id || `geo-food-${p.lat}-${p.lon}`,
            name: p.name,
            type: p.categories?.[0]?.includes('cafe') ? 'Cafe' : 'Restaurant',
            cuisine: p.catering?.cuisine || 'Local & Regional',
            vegetarianFriendly: p.catering?.diet?.vegetarian ? true : null,
            address: p.formatted || p.address_line2 || '',
            coordinates: { lat: p.lat, lng: p.lon },
            rating: null,
            reviewCount: null,
            priceLevel: null,
            openingHours: p.opening_hours || null,
            website: p.website || null,
            image: null,
            distanceKm: haversineDistanceKm(lat, lng, p.lat, p.lon),
            source: 'Geoapify / OpenStreetMap',
          };
        });
      const payload = {
        provider: 'geoapify',
        attribution: 'Powered by Geoapify & OpenStreetMap contributors',
        items,
      };
      cache.set(cacheKey, payload, 900);
      return payload;
    }

    const vegClause = filter === 'vegetarian' ? '["diet:vegetarian"~"yes|only"]' : '';
    const amenityPattern = filter === 'street_food' ? 'fast_food|cafe|food_court' : 'restaurant|cafe|fast_food';
    const overpassQuery = `[out:json][timeout:10];(nwr["amenity"~"${amenityPattern}"]${vegClause}(around:7000,${lat},${lng}););out center ${limit * 2};`;
    const elements = await queryOverpass(overpassQuery);

    const seen = new Set();
    const items = [];
    for (const el of elements) {
      const mapped = mapOsmElementToRestaurant(el, lat, lng);
      if (mapped && !seen.has(mapped.name.toLowerCase())) {
        seen.add(mapped.name.toLowerCase());
        items.push(mapped);
        if (items.length >= limit) break;
      }
    }

    const payload = {
      provider: 'openstreetmap',
      attribution: 'Restaurant discovery © OpenStreetMap contributors',
      items,
    };
    cache.set(cacheKey, payload, 900);
    return payload;
  } catch (err) {
    return {
      provider: 'unavailable',
      attribution: 'Live restaurant discovery temporarily unavailable',
      error: err.message,
      items: [],
    };
  }
}

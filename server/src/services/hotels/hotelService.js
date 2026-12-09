import axios from 'axios';
import { env } from '../../config/env.js';
import { cache } from '../cacheService.js';
import { haversineDistanceKm } from '../destinationService.js';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const GOOGLE_PLACES_TEXT_URL = 'https://places.googleapis.com/v1/places:searchText';
const GEOAPIFY_PLACES_URL = 'https://api.geoapify.com/v2/places';
const LITEAPI_HOTELS_URL = 'https://api.liteapi.travel/v3.0/data/hotels';
const LITEAPI_RATES_URL = 'https://api.liteapi.travel/v3.0/hotels/rates';

const DEMO_SAMPLE_HOTELS = {
  manali: [
    { name: 'Sample Cedar Valley Lodge (Demo)', category: 'Boutique Resort', facilities: ['WiFi', 'Mountain View', 'Heating', 'Restaurant'], address: 'Old Manali Road, Manali (Demo Sample)', offset: [0.008, -0.006] },
    { name: 'Sample Himalayan Basecamp Hostel (Demo)', category: 'Hostel', facilities: ['WiFi', 'Common Lounge', 'Cafe'], address: 'Vashisht Trail, Manali (Demo Sample)', offset: [0.012, 0.007] },
    { name: 'Sample Beas Riverside Retreat (Demo)', category: 'Hotel', facilities: ['WiFi', 'Parking', 'Breakfast', 'Spa'], address: 'Naggar Highway, Manali (Demo Sample)', offset: [-0.011, 0.005] },
  ],
  default: [
    { name: 'Sample Central Heritage Stay (Demo)', category: 'Hotel', facilities: ['WiFi', 'Breakfast', '24h Reception'], address: 'City Center District (Demo Sample)', offset: [0.006, 0.004] },
    { name: 'Sample Urban Comfort Suites (Demo)', category: 'Boutique Hotel', facilities: ['WiFi', 'Airport Shuttle', 'Gym'], address: 'Midtown Promenade (Demo Sample)', offset: [-0.007, 0.008] },
    { name: 'Sample Nomad Backpackers Inn (Demo)', category: 'Hostel', facilities: ['WiFi', 'Shared Kitchen', 'Lockers'], address: 'Old Quarter (Demo Sample)', offset: [0.009, -0.005] },
  ],
};

function matchesFilters(hotel, filters) {
  if (filters.category && filters.category !== 'all') {
    const cat = (hotel.category || '').toLowerCase();
    if (!cat.includes(filters.category.toLowerCase())) return false;
  }
  if (filters.minRating && hotel.rating !== null) {
    if (hotel.rating < Number(filters.minRating)) return false;
  }
  if (filters.maxPrice && hotel.pricePerNight !== null) {
    if (hotel.pricePerNight > Number(filters.maxPrice)) return false;
  }
  if (filters.facility) {
    const facs = (hotel.facilities || []).map((f) => f.toLowerCase());
    if (!facs.some((f) => f.includes(filters.facility.toLowerCase()))) return false;
  }
  return true;
}

class LiteAPIHotelProvider {
  constructor() {
    this.name = 'liteapi';
  }

  async search({ destination, countryCode, lat, lng, checkIn, checkOut, guests = 2, limit = 12 }) {
    const headers = { 'X-API-Key': env.liteApiKey, 'Content-Type': 'application/json' };
    const { data: listResp } = await axios.get(LITEAPI_HOTELS_URL, {
      params: {
        cityName: destination,
        ...(countryCode ? { countryCode } : {}),
        limit,
      },
      headers,
      timeout: 10000,
    });

    const rawHotels = listResp?.data || [];
    let rateByHotelId = new Map();

    // Fetch live/sandbox rates only when valid checkIn & checkOut dates are provided
    if (rawHotels.length > 0 && checkIn && checkOut) {
      try {
        const hotelIds = rawHotels.slice(0, 10).map((h) => h.id);
        const { data: rateResp } = await axios.post(
          LITEAPI_RATES_URL,
          {
            hotelIds,
            checkin: checkIn,
            checkout: checkOut,
            currency: 'USD',
            guestNationality: 'IN',
            occupancies: [{ adults: Number(guests) || 2 }],
          },
          { headers, timeout: 10000 }
        );
        for (const item of rateResp?.data || []) {
          const minRate = item.roomTypes?.[0]?.offerRetailRate?.amount ?? null;
          const currency = item.roomTypes?.[0]?.offerRetailRate?.currency || 'USD';
          if (minRate !== null) {
            rateByHotelId.set(item.hotelId, { amount: minRate, currency });
          }
        }
      } catch {
        // Rates optional if sandbox dates unsupported
      }
    }

    const items = rawHotels.map((h) => {
      const rate = rateByHotelId.get(h.id);
      const hLat = h.latitude ?? null;
      const hLng = h.longitude ?? null;
      return {
        id: h.id,
        name: h.name,
        category: h.stars ? `${h.stars}-Star Hotel` : 'Hotel',
        address: [h.address, h.city, h.country].filter(Boolean).join(', '),
        coordinates: hLat && hLng ? { lat: hLat, lng: hLng } : null,
        image: h.main_photo || h.thumbnail || null,
        rating: h.rating ?? h.stars ?? null,
        reviewCount: h.reviewCount ?? null,
        pricePerNight: rate?.amount ?? null,
        currency: rate?.currency ?? null,
        facilities: (h.hotelFacilities || []).slice(0, 8),
        distanceKm: haversineDistanceKm(lat, lng, hLat, hLng),
        bookingUrl: null,
        inventoryMode: rate ? 'live_rates' : 'discovery_only',
        source: 'LiteAPI',
      };
    });

    return {
      provider: 'liteapi',
      inventoryMode: rateByHotelId.size > 0 ? 'live_rates' : 'discovery_only',
      isDemo: false,
      notice:
        rateByHotelId.size > 0
          ? 'Live/Sandbox rates supplied by LiteAPI. Confirm final taxes and cancellation terms before booking.'
          : 'Hotel listings via LiteAPI. Enter check-in/check-out dates to query available room rates.',
      attribution: 'Hotel content & rates powered by LiteAPI (Nuitée Connect)',
      items,
    };
  }
}

class GooglePlacesHotelProvider {
  constructor() {
    this.name = 'google_places';
  }

  async search({ destination, lat, lng, limit = 12 }) {
    const { data } = await axios.post(
      GOOGLE_PLACES_TEXT_URL,
      {
        textQuery: `hotels resorts hostels in ${destination}`,
        maxResultCount: Math.min(limit, 20),
        locationBias: {
          circle: { center: { latitude: lat, longitude: lng }, radius: 15000.0 },
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.googlePlacesApiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.primaryTypeDisplayName,places.websiteUri',
        },
        timeout: 9000,
      }
    );

    const items = (data?.places || []).map((p) => {
      const pLat = p.location?.latitude;
      const pLng = p.location?.longitude;
      return {
        id: p.id,
        name: p.displayName?.text || 'Hotel',
        category: p.primaryTypeDisplayName?.text || 'Hotel',
        address: p.formattedAddress || '',
        coordinates: pLat !== undefined ? { lat: pLat, lng: pLng } : null,
        image: null,
        rating: p.rating ?? null,
        reviewCount: p.userRatingCount ?? null,
        pricePerNight: null,
        currency: null,
        facilities: [],
        distanceKm: haversineDistanceKm(lat, lng, pLat, pLng),
        bookingUrl: p.websiteUri || null,
        inventoryMode: 'discovery_only',
        source: 'Google Places',
      };
    });

    return {
      provider: 'google_places',
      inventoryMode: 'discovery_only',
      isDemo: false,
      notice:
        'Hotel discovery via Google Places — live room prices and confirmed booking availability are not supplied by this provider.',
      attribution: 'Hotel discovery data powered by Google',
      items,
    };
  }
}

class GeoapifyHotelProvider {
  constructor() {
    this.name = 'geoapify';
  }

  async search({ lat, lng, limit = 12 }) {
    const { data } = await axios.get(GEOAPIFY_PLACES_URL, {
      params: {
        categories: 'accommodation.hotel,accommodation.hostel,accommodation.guest_house,accommodation.resort',
        filter: `circle:${lng},${lat},12000`,
        bias: `proximity:${lng},${lat}`,
        limit,
        apiKey: env.geoapifyApiKey,
      },
      timeout: 9000,
    });

    const items = (data?.features || [])
      .filter((f) => f.properties?.name)
      .map((f) => {
        const p = f.properties;
        const facilities = [];
        if (p.facilities?.internet_access) facilities.push('WiFi');
        if (p.facilities?.wheelchair) facilities.push('Wheelchair Accessible');
        if (p.facilities?.air_conditioning) facilities.push('Air Conditioning');

        return {
          id: p.place_id || `geo-hotel-${p.lat}-${p.lon}`,
          name: p.name,
          category: p.categories?.[0]?.split('.').pop()?.replace(/_/g, ' ') || 'Hotel',
          address: p.formatted || p.address_line2 || '',
          coordinates: { lat: p.lat, lng: p.lon },
          image: null,
          rating: null,
          reviewCount: null,
          pricePerNight: null,
          currency: null,
          facilities,
          distanceKm: haversineDistanceKm(lat, lng, p.lat, p.lon),
          bookingUrl: p.website || null,
          inventoryMode: 'discovery_only',
          source: 'Geoapify / OpenStreetMap',
        };
      });

    return {
      provider: 'geoapify',
      inventoryMode: 'discovery_only',
      isDemo: false,
      notice:
        'Hotel discovery via Geoapify / OpenStreetMap — live room rates and booking inventory require a booking partner.',
      attribution: 'Powered by Geoapify & OpenStreetMap contributors',
      items,
    };
  }
}

class OsmHotelProvider {
  constructor() {
    this.name = 'osm';
  }

  async search({ lat, lng, limit = 12 }) {
    const query = `[out:json][timeout:10];(nwr["tourism"~"hotel|guest_house|hostel|resort|motel"](around:9000,${lat},${lng}););out center ${limit * 2};`;
    const { data } = await axios.post(OVERPASS_URL, `data=${encodeURIComponent(query)}`, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 12000,
    });

    const seen = new Set();
    const items = [];
    for (const el of data?.elements || []) {
      const tags = el.tags || {};
      const hLat = el.lat ?? el.center?.lat;
      const hLng = el.lon ?? el.center?.lon;
      if (!tags.name || hLat === undefined || hLng === undefined) continue;
      if (seen.has(tags.name.toLowerCase())) continue;
      seen.add(tags.name.toLowerCase());

      const facilities = [];
      if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') facilities.push('WiFi');
      if (tags.parking) facilities.push('Parking');
      if (tags.swimming_pool === 'yes') facilities.push('Pool');
      if (tags.air_conditioning === 'yes') facilities.push('AC');
      if (tags.restaurant === 'yes') facilities.push('Restaurant');

      const address = [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean).join(', ');
      items.push({
        id: `osm-hotel-${el.type}-${el.id}`,
        name: tags.name,
        category: (tags.tourism || 'hotel').replace(/_/g, ' '),
        address: address || 'Mapped property on OpenStreetMap',
        coordinates: { lat: hLat, lng: hLng },
        image: null,
        rating: tags.stars ? Number(tags.stars) : null,
        reviewCount: null,
        pricePerNight: null,
        currency: null,
        facilities,
        distanceKm: haversineDistanceKm(lat, lng, hLat, hLng),
        bookingUrl: tags.website || tags['contact:website'] || null,
        inventoryMode: 'discovery_only',
        source: 'OpenStreetMap',
      });
      if (items.length >= limit) break;
    }

    return {
      provider: 'openstreetmap',
      inventoryMode: 'discovery_only',
      isDemo: false,
      notice:
        'Hotel discovery via OpenStreetMap — real mapped properties without live room rates or booking availability.',
      attribution: 'Accommodation listings © OpenStreetMap contributors',
      items,
    };
  }
}

class DemoHotelProvider {
  constructor() {
    this.name = 'demo';
  }

  async search({ destination, lat, lng }) {
    const key = destination.toLowerCase().includes('manali') ? 'manali' : 'default';
    const samples = DEMO_SAMPLE_HOTELS[key];
    const items = samples.map((s, idx) => {
      const hLat = lat + s.offset[0];
      const hLng = lng + s.offset[1];
      return {
        id: `demo-hotel-${idx + 1}`,
        name: s.name,
        category: s.category,
        address: s.address,
        coordinates: { lat: hLat, lng: hLng },
        image: null,
        rating: null,
        reviewCount: null,
        pricePerNight: null,
        currency: null,
        facilities: s.facilities,
        distanceKm: haversineDistanceKm(lat, lng, hLat, hLng),
        bookingUrl: null,
        inventoryMode: 'demo_sample',
        source: 'Demo Mode (Sample Data)',
      };
    });

    return {
      provider: 'demo',
      inventoryMode: 'demo_sample',
      isDemo: true,
      notice:
        'Demonstration Mode: Showing clearly labelled sample accommodations because live hotel providers are unavailable.',
      attribution: 'Sample placeholder data — not live booking inventory',
      items,
    };
  }
}

function selectProviders() {
  const pref = env.hotelProvider;
  const available = [];

  if (pref === 'demo') return [new DemoHotelProvider()];
  if (pref === 'liteapi' && env.liteApiKey) available.push(new LiteAPIHotelProvider());
  else if (pref === 'google_places' && env.googlePlacesApiKey) available.push(new GooglePlacesHotelProvider());
  else if (pref === 'geoapify' && env.geoapifyApiKey) available.push(new GeoapifyHotelProvider());
  else if (pref === 'osm') available.push(new OsmHotelProvider());
  else {
    if (env.liteApiKey) available.push(new LiteAPIHotelProvider());
    if (env.googlePlacesApiKey) available.push(new GooglePlacesHotelProvider());
    if (env.geoapifyApiKey) available.push(new GeoapifyHotelProvider());
    available.push(new OsmHotelProvider());
  }

  return available;
}

export async function searchHotels(params) {
  const { destination, lat, lng, checkIn = '', checkOut = '', guests = 2, limit = 12, ...filters } = params;
  const cacheKey = `hotels:${destination.toLowerCase()}:${checkIn}:${checkOut}:${guests}:${limit}`;

  let rawResult = cache.get(cacheKey);
  if (!rawResult) {
    const providers = selectProviders();
    for (const provider of providers) {
      try {
        const res = await provider.search({ destination, lat, lng, checkIn, checkOut, guests, limit });
        if (res.items && res.items.length > 0) {
          rawResult = res;
          break;
        }
      } catch {
        // Try next configured provider
      }
    }

    // Never mix demo data with live results; only use DemoHotelProvider if zero live items found and fallback enabled
    if (!rawResult && env.enableDemoFallback) {
      rawResult = await new DemoHotelProvider().search({ destination, lat, lng });
    }

    if (!rawResult) {
      rawResult = {
        provider: 'none',
        inventoryMode: 'unavailable',
        isDemo: false,
        notice: 'No live hotel data available for this query.',
        attribution: '',
        items: [],
      };
    } else if (rawResult.provider !== 'google_places') {
      cache.set(cacheKey, rawResult, 900);
    }
  }

  const filteredItems = rawResult.items.filter((h) => matchesFilters(h, filters));
  return {
    ...rawResult,
    totalBeforeFilter: rawResult.items.length,
    items: filteredItems,
  };
}

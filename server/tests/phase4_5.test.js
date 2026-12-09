import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { dispatchRequest } from './testHelpers.js';
import { itineraryOutputSchema, foodGuideOutputSchema } from '../src/services/geminiService.js';
import { searchHotels } from '../src/services/hotels/hotelService.js';

test('Phase 4 & 5 routes, hotel provider isolation, and AI schema validation', async (t) => {
  const app = createApp();

  await t.test('GET /api/destinations/popular returns curated destinations', async () => {
    const res = await dispatchRequest(app, 'GET', '/api/destinations/popular');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(Array.isArray(res.body.data.destinations));
    assert.ok(res.body.data.destinations.length >= 5);
  });

  await t.test('GET /api/destinations/search requires q query param', async () => {
    const res = await dispatchRequest(app, 'GET', '/api/destinations/search');
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  await t.test('GET /api/hotels requires destination parameter', async () => {
    const res = await dispatchRequest(app, 'GET', '/api/hotels');
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  await t.test('Demo hotel provider is clearly labelled and never fabricates prices', async () => {
    const prevProvider = env.hotelProvider;
    env.hotelProvider = 'demo';
    try {
      const result = await searchHotels({
        destination: 'Manali',
        lat: 32.2432,
        lng: 77.1892,
      });
      assert.equal(result.isDemo, true);
      assert.equal(result.inventoryMode, 'demo_sample');
      assert.ok(result.items.length > 0);
      for (const hotel of result.items) {
        assert.equal(hotel.pricePerNight, null);
        assert.equal(hotel.inventoryMode, 'demo_sample');
      }
    } finally {
      env.hotelProvider = prevProvider;
    }
  });

  await t.test('POST /api/ai/itinerary validates payload and returns 503 when Gemini key missing', async () => {
    const badRes = await dispatchRequest(app, 'POST', '/api/ai/itinerary', {
      destination: 'M',
      duration: 0,
    });
    assert.equal(badRes.status, 400);

    const prevKey = env.geminiApiKey;
    env.geminiApiKey = '';
    try {
      const res = await dispatchRequest(app, 'POST', '/api/ai/itinerary', {
        destination: 'Manali',
        startingLocation: 'Delhi',
        duration: 3,
        travellers: 2,
        budget: 12000,
        currency: 'INR',
      });
      assert.equal(res.status, 503);
      assert.equal(res.body.success, false);
    } finally {
      env.geminiApiKey = prevKey;
    }
  });

  await t.test('POST /api/chat rejects empty message with 400', async () => {
    const res = await dispatchRequest(app, 'POST', '/api/chat', {
      message: '   ',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  await t.test('itineraryOutputSchema and foodGuideOutputSchema validate structured responses', () => {
    const validItinerary = {
      overview: 'A balanced 3-day Himalayan adventure across Manali.',
      days: [
        {
          day: 1,
          title: 'Arrival & Old Manali',
          morning: ['Check in and stroll Old Manali'],
          placesToVisit: ['Hadimba Devi Temple'],
          lunch: 'Himachali Siddu at a local cafe',
          afternoon: ['Mall Road walk'],
          evening: ['Riverside sunset'],
          dinner: 'Tibetan thukpa & momos',
        },
      ],
      estimatedExpenses: {
        accommodation: 4500,
        food: 2400,
        transportation: 2500,
        activities: 1800,
        miscellaneous: 800,
        total: 12000,
        currency: 'INR',
      },
      travelTips: ['Carry warm layers'],
      packingSuggestions: ['Trekking shoes'],
    };

    assert.equal(itineraryOutputSchema.safeParse(validItinerary).success, true);
    assert.equal(itineraryOutputSchema.safeParse({ overview: 'bad' }).success, false);

    const validFood = {
      summary: 'Manali blends Himachali mountain comfort food with Tibetan influences.',
      famousDishes: [
        {
          name: 'Siddu',
          description: 'Steamed wheat bun stuffed with spiced walnut or lentil paste.',
          ingredients: ['Wheat flour', 'Walnuts', 'Ghee'],
          culturalSignificance: 'Traditional Himachali winter staple.',
          dietaryType: 'Vegetarian',
        },
      ],
    };
    assert.equal(foodGuideOutputSchema.safeParse(validFood).success, true);
  });
});

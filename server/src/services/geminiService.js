import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';
import { cache } from './cacheService.js';
import { ApiError } from '../utils/ApiError.js';

let aiClient = null;

function getGeminiClient() {
  const key = env.geminiApiKey;
  if (!key || key.startsWith('your_')) {
    throw new ApiError(
      503,
      'Gemini AI is not configured yet. Add a valid GEMINI_API_KEY in server/.env to enable AI itineraries, food guides, and chat.'
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: key });
  }
  return aiClient;
}

export const itineraryOutputSchema = z.object({
  overview: z.string().min(10),
  days: z
    .array(
      z.object({
        day: z.number().int().min(1),
        title: z.string().min(2),
        morning: z.array(z.string()).default([]),
        placesToVisit: z.array(z.string()).default([]),
        lunch: z.string().default(''),
        afternoon: z.array(z.string()).default([]),
        evening: z.array(z.string()).default([]),
        dinner: z.string().default(''),
        localFoodExperience: z.string().default(''),
        transportTips: z.string().default(''),
      })
    )
    .min(1),
  estimatedExpenses: z.object({
    accommodation: z.number().nonnegative(),
    food: z.number().nonnegative(),
    transportation: z.number().nonnegative(),
    activities: z.number().nonnegative(),
    miscellaneous: z.number().nonnegative(),
    total: z.number().nonnegative(),
    currency: z.string().default('INR'),
  }),
  travelTips: z.array(z.string()).default([]),
  packingSuggestions: z.array(z.string()).default([]),
});

export const foodGuideOutputSchema = z.object({
  summary: z.string().min(10),
  famousDishes: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        ingredients: z.array(z.string()).default([]),
        culturalSignificance: z.string(),
        dietaryType: z.enum(['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Both / Customizable']).default('Both / Customizable'),
        approximateCost: z.string().default('Varies by venue'),
      })
    )
    .min(1),
  streetFoodHighlights: z.array(z.string()).default([]),
  mustTryTips: z.array(z.string()).default([]),
});

function parseJsonSafe(rawText) {
  if (!rawText) {
    throw new ApiError(502, 'Gemini returned an empty response.');
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new ApiError(502, 'Gemini returned malformed JSON. Please retry.');
  }
}

export async function generateTripItinerary(input) {
  const ai = getGeminiClient();

  const {
    destination,
    startingLocation,
    startDate,
    endDate,
    duration,
    travellers,
    budget,
    currency = 'INR',
    travelStyle,
    interests = [],
    foodPreferences = 'any',
    accommodationPreference = 'mid-range',
  } = input;

  const prompt = `Create a realistic, well-paced ${duration}-day travel itinerary for ${destination}.
Trip context:
- Starting location: ${startingLocation || 'Not specified'}
- Travel dates: ${startDate || 'Flexible'} to ${endDate || 'Flexible'}
- Travellers: ${travellers}
- Target total budget: ${budget} ${currency} (keep estimatedExpenses realistic relative to this budget, and clearly make them estimates)
- Travel style: ${travelStyle || 'Balanced exploration'}
- Interests: ${interests.length ? interests.join(', ') : 'Sightseeing, local food, culture'}
- Food preference: ${foodPreferences}
- Accommodation tier: ${accommodationPreference}

Guidelines:
- Include morning, placesToVisit, lunch, afternoon, evening, dinner, localFoodExperience, and transportTips for every day (Day 1 through Day ${duration}).
- On the final day, include shopping recommendations and return journey suggestions.
- Never claim prices or opening hours are guaranteed live rates; provide sensible estimates in ${currency}.`;

  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        temperature: 0.6,
        responseMimeType: 'application/json',
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            overview: { type: Type.STRING, description: 'Short inspiring overview of the trip plan' },
            days: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  morning: { type: Type.ARRAY, items: { type: Type.STRING } },
                  placesToVisit: { type: Type.ARRAY, items: { type: Type.STRING } },
                  lunch: { type: Type.STRING },
                  afternoon: { type: Type.ARRAY, items: { type: Type.STRING } },
                  evening: { type: Type.ARRAY, items: { type: Type.STRING } },
                  dinner: { type: Type.STRING },
                  localFoodExperience: { type: Type.STRING },
                  transportTips: { type: Type.STRING },
                },
                required: ['day', 'title', 'morning', 'placesToVisit', 'lunch', 'afternoon', 'evening', 'dinner'],
              },
            },
            estimatedExpenses: {
              type: Type.OBJECT,
              properties: {
                accommodation: { type: Type.NUMBER },
                food: { type: Type.NUMBER },
                transportation: { type: Type.NUMBER },
                activities: { type: Type.NUMBER },
                miscellaneous: { type: Type.NUMBER },
                total: { type: Type.NUMBER },
                currency: { type: Type.STRING },
              },
              required: ['accommodation', 'food', 'transportation', 'activities', 'miscellaneous', 'total'],
            },
            travelTips: { type: Type.ARRAY, items: { type: Type.STRING } },
            packingSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['overview', 'days', 'estimatedExpenses', 'travelTips', 'packingSuggestions'],
        },
      },
    });

    const parsed = parseJsonSafe(response.text);
    const validated = itineraryOutputSchema.safeParse(parsed);
    if (!validated.success) {
      throw new ApiError(
        502,
        'AI itinerary failed schema validation. Please try generating again.',
        validated.error.issues
      );
    }

    const data = validated.data;
    const sum =
      data.estimatedExpenses.accommodation +
      data.estimatedExpenses.food +
      data.estimatedExpenses.transportation +
      data.estimatedExpenses.activities +
      data.estimatedExpenses.miscellaneous;

    data.estimatedExpenses.total = Math.round(sum);
    data.estimatedExpenses.currency = currency;

    return {
      ...data,
      sourceType: 'ai_generated',
      model: env.geminiModel,
      disclaimer:
        'AI-generated advisory itinerary and estimated expenses. Always confirm live hotel rates, transport schedules, and venue hours before booking.',
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `Gemini AI generation failed: ${err.message}`);
  }
}

export async function generateRegionalFoodGuide(destination) {
  const clean = (destination || '').trim();
  const cacheKey = `ai:food:${clean.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const ai = getGeminiClient();

  const prompt = `Provide an authentic culinary guide for travelers visiting ${clean}.
Explain:
1. 5–6 famous local and traditional regional dishes (with key ingredients, cultural importance, dietary type, and rough local price band labeled as approximate).
2. Popular street food highlights.
3. Practical food safety, vegetarian/non-vegetarian availability, and ordering tips.
Note: Do not invent specific real-time restaurant ratings or live menu prices.`;

  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        temperature: 0.5,
        responseMimeType: 'application/json',
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            famousDishes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                  ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
                  culturalSignificance: { type: Type.STRING },
                  dietaryType: {
                    type: Type.STRING,
                    enum: ['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Both / Customizable'],
                  },
                  approximateCost: { type: Type.STRING },
                },
                required: ['name', 'description', 'ingredients', 'culturalSignificance', 'dietaryType'],
              },
            },
            streetFoodHighlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            mustTryTips: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['summary', 'famousDishes', 'streetFoodHighlights', 'mustTryTips'],
        },
      },
    });

    const parsed = parseJsonSafe(response.text);
    const validated = foodGuideOutputSchema.safeParse(parsed);
    if (!validated.success) {
      throw new ApiError(502, 'AI culinary guide response failed validation.');
    }

    const result = {
      ...validated.data,
      sourceType: 'ai_generated',
      disclaimer:
        'AI-generated culinary guide for cultural context and dish discovery. See the Verified Restaurants tab for live place listings.',
    };

    cache.set(cacheKey, result, 3600);
    return result;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `Gemini culinary guide error: ${err.message}`);
  }
}

export async function chatWithTravelAssistant({ message, destination, history = [], userPreferences = null }) {
  const ai = getGeminiClient();

  const systemInstruction = `You are EXPLORE, an expert, honest, friendly AI Travel Companion.
Rules:
- Give practical, destination-aware travel guidance (attractions, regional food, budgeting tips, hidden gems, packing, seasons).
- NEVER fabricate live hotel room prices, confirmed hotel availability, live restaurant ratings, or real-time weather numbers. When asked for live prices or live weather, advise the user to check the live Hotels/Weather tabs or provide clearly labeled rough estimates.
- Format answers clearly with short headings or bullet points so travelers can scan quickly.
${destination ? `- Current destination context: ${destination}` : ''}
${userPreferences ? `- User preferences: ${JSON.stringify(userPreferences)}` : ''}`;

  const contents = [
    ...history.slice(-12).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
    {
      role: 'user',
      parts: [{ text: message }],
    },
  ];

  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
        maxOutputTokens: 1200,
      },
    });

    const replyText = (response.text || '').trim();
    if (!replyText) {
      throw new ApiError(502, 'AI assistant returned an empty response.');
    }

    return {
      reply: replyText,
      model: env.geminiModel,
      sourceType: 'ai_generated',
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `AI Travel Assistant error: ${err.message}`);
  }
}

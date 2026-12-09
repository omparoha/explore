import dotenv from 'dotenv';

dotenv.config();

const parseNumber = (value, fallback) => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : fallback;
};

export const env = {
  port: parseNumber(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/explore_travel',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',

  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'explore_dev_jwt_secret_change_in_prod'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',

  hotelProvider: process.env.HOTEL_PROVIDER || 'auto',
  placesProvider: process.env.PLACES_PROVIDER || 'auto',

  liteApiKey: process.env.LITEAPI_API_KEY || '',
  googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY || '',
  geoapifyApiKey: process.env.GEOAPIFY_API_KEY || '',

  enableDemoFallback: process.env.ENABLE_DEMO_FALLBACK !== 'false',

  cacheTtlSeconds: parseNumber(process.env.CACHE_TTL_SECONDS, 900),
  rateLimitWindowMs: parseNumber(process.env.RATE_LIMIT_WINDOW_MS, 900000),
  rateLimitMaxRequests: parseNumber(process.env.RATE_LIMIT_MAX_REQUESTS, 150),
  aiRateLimitMax: parseNumber(process.env.AI_RATE_LIMIT_MAX, 20),
};

export function validateEnv() {
  if (env.nodeEnv === 'production' && !env.jwtSecret) {
    throw new Error('JWT_SECRET must be defined in production environment.');
  }
}

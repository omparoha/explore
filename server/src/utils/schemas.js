import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  travelPreferences: z
    .object({
      travelStyle: z.string().trim().max(80).optional(),
      interests: z.array(z.string().trim().max(60)).max(15).optional(),
      dietaryPreference: z
        .enum(['any', 'vegetarian', 'vegan', 'non-vegetarian', 'halal', 'gluten-free'])
        .optional(),
      accommodationPreference: z.enum(['budget', 'mid-range', 'boutique', 'luxury']).optional(),
      currency: z.string().trim().min(3).max(5).toUpperCase().optional(),
      homeCity: z.string().trim().max(80).optional(),
    })
    .optional(),
});

export const saveDestinationSchema = z.object({
  destination: z.string().trim().min(1, 'Destination is required').max(120),
  country: z.string().trim().max(80).optional().default(''),
  image: z.string().trim().max(1000).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

export const itineraryRequestSchema = z.object({
  destination: z.string().trim().min(2, 'Destination is required').max(120),
  startingLocation: z.string().trim().max(120).optional().default(''),
  startDate: z.string().optional().default(''),
  endDate: z.string().optional().default(''),
  duration: z.coerce.number().int().min(1).max(30),
  travellers: z.coerce.number().int().min(1).max(30),
  budget: z.coerce.number().positive('Budget must be greater than 0'),
  currency: z.string().trim().min(3).max(5).toUpperCase().optional().default('INR'),
  travelStyle: z.string().trim().max(100).optional().default('Adventure & Nature'),
  interests: z.array(z.string().trim().max(60)).max(12).optional().default([]),
  foodPreferences: z.string().trim().max(80).optional().default('any'),
  accommodationPreference: z.string().trim().max(80).optional().default('mid-range'),
});

export const tripCreateSchema = z.object({
  title: z.string().trim().max(140).optional(),
  destination: z.string().trim().min(2).max(120),
  startingLocation: z.string().trim().max(120).optional().default(''),
  travelDates: z
    .object({
      startDate: z.string().optional().nullable(),
      endDate: z.string().optional().nullable(),
    })
    .optional(),
  duration: z.coerce.number().int().min(1).max(30),
  travellers: z.coerce.number().int().min(1).max(30),
  budget: z.object({
    amount: z.coerce.number().min(0),
    currency: z.string().trim().max(5).toUpperCase().optional().default('INR'),
  }),
  preferences: z
    .object({
      travelStyle: z.string().optional(),
      interests: z.array(z.string()).optional(),
      foodPreferences: z.string().optional(),
      accommodationPreference: z.string().optional(),
    })
    .optional(),
  itinerary: z.any().optional(),
  estimatedExpenses: z
    .object({
      accommodation: z.coerce.number().min(0).optional().default(0),
      food: z.coerce.number().min(0).optional().default(0),
      transportation: z.coerce.number().min(0).optional().default(0),
      activities: z.coerce.number().min(0).optional().default(0),
      miscellaneous: z.coerce.number().min(0).optional().default(0),
      total: z.coerce.number().min(0).optional().default(0),
      currency: z.string().trim().max(5).toUpperCase().optional().default('INR'),
    })
    .optional(),
  notes: z.string().max(2000).optional().default(''),
});

export const tripUpdateSchema = tripCreateSchema.partial();

export const chatMessageSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  conversationId: z.string().trim().max(100).optional(),
  destination: z.string().trim().max(120).optional().default(''),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

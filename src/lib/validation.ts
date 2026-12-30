import { z } from 'zod';
import { MAX_MESSAGE_LENGTH } from '@/constants/safety';

export const messageSchema = z
  .string()
  .trim()
  .min(1, 'Message cannot be empty.')
  .max(MAX_MESSAGE_LENGTH, `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);

export const emailSchema = z.string().trim().email('Please enter a valid email address.').max(254);

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters long.')
  .max(128, 'Password is too long.')
  .regex(/[A-Za-z]/, 'Password must include at least one letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

export const displayNameSchema = z
  .string()
  .trim()
  .min(3, 'Display name must be at least 3 characters.')
  .max(28, 'Display name must be 28 characters or fewer.')
  .regex(/^[a-zA-Z0-9_\- ]+$/, 'Use only letters, numbers, spaces, hyphens, or underscores.');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.'),
});

export const registerSchema = z
  .object({
    displayName: displayNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms and Community Guidelines.' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const reportSchema = z.object({
  category: z.enum([
    'harassment',
    'spam',
    'inappropriate_content',
    'scam_or_phishing',
    'impersonation',
    'minor_safety',
    'other',
  ]),
  details: z
    .string()
    .trim()
    .min(5, 'Please share a brief description so moderators can review this.')
    .max(500, 'Details must be 500 characters or fewer.'),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(80),
  email: emailSchema,
  subject: z.string().trim().min(4, 'Subject is required.').max(120),
  message: z.string().trim().min(15, 'Please include at least 15 characters.').max(1500),
});

export const coordinatesSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});

export const platformSettingsSchema = z.object({
  guestSessionHours: z.number().int().min(1).max(72),
  messagesPerMinute: z.number().int().min(5).max(60),
  matchRequestsPerMinute: z.number().int().min(2).max(20),
  minClusterSizeForGlobe: z.number().int().min(3).max(50),
});

import 'dotenv/config';
import { z } from 'zod';

const isTestEnv = process.env.NODE_ENV === 'test';

const envSchema = z.object({
  // Database
  DATABASE_URL: z
    .string()
    .url()
    .default('postgresql://obrive:obrive_password@localhost:5432/obrive_dev'),

  // Redis
  REDIS_URL: z.string().default('redis://127.0.0.1:6379'),

  // JWT
  JWT_SECRET: isTestEnv
    ? z
        .string()
        .min(32, 'JWT_SECRET must be at least 32 characters')
        .default('test-only-jwt-secret-must-be-at-least-32-chars')
    : z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: isTestEnv
    ? z
        .string()
        .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters')
        .default('test-only-jwt-refresh-secret-at-least-32-chars')
    : z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  ADMIN_SESSION_SECRET: z
    .string()
    .min(32, 'ADMIN_SESSION_SECRET must be at least 32 characters')
    .optional(),

  // App
  PORT: z.coerce.number().default(3001),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  ADMIN_FRONTEND_URL: z.string().default('https://admin.obpark.in'),
  /** Comma-separated browser origins allowed to call the API (e.g. Next.js dev server) */
  CORS_ORIGINS: z
    .string()
    .default(
      'https://admin.obpark.in,https://obpark.in,http://localhost:3000,http://localhost:3001,http://localhost:3002,http://localhost:8021',
    ),

  // Razorpay (optional in dev — required in prod)
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  // Surepass (optional — falls back to mock)
  SUREPASS_API_TOKEN: z.string().optional(),

  // Brevo Transactional Email Service (Recommended)
  BREVO_API_KEY: z.string().optional(),
  BREVO_SENDER_EMAIL: z.string().default('orders@obpark.in'),
  BREVO_SENDER_NAME: z.string().default('OBPark Orders'),
  BREVO_ADMIN_CC: z.string().optional(),

  // Hostinger / Generic SMTP (Fallback)
  SMTP_HOST: z.string().default('smtp.hostinger.com'),
  SMTP_PORT: z.coerce.number().default(465),
  SMTP_SECURE: z.coerce.boolean().default(true),
  SMTP_USER: z.string().default('orders@obpark.in'),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default('OBPark Orders <orders@obpark.in>'),
  SMTP_ADMIN_CC: z.string().optional(),
});

export const env = envSchema.parse(process.env);

export type Env = z.infer<typeof envSchema>;

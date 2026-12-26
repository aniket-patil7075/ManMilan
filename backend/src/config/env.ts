import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:8081'),
  DATABASE_URL: z
    .string()
    .default('postgresql://postgres:postgres@localhost:5432/manmilan_db'),
  DIRECT_URL: z
    .string()
    .default('postgresql://postgres:postgres@localhost:5432/manmilan_db'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev-access-secret-change-in-production-1234'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-refresh-secret-change-in-production-5678'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('1d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),
  SUPABASE_STORAGE_BUCKET: z.string().default('Marathi_Matrimony_2027'),
  FIREBASE_PROJECT_ID: z.string().optional().default(''),
  FIREBASE_CLIENT_EMAIL: z.string().optional().default(''),
  FIREBASE_PRIVATE_KEY: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.issues);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGINS.split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
  isSupabaseConfigured: Boolean(
    parsed.data.SUPABASE_URL && parsed.data.SUPABASE_SERVICE_ROLE_KEY
  ),
  isFcmConfigured: Boolean(
    parsed.data.FIREBASE_PROJECT_ID &&
      parsed.data.FIREBASE_CLIENT_EMAIL &&
      parsed.data.FIREBASE_PRIVATE_KEY
  ),
};

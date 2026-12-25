/**
 * Environment configuration module.
 * Safely parses and exposes environment variables with fallbacks.
 */

export type AppEnvironment = 'development' | 'staging' | 'production';

export interface AppConfig {
  env: AppEnvironment;
  isDevelopment: boolean;
  isStaging: boolean;
  isProduction: boolean;
  api: {
    baseUrl: string;
    timeout: number;
  };
}

const environment = (process.env.EXPO_PUBLIC_APP_ENV as AppEnvironment) || 'development';

export const ENV: AppConfig = Object.freeze({
  env: environment,
  isDevelopment: environment === 'development',
  isStaging: environment === 'staging',
  isProduction: environment === 'production',
  api: {
    baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.example.com/v1',
    timeout: Number(process.env.EXPO_PUBLIC_API_TIMEOUT) || 15000,
  },
});

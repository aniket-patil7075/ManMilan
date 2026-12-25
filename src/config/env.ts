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

function normalizeApiBaseUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || 'https://api.example.com/v1').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(trimmed)) {
    const withProtocol =
      trimmed.startsWith('localhost') ||
      trimmed.startsWith('127.0.0.1') ||
      /^(\d{1,3}\.){3}\d{1,3}/.test(trimmed)
        ? `http://${trimmed}`
        : `https://${trimmed}`;
    return withProtocol;
  }
  return trimmed;
}

const environment = (process.env.EXPO_PUBLIC_APP_ENV as AppEnvironment) || 'development';

export const ENV: AppConfig = Object.freeze({
  env: environment,
  isDevelopment: environment === 'development',
  isStaging: environment === 'staging',
  isProduction: environment === 'production',
  api: {
    baseUrl: normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL),
    timeout: Number(process.env.EXPO_PUBLIC_API_TIMEOUT) || 15000,
  },
});

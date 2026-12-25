import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { ENV } from '@/config/env';
import { normalizeApiError } from './apiError';
import { tokenService } from './tokenService';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/**
 * Production-ready centralized Axios instance with automatic Bearer token
 * injection and single-flight refresh token recovery on 401 responses.
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: ENV.api.baseUrl,
  timeout: ENV.api.timeout,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = await tokenService.getRefreshToken();
      if (!refreshToken) return null;

      const response = await axios.post<{
        success: boolean;
        data?: { accessToken: string; refreshToken: string };
      }>(`${ENV.api.baseUrl}/auth/refresh`, { refreshToken });

      const tokens = response.data?.data;
      if (!tokens?.accessToken) return null;

      await tokenService.setAccessToken(tokens.accessToken);
      if (tokens.refreshToken) {
        await tokenService.setRefreshToken(tokens.refreshToken);
      }
      return tokens.accessToken;
    } catch {
      await tokenService.clearTokens();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Request Interceptor: Injects auth token if present
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await tokenService.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(normalizeApiError(error));
  }
);

// Response Interceptor: Refreshes token on 401 or normalizes error
apiClient.interceptors.response.use(
  response => response,
  async error => {
    const originalConfig = error?.config as RetryableRequestConfig | undefined;

    if (
      error?.response?.status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !originalConfig.url?.includes('/auth/login') &&
      !originalConfig.url?.includes('/auth/refresh')
    ) {
      originalConfig._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken && originalConfig.headers) {
        originalConfig.headers.Authorization = `Bearer ${newToken}`;
        return apiClient.request(originalConfig);
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

/**
 * Generic typed HTTP request helpers.
 */
export const http = {
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await apiClient.get<T>(url, config);
    return response.data;
  },

  async post<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    const response = await apiClient.post<T>(url, data, config);
    return response.data;
  },

  async put<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    const response = await apiClient.put<T>(url, data, config);
    return response.data;
  },

  async patch<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig): Promise<T> {
    const response = await apiClient.patch<T>(url, data, config);
    return response.data;
  },

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await apiClient.delete<T>(url, config);
    return response.data;
  },
};

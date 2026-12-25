import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { ENV } from '@/config/env';
import { normalizeApiError } from './apiError';
import { tokenService } from './tokenService';

/**
 * Production-ready centralized Axios instance.
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: ENV.api.baseUrl,
  timeout: ENV.api.timeout,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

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

// Response Interceptor: Standardizes responses and maps errors
apiClient.interceptors.response.use(
  response => {
    return response;
  },
  async error => {
    const formattedError = normalizeApiError(error);

    // If 401 Unauthorized, notify or clear session if appropriate
    if (formattedError.statusCode === 401) {
      // Future hook for token refresh or session logout callback
      if (__DEV__) {
        console.warn('[API Client] Unauthorized 401 received');
      }
    }

    return Promise.reject(formattedError);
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

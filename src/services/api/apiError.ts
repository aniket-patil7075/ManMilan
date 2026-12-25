import { AxiosError, isAxiosError } from 'axios';
import { ApiError } from '@/types/api';

/**
 * Normalizes Axios errors into a consistent ApiError object.
 */
export const normalizeApiError = (error: unknown): ApiError => {
  if (isAxiosError(error)) {
    const axiosError = error as AxiosError<{
      message?: string;
      errors?: Record<string, string[] | string>;
      code?: string;
    }>;

    if (axiosError.code === 'ECONNABORTED' || axiosError.message.includes('timeout')) {
      return {
        message: 'Request timed out. Please check your network connection and try again.',
        code: 'TIMEOUT',
      };
    }

    if (!axiosError.response) {
      return {
        message: 'Network error. Please check your internet connection.',
        code: 'NETWORK_ERROR',
      };
    }

    const { status, data } = axiosError.response;

    return {
      message: data?.message || getDefaultErrorMessage(status),
      statusCode: status,
      errors: data?.errors,
      code: data?.code || `HTTP_${status}`,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      code: 'GENERIC_ERROR',
    };
  }

  return {
    message: 'An unexpected error occurred. Please try again.',
    code: 'UNKNOWN_ERROR',
  };
};

const getDefaultErrorMessage = (statusCode: number): string => {
  switch (statusCode) {
    case 400:
      return 'Invalid request parameters.';
    case 401:
      return 'Session expired or unauthenticated. Please log in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'Requested resource was not found.';
    case 422:
      return 'Validation failed on the submitted data.';
    case 500:
      return 'Internal server error. Please try again later.';
    case 503:
      return 'Service is temporarily unavailable. Please try again later.';
    default:
      return 'Something went wrong. Please try again.';
  }
};

import { STORAGE_KEYS } from '@/constants/storageKeys';
import { secureStorage } from '@/services/storage/secureStorage';

/**
 * Token management service.
 * Handles reading, saving, and removing tokens from SecureStore.
 */
export const tokenService = {
  async getAccessToken(): Promise<string | null> {
    return secureStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  },

  async setAccessToken(token: string): Promise<boolean> {
    return secureStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  },

  async getRefreshToken(): Promise<string | null> {
    return secureStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  },

  async setRefreshToken(token: string): Promise<boolean> {
    return secureStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, token);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      secureStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN),
      secureStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),
    ]);
  },
};

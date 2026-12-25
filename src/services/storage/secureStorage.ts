import * as SecureStore from 'expo-secure-store';

/**
 * Secure storage service abstraction using Expo SecureStore.
 * Used exclusively for sensitive data such as authentication tokens.
 */
export const secureStorage = {
  async setItem(key: string, value: string): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      return true;
    } catch (error) {
      if (__DEV__) {
        console.error(`[SecureStore] Error saving key "${key}":`, error);
      }
      return false;
    }
  },

  async getItem(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      if (__DEV__) {
        console.error(`[SecureStore] Error reading key "${key}":`, error);
      }
      return null;
    }
  },

  async removeItem(key: string): Promise<boolean> {
    try {
      await SecureStore.deleteItemAsync(key);
      return true;
    } catch (error) {
      if (__DEV__) {
        console.error(`[SecureStore] Error deleting key "${key}":`, error);
      }
      return false;
    }
  },
};

import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Local asynchronous storage service abstraction using @react-native-async-storage/async-storage.
 * Used for non-sensitive data such as user preferences, settings, and cached flags.
 */
export const asyncStorage = {
  async setItem<T>(key: string, value: T): Promise<boolean> {
    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      await AsyncStorage.setItem(key, serialized);
      return true;
    } catch (error) {
      if (__DEV__) {
        console.error(`[AsyncStorage] Error saving key "${key}":`, error);
      }
      return false;
    }
  },

  async getItem<T>(key: string): Promise<T | null> {
    try {
      const item = await AsyncStorage.getItem(key);
      if (item === null) return null;
      try {
        return JSON.parse(item) as T;
      } catch {
        return item as unknown as T;
      }
    } catch (error) {
      if (__DEV__) {
        console.error(`[AsyncStorage] Error reading key "${key}":`, error);
      }
      return null;
    }
  },

  async removeItem(key: string): Promise<boolean> {
    try {
      await AsyncStorage.removeItem(key);
      return true;
    } catch (error) {
      if (__DEV__) {
        console.error(`[AsyncStorage] Error deleting key "${key}":`, error);
      }
      return false;
    }
  },

  async clear(): Promise<boolean> {
    try {
      await AsyncStorage.clear();
      return true;
    } catch (error) {
      if (__DEV__) {
        console.error('[AsyncStorage] Error clearing storage:', error);
      }
      return false;
    }
  },
};

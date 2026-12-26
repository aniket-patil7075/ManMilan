/**
 * Centralized storage keys to avoid key collisions and magic strings.
 */
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'manmilan_auth_token',
  REFRESH_TOKEN: 'manmilan_refresh_token',
  USER_PREFERENCES: 'manmilan_user_preferences',
  APP_THEME: 'manmilan_app_theme',
  ONBOARDING_COMPLETED: 'manmilan_onboarding_completed',
  SETTINGS_PREFERENCES: 'manmilan_settings_preferences',
  BLOCKED_USERS: 'manmilan_blocked_users',
  MUTED_USERS: 'manmilan_muted_users',
  USER_PLAN: 'manmilan_user_plan',
} as const;

/**
 * Every table the user's own data lives in, in dependency order.
 *
 * Backup, restore and "start over" all read this one list, so a new table can
 * never be forgotten by one of them: if it is missing here, a test fails.
 */
export const USER_TABLES = [
  'memories',
  'memory_tags',
  'letters',
  'sadaqah',
  'sadaqah_goals',
  'tasbih',
  'remembrance_days',
  'dua_favorites',
  'memorials',
  'app_state',
  'settings',
] as const;

export type UserTable = (typeof USER_TABLES)[number];

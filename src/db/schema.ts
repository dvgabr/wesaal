/**
 * The memories database schema.
 *
 * One rule, and it is not negotiable: **never edit a migration that has
 * shipped**. A migration that has run on a phone is history; changing it means
 * the phone and the repo disagree about what version 1 is. To change the shape
 * of the data, append a new `{ version, statements }` entry and bump nothing
 * else.
 *
 * Each migration is applied inside one transaction together with the
 * `user_version` bump, so a crash either leaves the old version and no changes,
 * or the new version and all of them.
 */
export interface Migration {
  version: number;
  statements: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    statements: [
      // A memory belongs to a memorial. The memorials themselves still live in
      // the Zustand store, so there is no foreign key here yet: a real one
      // arrives in the migration that moves memorials into SQL too.
      `CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY NOT NULL,
        memorial_id TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        tag TEXT NOT NULL DEFAULT 'other',
        image_uri TEXT,
        created_at TEXT NOT NULL
      )`,
      // Every screen reads one memorial's memories, newest first.
      `CREATE INDEX IF NOT EXISTS memories_by_memorial
        ON memories (memorial_id, created_at DESC)`,
      // Small key/value table: settings that are not worth a typed table, and
      // the markers the one-time import leaves behind.
      `CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      )`,
    ],
  },
];

/** The version the app expects after `migrate()` has run. */
export const LATEST_VERSION: number = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;

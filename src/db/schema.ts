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
  {
    version: 2,
    statements: [
      // The memorials themselves, which used to live only in the store. Every
      // other table now points at one of these rows with a real foreign key.
      `CREATE TABLE IF NOT EXISTS memorials (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        relationship TEXT,
        gender TEXT NOT NULL DEFAULT 'male',
        date_of_death TEXT,
        created_at TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0
      )`,
      // Letters belong to a memorial and go with it.
      `CREATE TABLE IF NOT EXISTS letters (
        id TEXT PRIMARY KEY NOT NULL,
        memorial_id TEXT NOT NULL REFERENCES memorials (id) ON DELETE CASCADE,
        title TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS letters_by_memorial
        ON letters (memorial_id, created_at DESC)`,
      // One row per giving, with the detail that belongs to its kind.
      `CREATE TABLE IF NOT EXISTS sadaqah (
        id TEXT PRIMARY KEY NOT NULL,
        memorial_id TEXT NOT NULL REFERENCES memorials (id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        juz INTEGER,
        amount REAL,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS sadaqah_by_memorial
        ON sadaqah (memorial_id, created_at DESC)`,
      // One counter per memorial: the session and the all-time total.
      `CREATE TABLE IF NOT EXISTS tasbih (
        memorial_id TEXT PRIMARY KEY NOT NULL REFERENCES memorials (id) ON DELETE CASCADE,
        session INTEGER NOT NULL DEFAULT 0,
        overall INTEGER NOT NULL DEFAULT 0
      )`,
      // Which days something was done for that person. A day counts once.
      `CREATE TABLE IF NOT EXISTS remembrance_days (
        memorial_id TEXT NOT NULL REFERENCES memorials (id) ON DELETE CASCADE,
        day TEXT NOT NULL,
        PRIMARY KEY (memorial_id, day)
      )`,
      // The rest of the user's own state, as one JSON row: small, read whole,
      // and not worth a column each. It is still the database, not AsyncStorage.
      `CREATE TABLE IF NOT EXISTS app_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        json TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 3,
    statements: [
      // Which supplications a memorial's page has marked. The dua text is
      // shared, but a favourite belongs to the person the user is reading for,
      // not to the dua itself: the same dua can be kept for one and not another.
      `CREATE TABLE IF NOT EXISTS dua_favorites (
        memorial_id TEXT NOT NULL REFERENCES memorials (id) ON DELETE CASCADE,
        dua_id TEXT NOT NULL,
        PRIMARY KEY (memorial_id, dua_id)
      )`,
    ],
  },
  {
    version: 4,
    statements: [
      // The memories the user keeps closest, so a favourites list is a column
      // and not a second copy of the words.
      `ALTER TABLE memories ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0`,
      // The words the user files a memory under, their own and not a fixed
      // list: a row per tag, so a tag can be renamed or dropped on its own.
      `CREATE TABLE IF NOT EXISTS memory_tags (
        memory_id TEXT NOT NULL REFERENCES memories (id) ON DELETE CASCADE,
        tag TEXT NOT NULL,
        PRIMARY KEY (memory_id, tag)
      )`,
    ],
  },
  {
    version: 5,
    statements: [
      // A voice note is one file on the device and two facts about it: where it
      // is, and how long it runs.
      `ALTER TABLE memories ADD COLUMN audio_uri TEXT`,
      `ALTER TABLE memories ADD COLUMN audio_ms INTEGER`,
    ],
  },
  {
    version: 6,
    statements: [
      // A giving goal: what the user means to give, and how often. What was
      // actually given stays in `sadaqah`, so a goal never copies an entry.
      `CREATE TABLE IF NOT EXISTS sadaqah_goals (
        id TEXT PRIMARY KEY NOT NULL,
        memorial_id TEXT NOT NULL REFERENCES memorials (id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        target REAL NOT NULL,
        period TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS sadaqah_goals_by_memorial
        ON sadaqah_goals (memorial_id, created_at ASC)`,
    ],
  },
];

/** The version the app expects after `migrate()` has run. */
export const LATEST_VERSION: number = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;

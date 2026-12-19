/**
 * The SQL the app runs, in one place.
 *
 * The repositories below bind parameters to these exact strings, and the tests
 * execute the same strings against an in-memory SQLite, so a statement that is
 * wrong is wrong in the test as well instead of only on a phone.
 *
 * Every list is newest-first, with `rowid` as the tiebreaker so two memories
 * written in the same millisecond keep the order they were written in instead
 * of an arbitrary one.
 *
 * Range filters are written inside the statement (`created_at >= ? AND
 * created_at < ?`) rather than wrapping the column in `substr()` or `date()`,
 * which would stop SQLite using the index on (memorial_id, created_at).
 */
export const MEMORY_COLUMNS = 'id, memorial_id, title, body, tag, image_uri, created_at';

export const SELECT_MEMORY_BY_ID = `SELECT ${MEMORY_COLUMNS} FROM memories WHERE id = ?`;

export const SELECT_MEMORIES_FOR_MEMORIAL = `SELECT ${MEMORY_COLUMNS}
  FROM memories
  WHERE memorial_id = ?
  ORDER BY created_at DESC, rowid DESC`;

export const SELECT_MEMORIES_IN_RANGE = `SELECT ${MEMORY_COLUMNS}
  FROM memories
  WHERE created_at >= ? AND created_at < ?
  ORDER BY created_at DESC, rowid DESC`;

export const SELECT_ALL_MEMORIES = `SELECT ${MEMORY_COLUMNS} FROM memories
  ORDER BY created_at DESC, rowid DESC`;

export const COUNT_MEMORIES_FOR_MEMORIAL = `SELECT COUNT(*) AS count FROM memories WHERE memorial_id = ?`;

/** The key that identifies a memory across devices, used by the one-time import. */
export const SELECT_MEMORY_ID_BY_NATURAL_KEY = `SELECT id FROM memories
  WHERE memorial_id = ? AND created_at = ? AND title = ?`;

export const INSERT_MEMORY = `INSERT INTO memories
  (id, memorial_id, title, body, tag, image_uri, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)`;

/** The same insert, but a row that already exists is left alone. */
export const INSERT_MEMORY_IF_ABSENT = `INSERT OR IGNORE INTO memories
  (id, memorial_id, title, body, tag, image_uri, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)`;

export const UPDATE_MEMORY = `UPDATE memories
  SET title = ?, body = ?, tag = ?, image_uri = ?
  WHERE id = ?`;

export const DELETE_MEMORY = `DELETE FROM memories WHERE id = ?`;
export const DELETE_MEMORIES_FOR_MEMORIAL = `DELETE FROM memories WHERE memorial_id = ?`;
export const DELETE_ALL_MEMORIES = `DELETE FROM memories`;

export const SELECT_SETTING = `SELECT value FROM settings WHERE key = ?`;
export const SELECT_ALL_SETTINGS = `SELECT key, value FROM settings ORDER BY key`;
export const UPSERT_SETTING = `INSERT INTO settings (key, value) VALUES (?, ?)
  ON CONFLICT(key) DO UPDATE SET value = excluded.value`;
export const DELETE_ALL_SETTINGS = `DELETE FROM settings`;

/**
 * The memories database: schema, migrations, and the exact SQL the app runs.
 *
 * Runs on node:sqlite with an in-memory database and imports the real
 * `MIGRATIONS`, the real statement strings and the real repository functions,
 * so there is no second copy of the schema that could drift from the app's.
 *
 * Run with: node --experimental-sqlite --import tsx tests/db.test.ts
 * (or `npm test`, which passes the flag).
 */
import { DatabaseSync } from 'node:sqlite';

import type { SQLiteDatabase } from 'expo-sqlite';

import { importLegacyMemories } from '../src/db/legacy-import';
import { migrate } from '../src/db/migrate';
import { memoryNaturalKey } from '../src/db/natural-keys';
import {
  INSERT_MEMORY,
  MEMORY_COLUMNS,
  SELECT_MEMORY_ID_BY_NATURAL_KEY,
} from '../src/db/queries';
import {
  addMemory,
  countMemoriesForMemorial,
  deleteMemoriesForMemorial,
  deleteMemory,
  getMemory,
  importMemoriesIfAbsent,
  listAllMemories,
  listMemoriesForMemorial,
  listMemoriesInRange,
  replaceAllMemories,
  rowToMemory,
  updateMemory,
} from '../src/db/repositories';
import { MIGRATIONS, LATEST_VERSION } from '../src/db/schema';
import { LEGACY_MEMORIES_MARKER, readAllSettings, readSetting, writeSetting } from '../src/db/settings';
import { USER_TABLES } from '../src/db/tables';
import type { Memory } from '../src/store/types';

let passed = 0;
const failures: string[] = [];
const check = (name: string, condition: boolean, detail = '') => {
  if (condition) passed += 1;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

/**
 * The expo-sqlite async surface, over node:sqlite.
 *
 * Same method names and the same positional parameters the repositories bind,
 * so the functions under test are the ones the app calls, not a copy of them.
 */
class TestDb {
  readonly raw: DatabaseSync;

  constructor() {
    this.raw = new DatabaseSync(':memory:');
  }

  async execAsync(sql: string): Promise<void> {
    this.raw.exec(sql);
  }

  async runAsync(sql: string, ...params: any[]): Promise<unknown> {
    return this.raw.prepare(sql).run(...params);
  }

  async getAllAsync(sql: string, ...params: any[]): Promise<any[]> {
    return this.raw.prepare(sql).all(...params);
  }

  async getFirstAsync(sql: string, ...params: any[]): Promise<any> {
    const rows = this.raw.prepare(sql).all(...params);
    return rows[0] ?? null;
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    this.raw.exec('BEGIN');
    try {
      await task();
      this.raw.exec('COMMIT');
    } catch (error) {
      this.raw.exec('ROLLBACK');
      throw error;
    }
  }
}

const db = (): SQLiteDatabase => new TestDb() as unknown as SQLiteDatabase;
const rawOf = (handle: SQLiteDatabase): DatabaseSync => (handle as unknown as TestDb).raw;

const tableNames = (handle: SQLiteDatabase): string[] =>
  rawOf(handle)
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((row: any) => String(row.name))
    .sort();

const memory = (over: Partial<Memory> = {}): Memory => ({
  id: 'mem_1',
  memorialId: 'm1',
  title: 'صوته في صباح العيد',
  body: 'كان يفتح النافذة قبل الفجر.',
  tag: 'moment',
  imageUri: null,
  createdAt: '2026-12-01T09:00:00.000Z',
  ...over,
});

async function run(): Promise<void> {
// ── Migrating an empty file ──────────────────────────────────────────────────
{
  const handle = db();
  const version = await migrate(handle as any);
  check('an empty file migrates to the latest version', version === LATEST_VERSION, String(version));
  check(
    'every user table exists after migrating',
    USER_TABLES.every((table) => tableNames(handle).includes(table)),
    tableNames(handle).join(', '),
  );
  const stored = await handle.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  check('the file records the version it reached', stored?.user_version === LATEST_VERSION);
}

// ── The tables the code knows about are the tables the schema creates ───────
{
  const created = new Set<string>();
  for (const migration of MIGRATIONS) {
    for (const statement of migration.statements) {
      const match = /CREATE TABLE IF NOT EXISTS\s+(\w+)/i.exec(statement);
      if (match?.[1]) created.add(match[1]);
    }
  }
  check(
    'USER_TABLES and the migrations name the same tables',
    created.size === USER_TABLES.length && USER_TABLES.every((table) => created.has(table)),
    `schema: ${[...created].join(', ')} | list: ${USER_TABLES.join(', ')}`,
  );
  check(
    'migrations are in order and unique',
    MIGRATIONS.every((migration, index) => index === 0 || migration.version > (MIGRATIONS[index - 1]?.version ?? 0)),
    MIGRATIONS.map((migration) => migration.version).join(', '),
  );
}

// ── A file that already holds history survives another open ─────────────────
{
  const handle = db();
  await migrate(handle as any);
  await addMemory(handle, { memorialId: 'm1', title: 'قبل الترقية', body: 'نص' });

  const version = await migrate(handle as any);
  const rows = await listAllMemories(handle);
  check('re-opening a migrated file changes nothing', version === LATEST_VERSION);
  check('the memories written before it are still there', rows.length === 1, String(rows.length));
}

// ── A migration interrupted after its statements still lands on the version ──
{
  const handle = db();
  // The shape is there, the version was never written: exactly what a crash
  // between the last statement and the version bump leaves behind.
  for (const statement of MIGRATIONS[0]?.statements ?? []) {
    await handle.execAsync(statement);
  }
  const version = await migrate(handle as any);
  check('a half-applied migration re-runs and finishes', version === LATEST_VERSION, String(version));
  await addMemory(handle, { memorialId: 'm1', title: 'بعد الإصلاح', body: 'نص' });
  check('the table works after the re-run', (await listAllMemories(handle)).length === 1);
}

// ── Reading and writing memories ────────────────────────────────────────────
{
  const handle = db();
  await migrate(handle as any);

  const first = await addMemory(handle, {
    memorialId: 'm1',
    title: 'مطبق يوم الجمعة',
    body: 'كانت بتعمل المطبق كل جمعة.',
    tag: 'food',
  });
  const second = await addMemory(handle, {
    memorialId: 'm1',
    title: 'صوتها',
    body: 'بتضحك من قلبها.',
    tag: 'moment',
  });
  await addMemory(handle, { memorialId: 'm2', title: 'حد تاني', body: 'نص' });

  check('a memory gets an id and a timestamp', first.id.length > 0 && first.createdAt.length > 0);
  check('the title and body are trimmed on the way in', second.title === 'صوتها');

  const forM1 = await listMemoriesForMemorial(handle, 'm1');
  check('only this memorial\u2019s memories come back', forM1.length === 2, String(forM1.length));
  check('the newest memory is first', forM1[0]?.id === second.id);
  check('another memorial keeps its own', (await countMemoriesForMemorial(handle, 'm2')) === 1);
  check('an empty memorial counts zero', (await countMemoriesForMemorial(handle, 'm3')) === 0);

  const one = await getMemory(handle, first.id);
  check('one memory can be read by id', one?.title === 'مطبق يوم الجمعة' && one?.tag === 'food');
  check('a missing id reads as nothing', (await getMemory(handle, 'nope')) === null);

  await updateMemory(handle, first.id, { title: '  مطبق العيد  ', tag: 'photo' });
  const edited = await getMemory(handle, first.id);
  check('an edit is written and trimmed', edited?.title === 'مطبق العيد' && edited?.tag === 'photo');
  check('an edit keeps the body it was not asked to change', edited?.body === 'كانت بتعمل المطبق كل جمعة.');

  await deleteMemory(handle, first.id);
  check('a deleted memory is gone', (await getMemory(handle, first.id)) === null);
  check('deleting one leaves the rest', (await countMemoriesForMemorial(handle, 'm1')) === 1);

  await deleteMemoriesForMemorial(handle, 'm1');
  check('deleting a memorial\u2019s memories takes only its own', (await countMemoriesForMemorial(handle, 'm1')) === 0);
  check('the other memorial is untouched', (await countMemoriesForMemorial(handle, 'm2')) === 1);
}

// ── The date range is answered by the index, not by a scan of the string ────
{
  const handle = db();
  await migrate(handle as any);
  for (const [index, createdAt] of [
    '2026-11-30T10:00:00.000Z',
    '2026-12-02T10:00:00.000Z',
    '2026-12-04T10:00:00.000Z',
    '2026-12-10T10:00:00.000Z',
  ].entries()) {
    await addMemory(handle, { memorialId: 'm1', title: `ذكرى ${index}`, body: 'نص' });
    await handle.runAsync(
      INSERT_MEMORY,
      `r${index}`,
      'm1',
      `ذكرى ${index}`,
      'نص',
      'other',
      null,
      // favorite: not marked; the row is only here for its date.
      0,
      // and no voice note.
      null,
      null,
      createdAt,
    );
  }
  const inRange = await listMemoriesInRange(handle, '2026-12-02', '2026-12-10');
  check(
    'a range returns the rows inside it, newest first',
    inRange.length === 2 && (inRange[0]?.createdAt.startsWith('2026-12-04') ?? false),
    inRange.map((row) => row.createdAt).join(', '),
  );
  check('the range is inclusive of the start', inRange.some((row) => row.createdAt.startsWith('2026-12-02')));
  check('the range is exclusive of the end', !inRange.some((row) => row.createdAt.startsWith('2026-12-10')));
}

// ── The one-time import is safe to run twice ────────────────────────────────
{
  const handle = db();
  await migrate(handle as any);

  const legacy = [
    memory({ id: 'legacy_1', title: 'من النسخة القديمة', customTags: ['المطبخ', 'صوتها'] }),
    memory({ id: 'legacy_2', title: 'ذكرى تانية', createdAt: '2026-11-01T08:00:00.000Z' }),
  ];

  const firstRun = await importLegacyMemories(handle, legacy);
  check('the first run imports them', firstRun.status === 'imported' && firstRun.inserted === 2, JSON.stringify(firstRun));
  // The tags came with the memory: a phone that already had memories keeps
  // the ones it typed, or the tag filter opens with nothing in it.
  const importedRows = await listMemoriesForMemorial(handle, 'm1');
  const importedTags = importedRows.find((row) => row.id === 'legacy_1')?.customTags ?? [];
  check('the import carries the memory\'s tags with it', importedTags.length === 2, JSON.stringify(importedRows.map((row) => [row.id, row.customTags])));
  check('and a memory that had no tags gains none', (importedRows.find((row) => row.id === 'legacy_2')?.customTags ?? []).length === 0);
  check('the marker is written', (await readSetting(handle, LEGACY_MEMORIES_MARKER)) !== null);

  const secondRun = await importLegacyMemories(handle, legacy);
  check('the second run does nothing at all', secondRun.status === 'already-imported' && secondRun.inserted === 0);
  check('and there are still two, not four', (await listAllMemories(handle)).length === 2);

  // The marker is gone (a reinstall that kept the file), so the import runs
  // again: the id and the natural key both keep it from duplicating.
  await handle.runAsync('DELETE FROM settings WHERE key = ?', LEGACY_MEMORIES_MARKER);
  const thirdRun = await importLegacyMemories(handle, legacy);
  check('a re-run without the marker still adds nothing', thirdRun.inserted === 0, JSON.stringify(thirdRun));
  check('the table is still exactly two rows', (await listAllMemories(handle)).length === 2);

  // A memory restored from a backup carries a different id but the same facts.
  const sameFacts = memory({ id: 'restored_id', title: 'من النسخة القديمة' });
  const natural = await handle.getFirstAsync<{ id: string }>(
    SELECT_MEMORY_ID_BY_NATURAL_KEY,
    sameFacts.memorialId,
    sameFacts.createdAt,
    sameFacts.title,
  );
  check('the natural key finds the memory written under another id', natural?.id === 'legacy_1');
  const added = await importMemoriesIfAbsent(handle, [sameFacts]);
  check('so the copy is skipped', added === 0);
}

// ── An install with no memories imports nothing, and still marks itself ─────
{
  const handle = db();
  await migrate(handle as any);
  const run = await importLegacyMemories(handle, []);
  check('an empty legacy list imports zero', run.status === 'imported' && run.inserted === 0);
  check('and the marker stops the next launch from looking again', (await readSetting(handle, LEGACY_MEMORIES_MARKER)) !== null);
  check('the table stays empty', (await listAllMemories(handle)).length === 0);
}

// ── A restore replaces the table with the file ──────────────────────────────
{
  const handle = db();
  await migrate(handle as any);
  await addMemory(handle, { memorialId: 'm1', title: 'قديمة', body: 'نص' });

  await replaceAllMemories(handle, [
    memory({ id: 'from_file_1', title: 'من الملف' }),
    memory({ id: 'from_file_2', title: 'ومن الملف كمان', createdAt: '2026-10-01T09:00:00.000Z' }),
  ]);
  const after = await listAllMemories(handle);
  check('a restore leaves exactly the file\u2019s memories', after.length === 2 && after.every((row) => row.id.startsWith('from_file_')));
  check('the memory that was here before is gone', !after.some((row) => row.title === 'قديمة'));
}

// ── Settings are a plain key/value table ────────────────────────────────────
{
  const handle = db();
  await migrate(handle as any);
  check('an unset key reads as nothing', (await readSetting(handle, 'theme')) === null);
  await writeSetting(handle, 'theme', 'night');
  await writeSetting(handle, 'theme', 'light');
  check('a setting is upserted, not duplicated', (await readSetting(handle, 'theme')) === 'light');
  await writeSetting(handle, 'other', 'x');
  const all = await readAllSettings(handle);
  check('all settings read back as one object', Object.keys(all).length === 2 && all.theme === 'light');
}

// ── A row from the database becomes the shape the app already uses ──────────
{
  const row = {
    id: 'x',
    memorial_id: 'm1',
    title: 't',
    body: 'b',
    tag: 'not-a-tag',
    image_uri: null,
    favorite: 0,
    audio_uri: null,
    audio_ms: null,
    created_at: '2026-12-01T09:00:00.000Z',
  };
  const mapped = rowToMemory(row);
  check('an unknown tag falls back to «other»', mapped.tag === 'other');
  check('the columns map to the app\u2019s field names', mapped.memorialId === 'm1' && mapped.imageUri === null);
  check('the column list matches what the mapper reads', MEMORY_COLUMNS.includes('image_uri') && MEMORY_COLUMNS.includes('created_at'));
  check('a natural key is stable', memoryNaturalKey(memory()) === memoryNaturalKey(memory({ id: 'different' })));
}

}

run().then(() => {
console.log(`\n${passed} passed, ${failures.length} failed`);
for (const failure of failures) console.log('FAIL:', failure);
if (failures.length > 0) process.exit(1);
});

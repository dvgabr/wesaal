import { MIGRATIONS } from './schema';

/**
 * The smallest database surface a migration needs, so the same code runs on the
 * phone, in the browser and in a test with an in-memory SQLite.
 */
export interface MigrationDb {
  execAsync(sql: string): Promise<void>;
  getFirstAsync(sql: string, ...params: any[]): Promise<unknown>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

/**
 * Applies every migration above the version the file already carries.
 *
 * Each one runs inside a single transaction that also writes `user_version`, so
 * the version and the shape it describes can never disagree: a crash leaves
 * either the old version with no changes, or the new version with all of them.
 * Statements tolerate "duplicate column name" and "already exists" so a
 * migration interrupted between a statement and the version bump re-runs
 * safely.
 */
export async function migrate(db: MigrationDb): Promise<number> {
  const row = (await db.getFirstAsync('PRAGMA user_version')) as { user_version: number } | null;
  let version = row?.user_version ?? 0;

  for (const migration of MIGRATIONS) {
    if (migration.version <= version) continue;
    await db.withTransactionAsync(async () => {
      for (const statement of migration.statements) {
        try {
          await db.execAsync(statement);
        } catch (error) {
          if (!isAlreadyApplied(error)) throw error;
        }
      }
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    version = migration.version;
  }

  return version;
}

function isAlreadyApplied(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /duplicate column name|already exists/i.test(message);
}

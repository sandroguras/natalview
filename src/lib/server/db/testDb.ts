import { PGlite } from '@electric-sql/pglite';
import { Kysely, PGliteDialect } from 'kysely';
import { migrate } from './migrate';
import type { Database } from './types';

/** A fresh in-memory database with every migration applied. Tests only. */
export async function createTestDb(): Promise<Kysely<Database>> {
	const db = new Kysely<Database>({ dialect: new PGliteDialect({ pglite: new PGlite() }) });
	await migrate(db);
	return db;
}

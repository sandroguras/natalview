import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { mkdir } from 'node:fs/promises';
import { Kysely, PostgresDialect } from 'kysely';
import { DbNotConfiguredError } from '../notConfigured';
import { migrate } from './migrate';
import type { Database } from './types';

export { DbNotConfiguredError };

let pending: Promise<Kysely<Database>> | undefined;

async function open(): Promise<Kysely<Database>> {
	let db: Kysely<Database>;
	if (env.DATABASE_URL) {
		const { Pool } = await import('pg');
		db = new Kysely<Database>({
			dialect: new PostgresDialect({ pool: new Pool({ connectionString: env.DATABASE_URL, max: 3 }) })
		});
	} else if (dev) {
		// Loaded only here so the production function bundle never contains PGlite.
		const [{ PGlite }, { PGliteDialect }] = await Promise.all([import('@electric-sql/pglite'), import('kysely')]);
		await mkdir('.cache', { recursive: true });
		db = new Kysely<Database>({ dialect: new PGliteDialect({ pglite: new PGlite('.cache/pglite') }) });
	} else {
		throw new DbNotConfiguredError();
	}
	await migrate(db);
	return db;
}

/** The shared database, migrated before it resolves. A failed start is not remembered, so the next call retries. */
export function getDb(): Promise<Kysely<Database>> {
	pending ??= open().catch((error) => {
		pending = undefined;
		throw error;
	});
	return pending;
}

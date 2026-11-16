// A migration file may hold several statements. PGlite runs one statement per query, so we split a file on
// every semicolon that ends a line. The rule for writing migrations: never end a line with a semicolon inside
// a statement (no multi-line function bodies, no semicolons at a line end inside string literals).
import { sql, type Kysely } from 'kysely';

/** The migration files bundled with the site: file name to SQL text. */
const bundled = import.meta.glob('./migrations/*.sql', { query: '?raw', import: 'default', eager: true }) as Record<
	string,
	string
>;

/** Any number, as long as every migrating process uses the same one. */
const LOCK_KEY = 4207;

/** Keeps just the file name of a glob key such as './migrations/0001_a.sql'. */
function baseName(path: string): string {
	return path.slice(path.lastIndexOf('/') + 1);
}

/** Splits a migration file into its statements, dropping empty and comment-only pieces. */
function statements(text: string): string[] {
	return text
		.split(/;[ \t]*(?:\r?\n|$)/)
		.map((piece) => piece.trim())
		.filter((piece) => piece.replace(/^\s*--.*$/gm, '').trim() !== '');
}

/**
 * Applies each migration file once, in file-name order, and records it in `_migrations`.
 * Everything runs in one transaction holding an advisory lock, so two servers starting together
 * take turns, and a failing file leaves nothing behind.
 */
export async function migrate(db: Kysely<any>, files: Record<string, string> = bundled): Promise<void> {
	const ordered = Object.entries(files)
		.map(([path, text]) => [baseName(path), text] as const)
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

	await db.transaction().execute(async (trx) => {
		await sql`select pg_advisory_xact_lock(${LOCK_KEY})`.execute(trx);
		await sql`create table if not exists _migrations (name text primary key, at timestamptz not null default now())`.execute(
			trx
		);
		const done = await sql<{ name: string }>`select name from _migrations`.execute(trx);
		const applied = new Set(done.rows.map((r) => r.name));
		for (const [name, text] of ordered) {
			if (applied.has(name)) continue;
			for (const statement of statements(text)) await sql.raw(statement).execute(trx);
			await sql`insert into _migrations (name) values (${name})`.execute(trx);
		}
	});
}

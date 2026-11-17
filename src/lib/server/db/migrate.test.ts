import { Kysely, PGliteDialect, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { migrate } from './migrate';

let db: Kysely<any>;
afterEach(async () => {
	await db?.destroy();
});

const fresh = () => (db = new Kysely<any>({ dialect: new PGliteDialect({ pglite: new PGlite() }) }));
const tableExists = async (name: string) =>
	(await sql<{ t: string | null }>`select to_regclass(${name}) as t`.execute(db)).rows[0].t !== null;

describe('migrate', () => {
	it('applies each file once, in name order', async () => {
		fresh();
		const files = { '0002_b.sql': 'create table b (x int)', '0001_a.sql': 'create table a (x int)' };
		await migrate(db, files);
		await migrate(db, files);
		const rows = await db.selectFrom('_migrations').select('name').orderBy('at').orderBy('name').execute();
		expect(rows.map((r) => r.name)).toEqual(['0001_a.sql', '0002_b.sql']);
		expect(await tableExists('a')).toBe(true);
		expect(await tableExists('b')).toBe(true);
	});

	it('a failing file leaves nothing behind', async () => {
		fresh();
		await expect(migrate(db, { '0001_ok.sql': 'create table ok (x int)', '0002_bad.sql': 'nonsense' })).rejects.toThrow();
		expect(await tableExists('ok')).toBe(false);
		expect(await tableExists('_migrations')).toBe(false);
	});

	it('a file may hold several statements, comments included', async () => {
		fresh();
		const text = '-- first\ncreate table a (x int);\ncreate index on a (x);\n\n-- second\ncreate table b (y int);\n-- done\n';
		await migrate(db, { '0001_many.sql': text });
		expect(await tableExists('a')).toBe(true);
		expect(await tableExists('b')).toBe(true);
	});

	it('a file whose second statement is broken leaves nothing behind', async () => {
		fresh();
		await expect(migrate(db, { '0001_half.sql': 'create table a (x int);\nnonsense;\n' })).rejects.toThrow();
		expect(await tableExists('a')).toBe(false);
		expect(await tableExists('_migrations')).toBe(false);
	});
});

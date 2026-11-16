import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Production behaviour (not dev); the environment is whatever a test puts in `state.env`. `pg` is a fake pool that
// keeps its settings and listeners and can't reach a server.
const state = vi.hoisted(() => ({ env: {} as Record<string, string | undefined>, pools: [] as unknown[] }));

vi.mock('$app/environment', () => ({ dev: false, building: false, browser: false, version: 'test' }));

vi.mock('$env/dynamic/private', () => ({
	get env() {
		return state.env;
	}
}));

vi.mock('pg', () => {
	class Pool {
		options: Record<string, unknown>;
		listeners: Record<string, ((e: unknown) => void)[]> = {};
		ended = 0;
		constructor(options: Record<string, unknown>) {
			this.options = options;
			state.pools.push(this);
		}
		on(event: string, fn: (e: unknown) => void) {
			(this.listeners[event] ??= []).push(fn);
			return this;
		}
		async connect(): Promise<never> {
			throw new Error('connect ECONNREFUSED');
		}
		async end() {
			this.ended++;
		}
	}
	return { Pool, default: { Pool } };
});

type FakePool = { options: Record<string, unknown>; listeners: Record<string, ((e: unknown) => void)[]>; ended: number };

async function freshDb() {
	vi.resetModules();
	return import('./db');
}

beforeEach(() => {
	state.env = {};
	state.pools = [];
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('getDb', () => {
	it('outside dev without DATABASE_URL throws DbNotConfiguredError', async () => {
		const { getDb, DbNotConfiguredError } = await freshDb();
		await expect(getDb()).rejects.toBeInstanceOf(DbNotConfiguredError);
		expect(state.pools).toHaveLength(0);
	});

	it('the pool has timeouts and an error listener that logs only the code', async () => {
		state.env = { DATABASE_URL: 'postgres://user:secret@db.example.test/natal' };
		const { getDb } = await freshDb();
		await expect(getDb()).rejects.toThrow('ECONNREFUSED');
		const [pool] = state.pools as FakePool[];
		expect(pool.options).toMatchObject({ connectionTimeoutMillis: 5000, idleTimeoutMillis: 10000, max: 3 });
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const error = Object.assign(new Error('terminated: postgres://user:secret@db.example.test'), { code: 'ECONNRESET' });
		expect(pool.listeners.error).toHaveLength(1);
		pool.listeners.error[0](error);
		expect(log).toHaveBeenCalledWith('db pool', 'ECONNRESET');
		expect(JSON.stringify(log.mock.calls)).not.toContain('secret');
	});

	it('a failed migration closes the pool, and the next call opens a new one', async () => {
		state.env = { DATABASE_URL: 'postgres://db.example.test/natal' };
		const { getDb } = await freshDb();
		await expect(getDb()).rejects.toThrow();
		expect((state.pools[0] as FakePool).ended).toBe(1);
		await expect(getDb()).rejects.toThrow();
		expect(state.pools).toHaveLength(2);
		expect((state.pools[1] as FakePool).ended).toBe(1);
	});
});

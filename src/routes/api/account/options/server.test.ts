import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ env: {} as Record<string, string | undefined>, dbCalls: 0, authLoads: 0 }));

vi.mock('$app/environment', () => ({ dev: false, building: false, browser: false, version: 'test' }));
vi.mock('$env/dynamic/private', () => ({
	get env() {
		return state.env;
	}
}));
// Neither may be touched: the answer comes from the settings alone.
vi.mock('$lib/server/db/db', () => ({
	getDb: () => {
		state.dbCalls++;
		throw new Error('no database here');
	}
}));
vi.mock('$lib/server/auth/auth', () => {
	state.authLoads++;
	return {};
});

import { GET } from './+server';

const call = () => (GET as unknown as () => Promise<Response>)();

beforeEach(() => {
	state.env = {};
});

describe('/api/account/options', () => {
	it('answers without a database or a secret, and may be cached', async () => {
		const r = await call();
		expect(r.status).toBe(200);
		expect(await r.json()).toEqual({ google: false });
		expect(r.headers.get('cache-control')).toBe('public, max-age=60, s-maxage=300');
		expect(state.dbCalls).toBe(0);
		expect(state.authLoads).toBe(0);
	});

	it('offers Google only with both Google settings', async () => {
		state.env = { GOOGLE_CLIENT_ID: 'id' };
		expect(await (await call()).json()).toEqual({ google: false });
		state.env = { GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' };
		expect(await (await call()).json()).toEqual({ google: true });
	});
});

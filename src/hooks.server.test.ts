import type { Handle, RequestEvent, ResolveOptions } from '@sveltejs/kit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Production behaviour (not dev, not building). The environment and the database are per test: by default there is
// no DATABASE_URL, so the real getDb throws DbNotConfiguredError; `useTestDb` swaps in an in-memory database.
const state = vi.hoisted(() => ({
	env: {} as Record<string, string | undefined>,
	useTestDb: false,
	dbError: undefined as Error | undefined,
	dbCalls: 0,
	authLoads: 0,
	db: undefined as Promise<unknown> | undefined
}));

vi.mock('$app/environment', () => ({ dev: false, building: false, browser: false, version: 'test' }));

vi.mock('$env/dynamic/private', () => ({
	get env() {
		return state.env;
	}
}));

// The real getRequestEvent, without the rest of $app/server (which needs SvelteKit's build-time modules).
vi.mock('$app/server', async () => {
	// SvelteKit doesn't publish types for this entry; it is where $app/server's getRequestEvent comes from.
	const kit = (await import('@sveltejs/kit/internal/server' as string)) as typeof import('$app/server');
	return { getRequestEvent: kit.getRequestEvent };
});

const EMAIL = 'a@example.com';
const fetchMock = vi.fn<typeof fetch>();

/**
 * A fresh copy of the hooks (so getAuth's memo starts empty) and a way to call `handle` as SvelteKit does:
 * `sequence` reads SvelteKit's request store, so the call runs inside one.
 */
async function loadHandle() {
	vi.resetModules();
	// doMock, not mock: a vi.mock result outlives resetModules, and would keep an older copy of the modules it imports
	// (the error classes in notConfigured.ts) than the fresh hooks get.
	vi.doMock('$lib/server/db/db', async (importOriginal) => {
		const real = await importOriginal<typeof import('$lib/server/db/db')>();
		const { createTestDb } = await import('$lib/server/db/testDb');
		return {
			...real,
			getDb: () => {
				state.dbCalls++;
				if (state.dbError) return Promise.reject(state.dbError);
				if (!state.useTestDb) return real.getDb();
				state.db ??= createTestDb();
				return state.db;
			}
		};
	});
	// Counts how often auth.ts (and with it Better Auth) is evaluated: the hook should import it only on account paths.
	vi.doMock('$lib/server/auth/auth', async (importOriginal) => {
		state.authLoads++;
		return importOriginal();
	});
	const [{ handle }, kit] = await Promise.all([import('./hooks.server'), import('@sveltejs/kit/internal/server' as string)]);
	// SvelteKit finds AsyncLocalStorage with a dynamic import when the module loads; give it that moment.
	await new Promise((r) => setTimeout(r, 0));
	return (event: RequestEvent, resolve: Parameters<Handle>[0]['resolve']) => {
		const store = { event, state: { tracing: { record_span: ({ fn }: { fn: (span: unknown) => unknown }) => fn({}) } } };
		const { with_request_store } = kit as { with_request_store: <T>(store: unknown, fn: () => T) => T };
		return with_request_store(store, () => handle({ event, resolve })) as Promise<Response>;
	};
}

/** The site's server routes the tests touch (with Task 4's /api/people). /api/auth/* has none: the hook answers it. */
const ROUTES = ['/api/people', '/api/account/options', '/api/reading', '/api/chart', '/api/chart-picture'];

/** A request event as SvelteKit would build it, for a path on a host. Like SvelteKit, it finds the route on the decoded path. */
function fakeEvent(path: string, init: RequestInit = {}, host = 'natalview.com'): RequestEvent {
	const url = new URL(path, `https://${host}`);
	const decoded = decodeURI(url.pathname);
	return {
		url,
		request: new Request(url, init),
		params: {},
		locals: {},
		route: { id: ROUTES.includes(decoded) ? decoded : null },
		cookies: { get: () => undefined, getAll: () => [], set: vi.fn(), delete: vi.fn(), serialize: () => '' },
		fetch,
		getClientAddress: () => '127.0.0.1',
		platform: undefined,
		setHeaders: () => {},
		isDataRequest: false,
		isSubRequest: false,
		isRemoteRequest: false,
		tracing: { enabled: false, root: {}, current: {} }
	} as unknown as RequestEvent;
}

function post(body: unknown, headers: Record<string, string> = {}): RequestInit {
	return { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) };
}

const page = () => vi.fn(async (_event: RequestEvent, _options?: ResolveOptions) => new Response('from the route'));

beforeEach(() => {
	state.env = {};
	state.useTestDb = false;
	state.dbError = undefined;
	state.dbCalls = 0;
	state.authLoads = 0;
	state.db = undefined;
	fetchMock.mockReset();
	vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('handle without a database (not dev, no DATABASE_URL)', () => {
	for (const [method, path] of [
		['POST', '/api/reading'],
		['GET', '/api/chart'],
		['GET', '/api/chart-picture'],
		['GET', '/api/peoplex'],
		['GET', '/api/people/x']
	] as const) {
		it(`${method} ${path} reaches resolve untouched, without loading Better Auth or calling the database`, async () => {
			const run = await loadHandle();
			const resolve = page();
			const event = fakeEvent(path, { method });
			const response = await run(event, resolve);
			expect(await response.text()).toBe('from the route');
			expect(resolve).toHaveBeenCalledTimes(1);
			expect(resolve.mock.calls[0][0].url.pathname).toBe(path);
			expect(event.locals).toEqual({});
			expect(state.dbCalls).toBe(0);
			expect(state.authLoads).toBe(0);
		});
	}

	// /api/peop%6Ce is /api/people to SvelteKit's router, so it must be gated like it.
	for (const path of ['/api/people', '/api/peop%6Ce', '/api/account/options', '/api/auth/get-session']) {
		it(`${path} answers 503 { error: 'unavailable' }`, async () => {
			const run = await loadHandle();
			const resolve = page();
			const response = await run(fakeEvent(path), resolve);
			expect(response.status).toBe(503);
			expect(await response.json()).toEqual({ error: 'unavailable' });
			expect(resolve).not.toHaveBeenCalled();
			expect(state.authLoads).toBe(1);
		});
	}

	it('with a secret but no database, /api/people still answers 503', async () => {
		state.env = { BETTER_AUTH_SECRET: 'a-test-secret-of-more-than-thirty-two-characters' };
		const run = await loadHandle();
		const response = await run(fakeEvent('/api/people'), page());
		expect(response.status).toBe(503);
		expect(state.dbCalls).toBe(1);
	});

	it('any other failure is not hidden as 503', async () => {
		state.env = { BETTER_AUTH_SECRET: 'a-test-secret-of-more-than-thirty-two-characters' };
		state.dbError = new Error('connection refused');
		const run = await loadHandle();
		await expect(run(fakeEvent('/api/people'), page())).rejects.toThrow('connection refused');
	});
});

describe('handle with a database', () => {
	beforeEach(() => {
		state.useTestDb = true;
		state.env = { BETTER_AUTH_SECRET: 'a-test-secret-of-more-than-thirty-two-characters' };
	});

	it('the send-code path answers 503 without mail (no RESEND_API_KEY outside dev)', async () => {
		const run = await loadHandle();
		const resolve = page();
		const response = await run(fakeEvent('/api/auth/email-otp/send-verification-otp', post({ email: EMAIL, type: 'sign-in' })), resolve);
		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({ error: 'unavailable' });
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('Better Auth answers on another host of the same deployment than the base URL', async () => {
		// The base URL is the branch address; the deployment's own address is another host.
		Object.assign(state.env, {
			VERCEL_ENV: 'preview',
			VERCEL_URL: 'natalview-abc123-someone.vercel.app',
			VERCEL_BRANCH_URL: 'natalview-git-branch-someone.vercel.app'
		});
		const run = await loadHandle();
		const resolve = page();
		const response = await run(fakeEvent('/api/auth/get-session', {}, 'natalview-abc123-someone.vercel.app'), resolve);
		expect(resolve).not.toHaveBeenCalled();
		expect(response.status).toBe(200);
		expect(await response.json()).toBeNull();
	});

	for (const path of ['/api/people', '/api/peop%6Ce']) {
		it(`${path} signed out reaches the route with locals.user = null`, async () => {
			const run = await loadHandle();
			const resolve = page();
			const event = fakeEvent(path);
			await run(event, resolve);
			expect(resolve).toHaveBeenCalledTimes(1);
			expect(event.locals.user).toBeNull();
		});
	}

	it('a switched-off code flow answers 404 through the hook', async () => {
		const run = await loadHandle();
		const response = await run(fakeEvent('/api/auth/email-otp/request-password-reset', post({ email: EMAIL })), page());
		expect(response.status).toBe(404);
	});

	it('a code mailed in the asked language signs in, and /api/people then knows the user', async () => {
		state.env.RESEND_API_KEY = 're_test';
		fetchMock.mockResolvedValue(new Response('{"id":"x"}', { status: 200 }));
		const run = await loadHandle();

		const sent = await run(
			fakeEvent('/api/auth/email-otp/send-verification-otp', post({ email: EMAIL, type: 'sign-in' }, { 'x-natal-lang': 'de' })),
			page()
		);
		expect(sent.status).toBe(200);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		const mail = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as { to: string[]; subject: string };
		expect(mail.to).toEqual([EMAIL]);
		const code = mail.subject.slice(0, 6);
		expect(code).toMatch(/^\d{6}$/);
		expect(mail.subject).not.toBe(`${code} is your NatalView code`);

		const signedIn = await run(fakeEvent('/api/auth/sign-in/email-otp', post({ email: EMAIL, otp: code })), page());
		expect(signedIn.status).toBe(200);
		const cookie = signedIn.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
		expect(cookie).toMatch(/session_token=/);

		const resolve = page();
		const event = fakeEvent('/api/people', { headers: { cookie } });
		await run(event, resolve);
		expect(resolve).toHaveBeenCalledTimes(1);
		expect(event.locals.user).toEqual({ id: expect.any(String), email: EMAIL });
	});
});

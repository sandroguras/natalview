import { betterAuth } from 'better-auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Production behaviour unless a test sets `state.dev`; the environment is whatever a test puts in `state.env`.
const state = vi.hoisted(() => ({ dev: false, env: {} as Record<string, string | undefined> }));

vi.mock('$app/environment', () => ({
	get dev() {
		return state.dev;
	},
	building: false,
	browser: false,
	version: 'test'
}));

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

// getAuth gets a fresh in-memory database instead of DATABASE_URL.
vi.mock('$lib/server/db/db', async (importOriginal) => {
	const real = await importOriginal<typeof import('$lib/server/db/db')>();
	const { createTestDb } = await import('$lib/server/db/testDb');
	return { ...real, getDb: () => createTestDb() };
});

import { createTestDb } from '$lib/server/db/testDb';
import { MailNotConfiguredError } from './mail';
import { authOptions } from './options';

const SECRET = 'a-test-secret-of-more-than-thirty-two-characters';
/** A key for sealed data (32 bytes): outside dev, sign-in only starts with one. */
const DATA_KEY = Buffer.alloc(32, 9).toString('base64');
const EMAIL = 'a@example.com';

type SendCode = (to: string, code: string) => Promise<void>;

/** Better Auth on a fresh in-memory database, with a fake mailer that keeps what it was given. */
async function setup(sendCode: SendCode = async () => {}) {
	const fake = vi.fn(sendCode);
	const db = await createTestDb();
	const auth = betterAuth(
		authOptions({ db, secret: SECRET, baseURL: 'http://localhost:5173', trustedOrigins: ['http://localhost:5173'], sendCode: fake })
	);
	return { auth, db, sendCode: fake };
}

/** Asks for a sign-in code and returns the code the fake mailer got. */
async function askForCode(auth: Awaited<ReturnType<typeof setup>>['auth'], sendCode: ReturnType<typeof vi.fn<SendCode>>) {
	await auth.api.sendVerificationOTP({ body: { email: EMAIL, type: 'sign-in' } });
	return sendCode.mock.calls.at(-1)![1];
}

/** A code that is not `code`. */
const other = (code: string) => (code === '000000' ? '111111' : '000000');

/** A fresh copy of auth.ts, so getAuth's memo starts empty for each environment. */
async function freshAuthModule() {
	vi.resetModules();
	return import('./auth');
}

beforeEach(() => {
	state.dev = false;
	state.env = {};
});

describe('sign-in with an emailed code', () => {
	it('sends a 6-digit code', async () => {
		const { auth, sendCode } = await setup();
		await auth.api.sendVerificationOTP({ body: { email: EMAIL, type: 'sign-in' } });
		expect(sendCode).toHaveBeenCalledTimes(1);
		expect(sendCode).toHaveBeenCalledWith(EMAIL, expect.stringMatching(/^\d{6}$/));
	});

	it('the code signs in and creates the user', async () => {
		const { auth, sendCode } = await setup();
		const code = await askForCode(auth, sendCode);
		const response = await auth.api.signInEmailOTP({ body: { email: EMAIL, otp: code }, asResponse: true });
		expect(response.status).toBe(200);
		expect(response.headers.get('set-cookie')).toMatch(/session_token=/);
		const body = (await response.json()) as { user: { id: string; email: string } };
		expect(body.user.email).toBe(EMAIL);
		expect(body.user.id).toBeTruthy();
	});

	it('two wrong codes, then the right one still signs in', async () => {
		const { auth, sendCode } = await setup();
		const code = await askForCode(auth, sendCode);
		for (let i = 0; i < 2; i++) {
			await expect(auth.api.signInEmailOTP({ body: { email: EMAIL, otp: other(code) } })).rejects.toMatchObject({
				body: { code: 'INVALID_OTP' }
			});
		}
		const signedIn = await auth.api.signInEmailOTP({ body: { email: EMAIL, otp: code } });
		expect(signedIn.user.email).toBe(EMAIL);
	});

	it('a wrong code three times locks the code', async () => {
		const { auth, sendCode } = await setup();
		const code = await askForCode(auth, sendCode);
		for (let i = 0; i < 3; i++) {
			await expect(auth.api.signInEmailOTP({ body: { email: EMAIL, otp: other(code) } })).rejects.toMatchObject({
				body: { code: 'INVALID_OTP' }
			});
		}
		await expect(auth.api.signInEmailOTP({ body: { email: EMAIL, otp: code } })).rejects.toMatchObject({
			body: { code: 'TOO_MANY_ATTEMPTS' }
		});
	});

	it('mails only sign-in codes: other kinds of code send nothing, even for an existing account', async () => {
		const { auth, sendCode } = await setup();
		const code = await askForCode(auth, sendCode);
		await auth.api.signInEmailOTP({ body: { email: EMAIL, otp: code } });
		sendCode.mockClear();
		for (const type of ['forget-password', 'email-verification'] as const) {
			await auth.api.sendVerificationOTP({ body: { email: EMAIL, type } });
		}
		expect(sendCode).not.toHaveBeenCalled();
	});

	it('the code is stored hashed, never as the code itself', async () => {
		const { auth, db, sendCode } = await setup();
		const code = await askForCode(auth, sendCode);
		const rows = await db.selectFrom('verification' as never).select('value' as never).execute();
		expect(rows).toHaveLength(1);
		expect(JSON.stringify(rows)).not.toContain(code);
	});

	for (const path of [
		'/email-otp/request-password-reset',
		'/forget-password/email-otp',
		'/email-otp/reset-password',
		'/email-otp/check-verification-otp',
		'/email-otp/verify-email',
		'/email-otp/request-email-change',
		'/email-otp/change-email'
	]) {
		it(`POST /api/auth${path} answers 404 (the site has no passwords and no other code flows)`, async () => {
			const { auth, sendCode } = await setup();
			const response = await auth.handler(
				new Request(`http://localhost:5173/api/auth${path}`, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ email: EMAIL, type: 'forget-password', otp: '123456', password: 'x'.repeat(12), newEmail: 'b@example.com' })
				})
			);
			expect(response.status).toBe(404);
			expect(sendCode).not.toHaveBeenCalled();
		});
	}

	it('the sign-in path itself is not switched off', async () => {
		const { auth } = await setup();
		const response = await auth.handler(
			new Request('http://localhost:5173/api/auth/sign-in/email-otp', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email: EMAIL, otp: '123456' })
			})
		);
		expect(response.status).toBe(400);
	});

	// Better Auth runs the mailer inside runInBackgroundOrAwait, which catches and logs a rejected send and still
	// answers success. So a missing mail setup is caught earlier: the hook checks it before Better Auth runs
	// (see hooks.server.test.ts, "the send-code path answers 503 without mail"). This test pins down Better Auth's
	// side, so a change in it shows up here.
	it('mail not configured: the send call settles (Better Auth logs it and answers success)', async () => {
		const { auth, sendCode } = await setup(async () => {
			throw new MailNotConfiguredError();
		});
		const silent = betterAuth({ ...auth.options, logger: { disabled: true } });
		await expect(silent.api.sendVerificationOTP({ body: { email: EMAIL, type: 'sign-in' } })).resolves.toEqual({ success: true });
		expect(sendCode).toHaveBeenCalledTimes(1);
	});

	it('a session read on a page view counts nothing, so no IP address is stored', async () => {
		const { auth, db } = await setup();
		const read = () => auth.handler(new Request('http://localhost:5173/api/auth/get-session', { headers: { 'x-real-ip': '203.0.113.7' } }));
		for (let i = 0; i < 3; i++) expect((await read()).status).toBe(200);
		expect(await db.selectFrom('rateLimit' as never).selectAll().execute()).toEqual([]);
	});

	it('sending a code is still counted per IP address (and so is stored)', async () => {
		const { auth, db } = await setup();
		const send = () =>
			auth.handler(
				new Request('http://localhost:5173/api/auth/email-otp/send-verification-otp', {
					method: 'POST',
					headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.7' },
					body: JSON.stringify({ email: EMAIL, type: 'sign-in' })
				})
			);
		expect((await send()).status).toBe(200);
		const rows = (await db.selectFrom('rateLimit' as never).selectAll().execute()) as { key: string }[];
		expect(rows.map((r) => r.key)).toEqual([expect.stringContaining('203.0.113.7')]);
	});

	it('deleting the user removes their people row', async () => {
		const { auth, db, sendCode } = await setup();
		const code = await askForCode(auth, sendCode);
		const { user } = await auth.api.signInEmailOTP({ body: { email: EMAIL, otp: code } });
		await db.insertInto('people').values({ user_id: user.id, data: 'sealed', version: 1, updated_at: new Date() }).execute();
		await db.deleteFrom('user' as never).where('id' as never, '=', user.id as never).execute();
		expect(await db.selectFrom('people').selectAll().execute()).toEqual([]);
	});
});

describe('deleting the account', () => {
	/** Signs in, then deletes the account through the session, with the given hook before it. */
	async function deleteWith(beforeDeleteUser: (user: { id: string }) => Promise<void>) {
		const fake = vi.fn<SendCode>(async () => {});
		const db = await createTestDb();
		const auth = betterAuth(
			authOptions({ db, secret: SECRET, baseURL: 'http://localhost:5173', trustedOrigins: ['http://localhost:5173'], sendCode: fake, beforeDeleteUser })
		);
		await auth.api.sendVerificationOTP({ body: { email: EMAIL, type: 'sign-in' } });
		const signIn = await auth.api.signInEmailOTP({ body: { email: EMAIL, otp: fake.mock.calls[0][1] }, returnHeaders: true });
		const headers = new Headers({ cookie: signIn.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') });
		const result = await auth.api.deleteUser({ headers, body: {} }).then(
			() => 'deleted',
			(e: { status?: string }) => e.status ?? 'error'
		);
		const users = await db.selectFrom('user' as never).selectAll().execute();
		return { result, users, userId: signIn.response.user.id };
	}

	it('runs the hook with the user before the row goes, and deletes', async () => {
		const seen = vi.fn(async (_user: { id: string }) => {});
		const { result, users, userId } = await deleteWith(seen);
		expect(result).toBe('deleted');
		expect(seen).toHaveBeenCalledWith(expect.objectContaining({ id: userId }));
		expect(users).toEqual([]);
	});

	it('a hook that throws stops the deletion: the user row stays, and the client sees a normal error', async () => {
		const { result, users } = await deleteWith(async () => {
			throw new Error('stripe is down');
		});
		expect(result).toBe('INTERNAL_SERVER_ERROR');
		expect(users).toHaveLength(1);
	});
});

describe('getAuth', () => {
	it('outside dev without BETTER_AUTH_SECRET throws AuthNotConfiguredError', async () => {
		const { getAuth, AuthNotConfiguredError } = await freshAuthModule();
		await expect(getAuth()).rejects.toBeInstanceOf(AuthNotConfiguredError);
	});

	it('outside dev with an empty BETTER_AUTH_SECRET throws AuthNotConfiguredError', async () => {
		state.env = { BETTER_AUTH_SECRET: '' };
		const { getAuth, AuthNotConfiguredError } = await freshAuthModule();
		await expect(getAuth()).rejects.toBeInstanceOf(AuthNotConfiguredError);
	});

	for (const [name, key] of [
		['without PEOPLE_DATA_KEY', undefined],
		['with a PEOPLE_DATA_KEY of 16 bytes', Buffer.alloc(16, 9).toString('base64')]
	] as const) {
		it(`outside dev ${name} throws a "not configured" error: no sign-in when saving can't work`, async () => {
			state.env = { BETTER_AUTH_SECRET: SECRET, PEOPLE_DATA_KEY: key };
			const { getAuth } = await freshAuthModule();
			const { isNotConfigured } = await import('../notConfigured');
			const error = await getAuth().then(
				() => null,
				(e: unknown) => e
			);
			expect(isNotConfigured(error)).toBe(true);
		});
	}

	it('in dev without a secret it starts, and trusts the local dev server on any port', async () => {
		state.dev = true;
		const { getAuth } = await freshAuthModule();
		const auth = await getAuth();
		const context = await auth.$context;
		expect(context.secret.length).toBeGreaterThanOrEqual(32);
		expect(context.isTrustedOrigin('http://localhost:5173')).toBe(true);
		expect(context.isTrustedOrigin('http://localhost:5197')).toBe(true);
		expect(context.isTrustedOrigin('https://natalview.com')).toBe(true);
		for (const o of ['http://localhost.evil.com:5173', 'http://evil.com:5197', 'https://localhost:5197', 'http://127.0.0.1:5197']) expect(context.isTrustedOrigin(o), o).toBe(false);
	});

	it('starts without loading billing (and the Stripe SDK), which the account deletion loads when it runs', async () => {
		state.dev = true;
		const loaded: string[] = [];
		const cancelled: string[] = [];
		vi.resetModules();
		// Each counted when it is loaded.
		vi.doMock('$lib/server/billing/handle', () => {
			loaded.push('handle');
			return { cancelBilling: async (_stripe: unknown, _db: unknown, userId: string) => void cancelled.push(userId) };
		});
		vi.doMock('$lib/server/billing/stripe', () => {
			loaded.push('stripe');
			return { getStripe: () => ({}) };
		});
		try {
			const { getAuth } = await import('./auth');
			const auth = await getAuth();
			expect(loaded).toEqual([]);
			await auth.options.user.deleteUser.beforeDelete({ id: 'u1' } as never);
			expect(loaded.sort()).toEqual(['handle', 'stripe']);
			expect(cancelled).toEqual(['u1']);
		} finally {
			vi.doUnmock('$lib/server/billing/handle');
			vi.doUnmock('$lib/server/billing/stripe');
		}
	});

	it('in dev, billing takes the same localhost origins as Better Auth', async () => {
		state.dev = true;
		const { trustedOrigins } = await freshAuthModule();
		const { isTrustedOrigin } = await import('./origins');
		expect(isTrustedOrigin(trustedOrigins(), 'http://localhost:5197')).toBe(true);
		expect(isTrustedOrigin(trustedOrigins(), 'http://localhost.evil.com:5197')).toBe(false);
	});

	const VERCEL = {
		VERCEL_URL: 'natalview-abc123-sandroguras.vercel.app',
		VERCEL_BRANCH_URL: 'natalview-git-feat-x-sandroguras.vercel.app',
		VERCEL_PROJECT_PRODUCTION_URL: 'natalview.com'
	};

	const CONFIGS: Record<string, { env: Record<string, string>; baseURL: string; trusted: Record<string, boolean> }> = {
		production: {
			env: { ...VERCEL, VERCEL_ENV: 'production' },
			baseURL: 'https://natalview.com',
			trusted: {
				'https://natalview.com': true,
				'https://natalview.com.evil.io': false,
				'https://evil.io': false,
				'https://natalview-abc123-sandroguras.vercel.app': false,
				'https://natalview-git-feat-x-sandroguras.vercel.app': false,
				'https://random-sandroguras.vercel.app': false,
				'http://localhost:5173': false,
				'http://localhost:5197': false
			}
		},
		preview: {
			env: { ...VERCEL, VERCEL_ENV: 'preview' },
			baseURL: 'https://natalview-git-feat-x-sandroguras.vercel.app',
			trusted: {
				'https://natalview.com': true,
				'https://natalview.com.evil.io': false,
				'https://natalview-abc123-sandroguras.vercel.app': true,
				'https://natalview-git-feat-x-sandroguras.vercel.app': true,
				'http://natalview-git-feat-x-sandroguras.vercel.app': false,
				'https://natalview-git-feat-x-sandroguras.vercel.app.evil.io': false,
				'https://random-sandroguras.vercel.app': false,
				'http://localhost:5173': false,
				'http://localhost:5197': false
			}
		}
	};

	for (const [name, config] of Object.entries(CONFIGS)) {
		it(`${name}: base URL and trusted origins`, async () => {
			state.env = { BETTER_AUTH_SECRET: SECRET, PEOPLE_DATA_KEY: DATA_KEY, ...config.env };
			const { getAuth } = await freshAuthModule();
			const auth = await getAuth();
			expect(auth.options.baseURL).toBe(config.baseURL);
			const context = await auth.$context;
			const trusted = Object.fromEntries(Object.keys(config.trusted).map((origin) => [origin, context.isTrustedOrigin(origin)]));
			expect(trusted).toEqual(config.trusted);
		});
	}

	it('BETTER_AUTH_URL wins as the base URL', async () => {
		state.env = { BETTER_AUTH_SECRET: SECRET, PEOPLE_DATA_KEY: DATA_KEY, ...VERCEL, VERCEL_ENV: 'production', BETTER_AUTH_URL: 'https://natalview.com' };
		const { getAuth } = await freshAuthModule();
		expect((await getAuth()).options.baseURL).toBe('https://natalview.com');
		state.env = { BETTER_AUTH_SECRET: SECRET, PEOPLE_DATA_KEY: DATA_KEY, ...VERCEL, VERCEL_ENV: 'preview', BETTER_AUTH_URL: 'https://example.test' };
		const fresh = await freshAuthModule();
		expect((await fresh.getAuth()).options.baseURL).toBe('https://example.test');
	});

	it('a preview without a branch address uses the deployment address', async () => {
		state.env = { BETTER_AUTH_SECRET: SECRET, PEOPLE_DATA_KEY: DATA_KEY, VERCEL_ENV: 'preview', VERCEL_URL: VERCEL.VERCEL_URL };
		const { getAuth } = await freshAuthModule();
		expect((await getAuth()).options.baseURL).toBe(`https://${VERCEL.VERCEL_URL}`);
	});

	// Better Auth skips its origin check when it runs under a test runner, so the shipped production settings are
	// used here with only that switched back on: what natalview.com really does with a cookie-carrying request.
	it('production refuses a cookie-carrying POST from another site, and takes it from natalview.com', async () => {
		state.env = { BETTER_AUTH_SECRET: SECRET, PEOPLE_DATA_KEY: DATA_KEY, ...VERCEL, VERCEL_ENV: 'production' };
		const { getAuth } = await freshAuthModule();
		const shipped = (await getAuth()).options;
		const auth = betterAuth({ ...shipped, advanced: { ...shipped.advanced, disableOriginCheck: false }, logger: { disabled: true } });
		const signOut = (origin: string) =>
			auth.handler(
				new Request('https://natalview.com/api/auth/sign-out', {
					method: 'POST',
					headers: { origin, cookie: '__Secure-better-auth.session_token=made-up.value', 'content-type': 'application/json' },
					body: '{}'
				})
			);
		for (const origin of ['https://evil.example', 'https://natalview.com.evil.example', 'http://natalview.com']) {
			const refused = await signOut(origin);
			expect(refused.status, origin).toBe(403);
			expect(((await refused.json()) as { code?: string }).code, origin).toBe('INVALID_ORIGIN');
		}
		expect((await signOut('https://natalview.com')).status).toBe(200);
	});
});

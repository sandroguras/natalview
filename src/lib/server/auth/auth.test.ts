import { betterAuth } from 'better-auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Production behaviour: not dev, and the environment is whatever a test puts in `state.env`.
const state = vi.hoisted(() => ({ env: {} as Record<string, string | undefined> }));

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

import { createTestDb } from '$lib/server/db/testDb';
import { AuthNotConfiguredError, getAuth } from './auth';
import { MailNotConfiguredError } from './mail';
import { authOptions } from './options';

const SECRET = 'a-test-secret-of-more-than-thirty-two-characters';
const EMAIL = 'a@example.com';

type SendCode = (to: string, code: string) => Promise<void>;

/** Better Auth on a fresh in-memory database, with a fake mailer that keeps what it was given. */
async function setup(sendCode: SendCode = async () => {}) {
	const fake = vi.fn(sendCode);
	const db = await createTestDb();
	const auth = betterAuth(authOptions({ db, secret: SECRET, baseURL: 'http://localhost:5173', sendCode: fake }));
	return { auth, db, sendCode: fake };
}

/** Asks for a sign-in code and returns the code the fake mailer got. */
async function askForCode(auth: Awaited<ReturnType<typeof setup>>['auth'], sendCode: ReturnType<typeof vi.fn<SendCode>>) {
	await auth.api.sendVerificationOTP({ body: { email: EMAIL, type: 'sign-in' } });
	return sendCode.mock.calls.at(-1)![1];
}

beforeEach(() => {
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

	it('a wrong code three times locks the code', async () => {
		const { auth, sendCode } = await setup();
		const code = await askForCode(auth, sendCode);
		const wrong = code === '000000' ? '111111' : '000000';
		for (let i = 0; i < 3; i++) {
			await expect(auth.api.signInEmailOTP({ body: { email: EMAIL, otp: wrong } })).rejects.toThrow();
		}
		await expect(auth.api.signInEmailOTP({ body: { email: EMAIL, otp: code } })).rejects.toThrow();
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

	it.todo('deleting the user removes their people row');
});

describe('getAuth', () => {
	it('outside dev without BETTER_AUTH_SECRET throws AuthNotConfiguredError', async () => {
		await expect(getAuth()).rejects.toBeInstanceOf(AuthNotConfiguredError);
	});

	it('outside dev with an empty BETTER_AUTH_SECRET throws AuthNotConfiguredError', async () => {
		state.env = { BETTER_AUTH_SECRET: '' };
		await expect(getAuth()).rejects.toBeInstanceOf(AuthNotConfiguredError);
	});
});

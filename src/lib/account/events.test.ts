// The account's analytics events: where a sign-in started, a code sent, a sign-in done (email or Google), sign-out and
// a deleted account. Never with an email address.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const vercelTrack = vi.fn();
vi.mock('@vercel/analytics', () => ({ track: (...a: unknown[]) => vercelTrack(...a) }));

const session = { data: null as unknown };
const sendOtp = vi.fn();
const emailOtp = vi.fn();
const deleteUser = vi.fn();
vi.mock('$lib/account/client', () => ({
	authClient: {
		getSession: vi.fn(async () => session),
		signIn: { emailOtp: (...a: unknown[]) => emailOtp(...a), social: vi.fn(async () => ({ data: {}, error: null })) },
		emailOtp: { sendVerificationOtp: (...a: unknown[]) => sendOtp(...a) },
		signOut: vi.fn(async () => ({ data: {}, error: null })),
		deleteUser: (...a: unknown[]) => deleteUser(...a)
	}
}));

const memory = () => {
	const m = new Map<string, string>();
	return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};
const reply = (status: number, body: unknown = {}) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

async function fresh(signedIn: boolean) {
	vi.resetModules();
	session.data = signedIn ? { user: { email: 'anna@example.com' }, session: {} } : null;
	const { account } = await import('./store.svelte');
	await account.load();
	vercelTrack.mockClear();
	return account;
}

/** What went to Vercel: event names with their props. */
const sent = () => vercelTrack.mock.calls.map(([name, props]) => [name, props]);

beforeEach(() => {
	vi.stubGlobal('localStorage', memory());
	vi.stubGlobal('sessionStorage', memory());
	vi.stubGlobal('window', { addEventListener: () => {}, location: { origin: 'https://x.test', pathname: '/', hash: '' } });
	vi.stubGlobal('location', { origin: 'https://x.test', pathname: '/', hash: '' });
	vi.stubGlobal('history', { replaceState: vi.fn() });
	vi.stubGlobal('fetch', vi.fn(async (url: string) => (url === '/api/account/options' ? reply(200, { google: true }) : reply(200, { people: [], version: 0 }))));
	vercelTrack.mockReset();
	sendOtp.mockReset().mockResolvedValue({ data: { success: true }, error: null });
	emailOtp.mockReset().mockResolvedValue({ data: {}, error: null });
	deleteUser.mockReset().mockResolvedValue({ data: {}, error: null });
});

describe('sign-in events', () => {
	it('names where the sheet was opened from', async () => {
		const account = await fresh(false);
		account.openSignIn('header');
		account.openSignIn('save', () => {});
		account.openSignIn('people');
		expect(sent()).toEqual([
			['sign_in_start', { via: 'header', lang: 'en' }],
			['sign_in_start', { via: 'save', lang: 'en' }],
			['sign_in_start', { via: 'people', lang: 'en' }]
		]);
	});

	it('counts a code sent and an email sign-in, never with the address', async () => {
		const account = await fresh(false);
		account.openSignIn('header');
		await account.sendCode('Anna@Example.com');
		await account.verify('123456');
		expect(sent().map(([name]) => name)).toEqual(['sign_in_start', 'sign_in_code_sent', 'sign_in_done']);
		expect(sent()[1]).toEqual(['sign_in_code_sent', { resend: '0', lang: 'en' }]);
		expect(sent()[2]).toEqual(['sign_in_done', { method: 'email', lang: 'en' }]);
		expect(JSON.stringify(vercelTrack.mock.calls)).not.toContain('@');
	});

	it('counts nothing for a code that wasn’t sent or a code that didn’t match', async () => {
		const account = await fresh(false);
		account.openSignIn('header');
		vercelTrack.mockClear();
		expect(await account.sendCode('nope')).toBe(false);
		sendOtp.mockResolvedValue({ data: null, error: { status: 429 } });
		expect(await account.sendCode('anna@example.com')).toBe(false);
		sendOtp.mockResolvedValue({ data: { success: true }, error: null });
		await account.sendCode('anna@example.com');
		vercelTrack.mockClear();
		emailOtp.mockResolvedValue({ data: null, error: { status: 400, code: 'INVALID_OTP' } });
		expect(await account.verify('000000')).toBe(false);
		expect(sent()).toEqual([]);
	});

	it('marks "Send a new code" as a resend', async () => {
		const account = await fresh(false);
		await account.sendCode('anna@example.com');
		await account.sendCode('anna@example.com', true);
		expect(sent()).toEqual([
			['sign_in_code_sent', { resend: '0', lang: 'en' }],
			['sign_in_code_sent', { resend: '1', lang: 'en' }]
		]);
	});

	/** A page load back from Google: the parked return (left for Google at `at`) and a session made at `made`. */
	async function back(at: number | undefined, made: number) {
		vi.resetModules();
		session.data = { user: { email: 'anna@example.com' }, session: { createdAt: new Date(made).toISOString() } };
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '', save: false, at }));
		const { account } = await import('./store.svelte');
		await account.load();
	}

	it('counts a return from Google that signed in, once', async () => {
		const left = Date.now() - 20_000;
		await back(left, left + 15_000);
		expect(sent()).toEqual([['sign_in_done', { method: 'google', lang: 'en' }]]);
	});

	it('allows for this browser\'s clock being a little ahead of the server\'s', async () => {
		const left = Date.now();
		await back(left, left - 60_000);
		expect(sent()).toEqual([['sign_in_done', { method: 'google', lang: 'en' }]]);
	});

	it('counts no Google sign-in for a session made well before leaving for Google, or with no time parked', async () => {
		const left = Date.now();
		await back(left, left - 3 * 60 * 60_000);
		await back(undefined, left);
		expect(sent()).toEqual([]);
	});

	it('an email sign-in ends a Google return parked earlier', async () => {
		const account = await fresh(false);
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '', save: false, at: Date.now() }));
		await account.sendCode('anna@example.com');
		await account.verify('123456');
		expect(sessionStorage.getItem('natal-signin-return')).toBeNull();
	});

	it('counts no Google sign-in on an ordinary page load with a session, or a return that didn’t sign in', async () => {
		vi.resetModules();
		session.data = { user: { email: 'anna@example.com' }, session: {} };
		await (await import('./store.svelte')).account.load();
		vi.resetModules();
		session.data = null;
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '#abc', save: true }));
		await (await import('./store.svelte')).account.load();
		expect(sent()).toEqual([]);
	});

	it('counts a sign-out and a deleted account, not a delete that needs a fresh sign-in', async () => {
		const out = await fresh(true);
		await out.signOut();
		expect(sent()).toEqual([['sign_out', { lang: 'en' }]]);

		const del = await fresh(true);
		deleteUser.mockResolvedValue({ data: null, error: { status: 400, code: 'SESSION_EXPIRED' } });
		expect(await del.deleteAccount()).toBe('sign-in-again');
		deleteUser.mockResolvedValue({ data: {}, error: null });
		expect(await del.deleteAccount()).toBe('done');
		expect(sent()).toEqual([['account_delete', { lang: 'en' }]]);
	});
});

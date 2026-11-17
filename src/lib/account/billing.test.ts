// The plan in the account store: loaded when signed in, cleared on sign-out, checkout and portal, the return from Stripe.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const vercelTrack = vi.fn();
vi.mock('@vercel/analytics', () => ({ track: (...a: unknown[]) => vercelTrack(...a) }));

const session = { data: null as unknown };
const social = vi.fn();
vi.mock('$lib/account/client', () => ({
	authClient: {
		getSession: vi.fn(async () => session),
		signIn: { emailOtp: vi.fn(async () => ({ data: {}, error: null })), social: (...a: unknown[]) => social(...a) },
		emailOtp: { sendVerificationOtp: vi.fn(async () => ({ data: {}, error: null })) },
		signOut: vi.fn(async () => ({ data: {}, error: null })),
		deleteUser: vi.fn(async () => ({ data: {}, error: null }))
	}
}));

const memory = () => {
	const m = new Map<string, string>();
	return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};
const reply = (status: number, body: unknown = {}) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
const ON = { active: true, until: '2026-12-17T00:00:00.000Z', renews: true };
const OFF = { active: false, until: null, renews: false };

let answers: Record<string, ReturnType<typeof reply>>;
let loc: { origin: string; pathname: string; search: string; hash: string; assign: ReturnType<typeof vi.fn> };
let replaceState: ReturnType<typeof vi.fn>;
let store: ReturnType<typeof memory>;

const calls = (url: string) => (fetch as ReturnType<typeof vi.fn>).mock.calls.filter(([u]) => u === url);

async function fresh(signedIn: boolean) {
	vi.resetModules();
	session.data = signedIn ? { user: { email: 'anna@example.com' }, session: { createdAt: new Date().toISOString() } } : null;
	const { account } = await import('./store.svelte');
	await account.load();
	await account.planRead;
	return account;
}

beforeEach(() => {
	store = memory();
	loc = { origin: 'https://x.test', pathname: '/', search: '', hash: '', assign: vi.fn() };
	replaceState = vi.fn();
	answers = {
		'/api/account/options': reply(200, { google: false }),
		'/api/billing/status': reply(200, OFF),
		'/api/billing/sync': reply(200, ON),
		'/api/billing/checkout': reply(200, { url: 'https://pay.test/c' }),
		'/api/billing/portal': reply(200, { url: 'https://pay.test/p' })
	};
	vi.stubGlobal('localStorage', memory());
	vi.stubGlobal('sessionStorage', store);
	vi.stubGlobal('window', { addEventListener: () => {}, location: loc });
	vi.stubGlobal('location', loc);
	vi.stubGlobal('history', { replaceState, state: null });
	vi.stubGlobal('fetch', vi.fn(async (url: string) => answers[url] ?? reply(404)));
	vercelTrack.mockReset();
	social.mockReset().mockResolvedValue({ data: {}, error: null });
});

describe('the plan state', () => {
	it('is read when the page loads signed in', async () => {
		answers['/api/billing/status'] = reply(200, ON);
		const account = await fresh(true);
		expect(account.plan).toEqual(ON);
	});
	it('stays unknown signed out, without asking', async () => {
		const account = await fresh(false);
		expect(account.plan).toBeNull();
		expect(calls('/api/billing/status')).toHaveLength(0);
	});
	it('is read after a sign-in and cleared on sign-out', async () => {
		answers['/api/billing/status'] = reply(200, ON);
		const account = await fresh(false);
		account.openSignIn('header');
		await account.sendCode('anna@example.com');
		await account.verify('123456');
		await account.planRead;
		expect(account.plan).toEqual(ON);
		await account.signOut();
		expect(account.plan).toBeNull();
	});
});

describe('checkout', () => {
	it('parks the own chart in the return address, then leaves for Stripe', async () => {
		const account = await fresh(true);
		const { onScreen } = await import('$lib/share/current.svelte');
		onScreen.mode = 'chart';
		onScreen.fragment = 'v1.abc';
		loc.pathname = '/vedic/';
		loc.search = '?x=1';
		const r = await account.checkout('reading');
		expect(r).toBe('redirected');
		const body = JSON.parse((calls('/api/billing/checkout')[0][1] as { body: string }).body);
		expect(body).toEqual({ returnTo: '/vedic/?x=1#v1.abc', locale: 'en' });
		expect(store.getItem('natal-own-chart')).toBe('v1.abc');
		expect(loc.assign).toHaveBeenCalledWith('https://pay.test/c');
		expect(vercelTrack).toHaveBeenCalledWith('checkout_start', { where: 'reading', lang: 'en' });
	});
	it('keeps a linked chart in the address as it is', async () => {
		const account = await fresh(true);
		loc.hash = '#linked';
		await account.checkout('account');
		const body = JSON.parse((calls('/api/billing/checkout')[0][1] as { body: string }).body);
		expect(body.returnTo).toBe('/#linked');
	});
	it('has_plan reloads the plan and does not leave', async () => {
		answers['/api/billing/checkout'] = reply(409, { error: 'has_plan' });
		const account = await fresh(true);
		answers['/api/billing/status'] = reply(200, ON);
		expect(await account.checkout('reading')).toBe('has_plan');
		expect(account.plan).toEqual(ON);
		expect(loc.assign).not.toHaveBeenCalled();
	});
	it('unavailable and failed do not leave', async () => {
		const account = await fresh(true);
		answers['/api/billing/checkout'] = reply(503, { error: 'unavailable' });
		expect(await account.checkout('reading')).toBe('unavailable');
		answers['/api/billing/checkout'] = reply(500);
		expect(await account.checkout('reading')).toBe('failed');
		expect(loc.assign).not.toHaveBeenCalled();
	});
});

describe('portal', () => {
	it('leaves for the portal', async () => {
		const account = await fresh(true);
		expect(await account.portal()).toBe('redirected');
		expect(loc.assign).toHaveBeenCalledWith('https://pay.test/p');
		expect(vercelTrack).toHaveBeenCalledWith('portal_open', { lang: 'en' });
	});
	it('says when it cannot', async () => {
		const account = await fresh(true);
		answers['/api/billing/portal'] = reply(503, { error: 'unavailable' });
		expect(await account.portal()).toBe('unavailable');
		answers['/api/billing/portal'] = reply(404, { error: 'no_customer' });
		expect(await account.portal()).toBe('failed');
	});
});

describe('the return from Stripe', () => {
	it('?checkout=done syncs once, goes from the address with the hash kept, and says the plan is on', async () => {
		loc.search = '?checkout=done&x=1';
		loc.hash = '#abc';
		loc.pathname = '/vedic/';
		const account = await fresh(true);
		expect(calls('/api/billing/sync')).toHaveLength(1);
		expect(replaceState).toHaveBeenCalledWith(null, '', '/vedic/?x=1#abc');
		expect(account.plan).toEqual(ON);
		expect(account.notice).toBe('plan_on');
		expect(vercelTrack).toHaveBeenCalledWith('checkout_done', { lang: 'en' });
	});
	it('?checkout=done without an active plan says nothing', async () => {
		loc.search = '?checkout=done';
		answers['/api/billing/sync'] = reply(200, OFF);
		const account = await fresh(true);
		expect(account.notice).toBeNull();
		expect(vercelTrack).not.toHaveBeenCalledWith('checkout_done', expect.anything());
	});
	it('?portal=back syncs without a notice', async () => {
		loc.search = '?portal=back';
		const account = await fresh(true);
		expect(calls('/api/billing/sync')).toHaveLength(1);
		expect(account.notice).toBeNull();
		expect(replaceState).toHaveBeenCalledWith(null, '', '/');
	});
	it('?checkout=cancel is only removed', async () => {
		loc.search = '?checkout=cancel';
		loc.hash = '#abc';
		await fresh(true);
		expect(calls('/api/billing/sync')).toHaveLength(0);
		expect(replaceState).toHaveBeenCalledWith(null, '', '/#abc');
	});
	it('a notice can be dismissed', async () => {
		loc.search = '?checkout=done';
		const account = await fresh(true);
		account.notice = null;
		expect(account.notice).toBeNull();
	});
});

describe('Google sign-in from the plan offer', () => {
	const RETURN = 'natal-signin-return';
	it('parks the kind of what waits, not a save', async () => {
		const account = await fresh(false);
		loc.hash = '#abc';
		account.openSignIn('plan', () => {}, null, { kind: 'checkout', where: 'reading' });
		await account.google();
		const parked = JSON.parse(store.getItem(RETURN)!);
		expect(parked).toMatchObject({ hash: '#abc', after: 'checkout', where: 'reading' });
		expect(parked.save).toBeUndefined();
	});
	it('a save parks as a save', async () => {
		const account = await fresh(false);
		loc.hash = '#abc';
		account.openSignIn('save', () => {});
		await account.google();
		expect(JSON.parse(store.getItem(RETURN)!)).toMatchObject({ after: 'save' });
	});
	it('the return goes on to Checkout once, and opens no save', async () => {
		// The browser has put the parked `#` part back into the address by the time Checkout starts.
		loc.hash = '#abc';
		store.setItem(RETURN, JSON.stringify({ hash: '#abc', after: 'checkout', where: 'short_end', at: Date.now() }));
		const account = await fresh(true);
		await vi.waitFor(() => expect(loc.assign).toHaveBeenCalledWith('https://pay.test/c'));
		expect(account.resumeSave).toBe(false);
		expect(calls('/api/billing/checkout')).toHaveLength(1);
		expect(JSON.parse((calls('/api/billing/checkout')[0][1] as { body: string }).body).returnTo).toBe('/#abc');
		expect(vercelTrack).toHaveBeenCalledWith('checkout_start', { where: 'short_end', lang: 'en' });
	});
	it('an earlier version\'s `save: true` still resumes a save', async () => {
		store.setItem(RETURN, JSON.stringify({ hash: '#abc', save: true, at: Date.now() }));
		const account = await fresh(true);
		expect(account.resumeSave).toBe(true);
		expect(calls('/api/billing/checkout')).toHaveLength(0);
	});
	it('a failed or cancelled return goes on with nothing', async () => {
		loc.search = '?error=access_denied';
		store.setItem(RETURN, JSON.stringify({ hash: '#abc', after: 'checkout', where: 'reading', at: Date.now() }));
		const account = await fresh(true);
		expect(calls('/api/billing/checkout')).toHaveLength(0);
		expect(loc.assign).not.toHaveBeenCalled();
		expect(account.resumeSave).toBe(false);
	});
	it('a return without a session made for it does not go to Checkout', async () => {
		store.setItem(RETURN, JSON.stringify({ hash: '', after: 'checkout', where: 'reading', at: Date.now() + 3600_000 }));
		await fresh(true);
		expect(calls('/api/billing/checkout')).toHaveLength(0);
	});
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import type { BirthFormValue } from '$lib/form/types';
import { PEOPLE_KEY, type Person } from './people';

const session = { data: null as unknown };
const emailOtp = vi.fn();
const social = vi.fn(async (..._a: unknown[]) => ({ data: {}, error: null }));
vi.mock('$lib/account/client', () => ({
	authClient: {
		getSession: vi.fn(async () => session),
		signIn: { emailOtp: (...a: unknown[]) => emailOtp(...a), social: (...a: unknown[]) => social(...a) },
		emailOtp: { sendVerificationOtp: vi.fn(async () => ({ data: { success: true }, error: null })) },
		signOut: vi.fn(async () => ({ data: {}, error: null })),
		deleteUser: vi.fn()
	}
}));

const memory = () => {
	const m = new Map<string, string>();
	return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
};
const place = { id: 1, label: 'Lisbon, Portugal', lat: 38.71667, lon: -9.13333, tz: 'Europe/Lisbon' };
const form = (date: string): BirthFormValue => ({ date, time: '07:40', place, settings: { ...DEFAULT_SETTINGS } });
const person = (id: string, name: string, date: string): Person => ({ id, name, me: false, form: form(date), signs: { sun: 1, moon: 2, asc: null } });
const reply = (status: number, body: unknown = {}) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

let local: ReturnType<typeof memory>;
let fetchMock: ReturnType<typeof vi.fn>;
let queue: unknown[] = [];
let fallback: unknown = reply(200, {});

async function fresh(signedIn: boolean) {
	vi.resetModules();
	session.data = signedIn ? { user: { email: 'anna@example.com' }, session: {} } : null;
	const { people } = await import('./store.svelte');
	const { account } = await import('$lib/account/store.svelte');
	return { people, account };
}

beforeEach(() => {
	local = memory();
	vi.stubGlobal('localStorage', local);
	vi.stubGlobal('sessionStorage', memory());
	vi.stubGlobal('window', { addEventListener: () => {}, location: { origin: 'https://x.test', pathname: '/', hash: '' } });
	vi.stubGlobal('location', { origin: 'https://x.test', pathname: '/', hash: '' });
	vi.stubGlobal('history', { replaceState: vi.fn() });
	queue = [];
	fallback = reply(200, {});
	fetchMock = vi.fn(async (url: string) => (url === '/api/account/options' ? reply(200, { google: false }) : (queue.shift() ?? fallback)));
	vi.stubGlobal('fetch', fetchMock);
	emailOtp.mockReset();
	social.mockClear();
});

const stored = [person('a', 'Ann', '1990-01-01'), person('b', 'Bo', '1991-02-02')];

describe('people in an account', () => {
	it('an add that gets 409 ends with the server list and version', async () => {
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		expect(people.list).toHaveLength(2);
		const theirs = [person('z', 'Zed', '1985-05-05')];
		queue.push(reply(409, { people: theirs, version: 7 }));
		const id = people.add({ name: 'New', me: false, form: form('2000-03-03'), signs: stored[0].signs });
		expect(id).toBeTruthy();
		expect(people.list).toHaveLength(3);
		await people.synced;
		expect(people.list).toEqual(theirs);
		expect(people.version).toBe(7);
		expect(people.failed).toBe(false);
	});

	it('an add that gets 500 puts the old list back and sets failed', async () => {
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		queue.push(reply(500));
		people.add({ name: 'New', me: false, form: form('2000-03-03'), signs: stored[0].signs });
		await people.synced;
		expect(people.list).toEqual(stored);
		expect(people.version).toBe(3);
		expect(people.failed).toBe(true);
	});

	it('sends the version with the list on a good add', async () => {
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		queue.push(reply(200, { version: 4 }));
		people.add({ name: 'New', me: false, form: form('2000-03-03'), signs: stored[0].signs });
		await people.synced;
		const [url, init] = fetchMock.mock.calls.find((c) => c[1]?.method === 'PUT')!;
		expect(url).toBe('/api/people');
		expect(init.method).toBe('PUT');
		expect(JSON.parse(init.body).version).toBe(3);
		expect(people.version).toBe(4);
	});

	it('merges the browser people on load and removes the browser copy on 200', async () => {
		const { people } = await fresh(true);
		local.setItem(PEOPLE_KEY, JSON.stringify({ v: 1, people: [person('l1', 'Lo', '1980-01-01'), person('l2', 'Li', '1981-01-01')] }));
		queue.push(reply(200, { people: stored, version: 3 }));
		queue.push(reply(200, { version: 4 }));
		await people.load();
		expect(people.list).toHaveLength(4);
		expect(local.m.has(PEOPLE_KEY)).toBe(false);
		expect(people.mode).toBe('account');
	});

	it('keeps the browser copy when the merge write fails', async () => {
		const { people } = await fresh(true);
		local.setItem(PEOPLE_KEY, JSON.stringify({ v: 1, people: [person('l1', 'Lo', '1980-01-01'), person('l2', 'Li', '1981-01-01')] }));
		queue.push(reply(200, { people: stored, version: 3 }));
		queue.push(reply(500));
		await people.load();
		expect(local.m.has(PEOPLE_KEY)).toBe(true);
	});

	it('signed out keeps working from the browser', async () => {
		const { people } = await fresh(false);
		local.setItem(PEOPLE_KEY, JSON.stringify({ v: 1, people: [person('l1', 'Lo', '1980-01-01')] }));
		await people.load();
		expect(people.mode).toBe('local');
		expect(people.list).toHaveLength(1);
		expect(fetchMock).not.toHaveBeenCalledWith('/api/people', expect.anything());
	});
});

describe('overlapping edits and sign-out', () => {
	const sg = stored[0].signs;
	async function signedIn() {
		const t = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await t.people.load();
		return t;
	}

	it('two quick edits where the first write fails end at the confirmed list', async () => {
		const { people } = await signedIn();
		queue.push(reply(500));
		people.add({ name: 'One', me: false, form: form('2000-01-01'), signs: sg });
		people.add({ name: 'Two', me: false, form: form('2001-01-01'), signs: sg });
		await people.synced;
		expect(people.list).toEqual(stored);
		expect(people.failed).toBe(true);
		expect(people.version).toBe(3);
	});

	it('two quick edits that both work: the second write carries the first one\'s version', async () => {
		const { people } = await signedIn();
		queue.push(reply(200, { version: 4 }), reply(200, { version: 5 }));
		people.add({ name: 'One', me: false, form: form('2000-01-01'), signs: sg });
		people.add({ name: 'Two', me: false, form: form('2001-01-01'), signs: sg });
		await people.synced;
		const puts = fetchMock.mock.calls.filter((c) => c[1]?.method === 'PUT').map((c) => JSON.parse(c[1].body));
		expect(puts.map((b) => b.version)).toEqual([3, 4]);
		expect(puts[1].people).toHaveLength(4);
		expect(people.list).toHaveLength(4);
		expect(people.version).toBe(5);
	});

	it('a late reply after sign-out changes nothing', async () => {
		const { people, account } = await signedIn();
		local.setItem(PEOPLE_KEY, JSON.stringify({ v: 1, people: [person('l1', 'Lo', '1980-01-01')] }));
		let release: (v: unknown) => void = () => {};
		queue.push(new Promise((r) => (release = r)));
		people.add({ name: 'One', me: false, form: form('2000-01-01'), signs: sg });
		await account.signOut();
		expect(people.mode).toBe('local');
		expect(people.list.map((p) => p.name)).toEqual(['Lo']);
		release(reply(409, { people: stored, version: 9 }));
		await people.synced;
		expect(people.list.map((p) => p.name)).toEqual(['Lo']);
		expect(local.getItem(PEOPLE_KEY)).toContain('Lo');
	});

	it('a failed read while signed in refuses writes and leaves the browser key alone', async () => {
		const { people } = await fresh(true);
		const key = JSON.stringify({ v: 1, people: [person('l1', 'Lo', '1980-01-01')] });
		local.setItem(PEOPLE_KEY, key);
		queue.push(reply(503));
		await people.load();
		expect(people.ready).toBe(true);
		expect(people.mode).toBe('account');
		expect(people.add({ name: 'One', me: false, form: form('2000-01-01'), signs: sg })).toBeNull();
		expect(people.failed).toBe(true);
		expect(local.getItem(PEOPLE_KEY)).toBe(key);
	});

	it('an invalid 409 body is a failure, not a new version', async () => {
		const { people } = await signedIn();
		queue.push(reply(409, { nope: 1 }));
		people.add({ name: 'One', me: false, form: form('2000-01-01'), signs: sg });
		await people.synced;
		expect(people.list).toEqual(stored);
		expect(people.failed).toBe(true);
		expect(people.version).toBe(3);
	});
});

describe('signing in', () => {
	it('sends Google a callback without the # part', async () => {
		const { account } = await fresh(false);
		await account.load();
		vi.stubGlobal('location', { origin: 'https://x.test', pathname: '/vedic/', hash: '#secret' });
		await account.google();
		expect(social).toHaveBeenCalledWith({ provider: 'google', callbackURL: 'https://x.test/vedic/' });
		expect(sessionStorage.getItem('natal-signin-return')).toContain('#secret');
	});

	it('runs the pending save after the account list has loaded', async () => {
		const { people, account } = await fresh(false);
		await people.load();
		let saved: string | null = null;
		account.openSignIn('save', () => {
			saved = people.add({ name: 'New', me: false, form: form('2000-03-03'), signs: stored[0].signs });
		});
		await account.sendCode('anna@example.com');
		emailOtp.mockResolvedValue({ data: {}, error: null });
		queue.push(reply(200, { people: stored, version: 3 }), reply(200, { version: 4 }));
		await account.verify('123456');
		expect(people.mode).toBe('account');
		expect(saved).toBeTruthy();
		await people.synced;
		expect(people.list.some((p) => p.id === saved)).toBe(true);
		expect(people.list).toHaveLength(3);
		expect(local.m.has(PEOPLE_KEY)).toBe(false);
	});

	it('runs the pending step once after a good code', async () => {
		const { account } = await fresh(false);
		await account.load();
		const then = vi.fn();
		account.openSignIn('save', then);
		emailOtp.mockResolvedValue({ data: { user: { email: 'anna@example.com' } }, error: null });
		fallback = reply(200, { people: [], version: 0 });
		expect(await account.sendCode(' Anna@Example.com ')).toBe(true);
		expect(account.sheet.step).toBe('code');
		expect(await account.verify('123 456')).toBe(true);
		expect(emailOtp).toHaveBeenCalledWith({ email: 'anna@example.com', otp: '123456' });
		expect(then).toHaveBeenCalledTimes(1);
		expect(account.status).toBe('in');
		expect(account.sheet.open).toBe(false);
	});

	it('maps a wrong code to the code error and runs nothing', async () => {
		const { account } = await fresh(false);
		await account.load();
		const then = vi.fn();
		account.openSignIn('save', then);
		await account.sendCode('anna@example.com');
		emailOtp.mockResolvedValue({ data: null, error: { status: 400, code: 'INVALID_OTP' } });
		expect(await account.verify('000000')).toBe(false);
		expect(account.sheet.error).toBe('code');
		expect(then).not.toHaveBeenCalled();
	});

	it('rejects a bad email without calling the server', async () => {
		const { account } = await fresh(false);
		await account.load();
		expect(await account.sendCode('nope')).toBe(false);
		expect(account.sheet.error).toBe('email');
	});

	it('puts the hash back and resumes the save after a Google return', async () => {
		vi.resetModules();
		session.data = { user: { email: 'a@b.co' }, session: {} };
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '#abc', save: true }));
		fetchMock.mockImplementation(async () => reply(200, { google: true }));
		const { account } = await import('$lib/account/store.svelte');
		await account.load();
		expect(history.replaceState).toHaveBeenCalledWith(undefined, '', '/#abc');
		expect(sessionStorage.getItem('natal-signin-return')).toBeNull();
		expect(account.resumeSave).toBe(true);
		expect(account.googleAvailable).toBe(true);
	});
});

describe('what the sheets read', () => {
	it('says when the account list is here: after a good read, not after a failed one or a sign-out', async () => {
		const out = await fresh(false);
		await out.people.load();
		expect(out.people.loaded).toBe(false);

		const bad = await fresh(true);
		queue.push(reply(503));
		await bad.people.load();
		expect(bad.people.loaded).toBe(false);

		const good = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await good.people.load();
		expect(good.people.loaded).toBe(true);
		await good.account.signOut();
		expect(good.people.loaded).toBe(false);
	});

	it('puts the hash back before the first wait, so the page finds its chart', async () => {
		vi.resetModules();
		session.data = { user: { email: 'a@b.co' }, session: {} };
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '#abc', save: true }));
		const { account } = await import('$lib/account/store.svelte');
		const loading = account.load();
		expect(history.replaceState).toHaveBeenCalledWith(undefined, '', '/#abc');
		expect(account.resumeSave).toBe(false);
		await loading;
		expect(account.resumeSave).toBe(true);
	});

	it('a save waits only for a chart that came back: no # part, no form on a later chart', async () => {
		vi.resetModules();
		session.data = { user: { email: 'a@b.co' }, session: {} };
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '', save: true }));
		const { account } = await import('$lib/account/store.svelte');
		await account.load();
		expect(history.replaceState).not.toHaveBeenCalled();
		expect(account.resumeSave).toBe(false);
	});

	it('keeps why the sheet opened: a waiting save, a fresh sign-in before a delete, or nothing', async () => {
		const { account } = await fresh(false);
		account.openSignIn('save', () => {});
		expect(account.why).toBe('save');
		account.openSignIn('people', undefined, 'again');
		expect(account.why).toBe('again');
		account.openSignIn('header');
		expect(account.why).toBeNull();
	});

	it('signing in again as someone else loads their own list', async () => {
		const { people, account } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		account.openSignIn('people', undefined, 'again');
		await account.sendCode('other@example.com');
		emailOtp.mockResolvedValue({ data: {}, error: null });
		queue.push(reply(200, { people: [], version: 1 }));
		expect(await account.verify('123456')).toBe(true);
		expect(account.email).toBe('other@example.com');
		expect(people.list).toEqual([]);
		expect(people.version).toBe(1);
	});

	it('signing in again as the same person keeps the list as it is', async () => {
		const { people, account } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		const reads = () => fetchMock.mock.calls.filter((c) => c[0] === '/api/people' && !c[1]).length;
		const before = reads();
		account.openSignIn('people', undefined, 'again');
		await account.sendCode('Anna@example.com');
		emailOtp.mockResolvedValue({ data: {}, error: null });
		expect(await account.verify('123456')).toBe(true);
		expect(reads()).toBe(before);
		expect(people.list).toEqual(stored);
	});
});

describe('fix round 1', () => {
	async function google(hash: string, fragment: string | null, save: boolean) {
		const { account } = await fresh(false);
		const { onScreen } = await import('$lib/share/current.svelte');
		await account.load();
		onScreen.mode = fragment ? 'chart' : 'form';
		onScreen.fragment = fragment;
		vi.stubGlobal('location', { origin: 'https://x.test', pathname: '/', hash });
		if (save) account.openSignIn('save', () => {});
		else account.openSignIn('header');
		const before = Date.now();
		await account.google();
		const { at, ...parked } = JSON.parse(sessionStorage.getItem('natal-signin-return') ?? 'null') as { hash: string; save: boolean; at: number };
		// When the visitor left for Google, so the return counts only for a session made after it.
		expect(at).toBeGreaterThanOrEqual(before);
		return parked;
	}

	it('Google with a save for the visitor\'s own chart parks its short link, marked as theirs', async () => {
		expect(await google('', '1990-03-10_0915_lisbon-2267057', true)).toEqual({ hash: '#1990-03-10_0915_lisbon-2267057', save: true });
		expect(sessionStorage.getItem('natal-own-chart')).toBe('1990-03-10_0915_lisbon-2267057');
	});

	it('Google with a save for a linked chart keeps its address and marks nothing', async () => {
		expect(await google('#shared-link', 'shared-link', true)).toEqual({ hash: '#shared-link', save: true });
		expect(sessionStorage.getItem('natal-own-chart')).toBeNull();
	});

	it('Google without a save parks no chart', async () => {
		expect(await google('', '1990-03-10_0915_lisbon-2267057', false)).toEqual({ hash: '', save: false });
		expect(sessionStorage.getItem('natal-own-chart')).toBeNull();
	});

	it('a save waiting from a Google return is dropped on sign-out', async () => {
		vi.resetModules();
		session.data = { user: { email: 'a@b.co' }, session: {} };
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '#abc', save: true }));
		const { account } = await import('$lib/account/store.svelte');
		await account.load();
		expect(account.resumeSave).toBe(true);
		await account.signOut();
		expect(account.resumeSave).toBe(false);
	});

	it('a failed list read says so and drops a waiting save', async () => {
		vi.resetModules();
		session.data = { user: { email: 'a@b.co' }, session: {} };
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '#abc', save: true }));
		const { people } = await import('./store.svelte');
		const { account } = await import('$lib/account/store.svelte');
		queue.push(reply(503));
		await people.load();
		expect(people.listFailed).toBe(true);
		expect(people.loaded).toBe(false);
		expect(account.resumeSave).toBe(false);
	});

	it('a good list read is not a failure', async () => {
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		expect(people.listFailed).toBe(false);
	});
});

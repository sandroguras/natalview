import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import type { BirthFormValue } from '$lib/form/types';
import { PEOPLE_KEY, type Person } from './people';

const session = { data: null as unknown };
const emailOtp = vi.fn();
const social = vi.fn(async (..._a: unknown[]) => ({ data: {}, error: null }));
const signOut = vi.fn(async (): Promise<unknown> => ({ data: {}, error: null }));
vi.mock('$lib/account/client', () => ({
	authClient: {
		getSession: vi.fn(async () => session),
		signIn: { emailOtp: (...a: unknown[]) => emailOtp(...a), social: (...a: unknown[]) => social(...a) },
		emailOtp: { sendVerificationOtp: vi.fn(async () => ({ data: { success: true }, error: null })) },
		signOut: () => signOut(),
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
	fetchMock = vi.fn(async (url: string) => (url === '/api/account/options' ? reply(200, { google: false }) : url.startsWith('/api/billing/') ? reply(401) : (queue.shift() ?? fallback)));
	vi.stubGlobal('fetch', fetchMock);
	emailOtp.mockReset();
	social.mockClear();
	signOut.mockReset().mockResolvedValue({ data: {}, error: null });
});

/** The bodies of the writes sent so far. */
const puts = () => fetchMock.mock.calls.filter((c) => c[1]?.method === 'PUT').map((c) => JSON.parse(c[1].body) as { people: Person[]; version: number });

const stored = [person('a', 'Ann', '1990-01-01'), person('b', 'Bo', '1991-02-02')];

describe('people in an account', () => {
	it('two devices: the phone saved Tanya, the desktop saves Max on the older list; both end up in the list', async () => {
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		expect(people.list).toHaveLength(2);
		const phone = [...stored, person('t', 'Tanya', '1985-05-05')];
		queue.push(reply(409, { people: phone, version: 4 }), reply(200, { version: 5 }));
		const id = people.add({ name: 'Max', me: false, form: form('2000-03-03'), signs: stored[0].signs });
		expect(id).toBeTruthy();
		expect(people.list.map((p) => p.name)).toEqual(['Ann', 'Bo', 'Max']);
		await people.synced;
		expect(people.list.map((p) => p.name)).toEqual(['Ann', 'Bo', 'Tanya', 'Max']);
		expect(people.list.find((p) => p.name === 'Max')?.id).toBe(id);
		expect(people.version).toBe(5);
		expect(people.failed).toBe(false);
		// The second write is the change made again on the phone's list, at its version.
		expect(puts().map((b) => b.version)).toEqual([3, 4]);
		expect(puts()[1].people.map((p) => p.name)).toEqual(['Ann', 'Bo', 'Tanya', 'Max']);
	});

	it('changes made while a write is on its way are made again too, and keep their ids', async () => {
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		let release: (v: unknown) => void = () => {};
		queue.push(new Promise((r) => (release = r)), reply(200, { version: 6 }));
		const id = people.add({ name: 'Max', me: false, form: form('2000-03-03'), signs: stored[0].signs })!;
		people.rename(id, 'Maxim');
		people.forget('a');
		release(reply(409, { people: [...stored, person('t', 'Tanya', '1985-05-05')], version: 5 }));
		await people.synced;
		expect(people.list.map((p) => p.name)).toEqual(['Bo', 'Tanya', 'Maxim']);
		expect(people.version).toBe(6);
		expect(puts()).toHaveLength(2);
	});

	it('still conflicting after three replays: the server list stays and the save says it failed', async () => {
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		const theirs = (v: number) => reply(409, { people: [person('z', `Zed${v}`, '1985-05-05')], version: v });
		queue.push(theirs(4), theirs(5), theirs(6), theirs(7));
		people.add({ name: 'Max', me: false, form: form('2000-03-03'), signs: stored[0].signs });
		await people.synced;
		expect(puts()).toHaveLength(4);
		expect(people.list.map((p) => p.name)).toEqual(['Zed7']);
		expect(people.version).toBe(7);
		expect(people.failed).toBe(true);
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

	it('the browser people merged on sign-in survive a 409: merged again on the newer list', async () => {
		const { people } = await fresh(true);
		local.setItem(PEOPLE_KEY, JSON.stringify({ v: 1, people: [person('l1', 'Lo', '1980-01-01')] }));
		const phone = [...stored, person('t', 'Tanya', '1985-05-05')];
		queue.push(reply(200, { people: stored, version: 3 }), reply(409, { people: phone, version: 4 }), reply(200, { version: 5 }));
		await people.load();
		expect(people.list.map((p) => p.name)).toEqual(['Ann', 'Bo', 'Tanya', 'Lo']);
		expect(people.list.find((p) => p.name === 'Lo')?.id).toBe('l1');
		expect(people.version).toBe(5);
		expect(local.m.has(PEOPLE_KEY)).toBe(false);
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
		// A cancelled or failed Google sign-in comes back to the same page, not to Better Auth's error page.
		expect(social).toHaveBeenCalledWith({ provider: 'google', callbackURL: 'https://x.test/vedic/', errorCallbackURL: 'https://x.test/vedic/' });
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
		await account.optionsRead;
		expect(account.googleAvailable).toBe(true);
	});

	it('back from a cancelled Google sign-in: the chart comes back, the error leaves the address, nothing opens', async () => {
		vi.resetModules();
		session.data = null;
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '#abc', save: true, at: Date.now() }));
		vi.stubGlobal('location', { origin: 'https://x.test', pathname: '/vedic/', search: '?error=access_denied&error_description=x', hash: '' });
		const { account } = await import('$lib/account/store.svelte');
		await account.load();
		expect(history.replaceState).toHaveBeenCalledWith(undefined, '', '/vedic/#abc');
		expect(account.status).toBe('out');
		expect(account.resumeSave).toBe(false);
		expect(account.sheet.open).toBe(false);
	});

	it('the same with no chart parked: only the error leaves the address', async () => {
		vi.resetModules();
		session.data = null;
		sessionStorage.setItem('natal-signin-return', JSON.stringify({ hash: '', save: false, at: Date.now() }));
		vi.stubGlobal('location', { origin: 'https://x.test', pathname: '/', search: '?error=access_denied', hash: '' });
		const { account } = await import('$lib/account/store.svelte');
		await account.load();
		expect(history.replaceState).toHaveBeenCalledWith(undefined, '', '/');
		expect(account.sheet.open).toBe(false);
	});

	it('the signed-in state never waits for the sign-in options', async () => {
		vi.resetModules();
		session.data = { user: { email: 'a@b.co' }, session: {} };
		fetchMock.mockImplementation((url: string) => (url === '/api/account/options' ? new Promise(() => {}) : Promise.resolve(reply(200, { people: [], version: 0 }))));
		const { account } = await import('$lib/account/store.svelte');
		await account.load();
		expect(account.status).toBe('in');
		expect(account.googleAvailable).toBe(false);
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
		const { at, ...parked } = JSON.parse(sessionStorage.getItem('natal-signin-return') ?? 'null') as { hash: string; own: boolean; after: string | null; at: number };
		// When the visitor left for Google, so the return counts only for a session made after it.
		expect(at).toBeGreaterThanOrEqual(before);
		return parked;
	}

	it('Google with a save for the visitor\'s own chart parks its short link, marked as theirs', async () => {
		expect(await google('', '1990-03-10_0915_lisbon-2267057', true)).toEqual({ hash: '#1990-03-10_0915_lisbon-2267057', own: true, after: 'save' });
		expect(sessionStorage.getItem('natal-own-chart')).toBe('1990-03-10_0915_lisbon-2267057');
	});

	it('Google with a save for a linked chart keeps its address and marks nothing', async () => {
		expect(await google('#shared-link', 'shared-link', true)).toEqual({ hash: '#shared-link', own: false, after: 'save' });
		expect(sessionStorage.getItem('natal-own-chart')).toBeNull();
	});

	it('Google without a save still parks the own chart, marked as theirs, with nothing to go on with', async () => {
		expect(await google('', '1990-03-10_0915_lisbon-2267057', false)).toEqual({ hash: '#1990-03-10_0915_lisbon-2267057', own: true, after: null });
		expect(sessionStorage.getItem('natal-own-chart')).toBe('1990-03-10_0915_lisbon-2267057');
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

describe('sign-out and a session the server no longer knows', () => {
	async function signedIn() {
		const t = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await t.people.load();
		return t;
	}

	for (const [name, answer] of [
		['an error answer', () => signOut.mockResolvedValue({ data: null, error: { status: 500 } })],
		['no connection', () => signOut.mockRejectedValue(new TypeError('Failed to fetch'))]
	] as const) {
		it(`a sign-out that gets ${name} stays signed in, with the list as it was`, async () => {
			const { people, account } = await signedIn();
			answer();
			expect(await account.signOut()).toBe(false);
			expect(account.status).toBe('in');
			expect(account.email).toBe('anna@example.com');
			expect(people.mode).toBe('account');
			expect(people.list).toEqual(stored);
		});
	}

	it('a confirmed sign-out signs out here', async () => {
		const { people, account } = await signedIn();
		expect(await account.signOut()).toBe(true);
		expect(account.status).toBe('out');
		expect(people.mode).toBe('local');
	});

	it('a 401 on reading the list signs out here, without asking the server and without opening anything', async () => {
		const { people, account } = await fresh(true);
		local.setItem(PEOPLE_KEY, JSON.stringify({ v: 1, people: [person('l1', 'Lo', '1980-01-01')] }));
		queue.push(reply(401, { error: 'unauthorized' }));
		await people.load();
		expect(account.status).toBe('out');
		expect(people.mode).toBe('local');
		expect(people.list.map((p) => p.name)).toEqual(['Lo']);
		expect(people.failed).toBe(false);
		expect(people.listFailed).toBe(false);
		expect(account.sheet.open).toBe(false);
		expect(signOut).not.toHaveBeenCalled();
	});

	it('a 401 on a write signs out here the same way', async () => {
		const { people, account } = await signedIn();
		queue.push(reply(401, { error: 'unauthorized' }));
		people.add({ name: 'Max', me: false, form: form('2000-03-03'), signs: stored[0].signs });
		await people.synced;
		expect(account.status).toBe('out');
		expect(people.mode).toBe('local');
		expect(people.failed).toBe(false);
		expect(account.sheet.open).toBe(false);
		expect(signOut).not.toHaveBeenCalled();
	});
});

describe('back in the tab', () => {
	/** A page whose tab can be hidden and shown again. */
	function tab() {
		const listeners: (() => void)[] = [];
		const doc = { visibilityState: 'hidden', addEventListener: (type: string, fn: () => void) => type === 'visibilitychange' && listeners.push(fn) };
		vi.stubGlobal('document', doc);
		return {
			show() {
				doc.visibilityState = 'visible';
				for (const fn of listeners) fn();
			}
		};
	}
	const reads = () => fetchMock.mock.calls.filter((c) => c[0] === '/api/people' && !c[1]).length;
	const settle = () => new Promise((r) => setTimeout(r, 0));

	it('reads the list again and shows another device\'s changes', async () => {
		const t = tab();
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		queue.push(reply(200, { people: [...stored, person('t', 'Tanya', '1985-05-05')], version: 4 }));
		t.show();
		await settle();
		expect(people.list.map((p) => p.name)).toEqual(['Ann', 'Bo', 'Tanya']);
		expect(people.version).toBe(4);
	});

	it('reads nothing while a change of ours is on its way, and a read that comes back after a change is dropped', async () => {
		const t = tab();
		const { people } = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await people.load();
		let release: (v: unknown) => void = () => {};
		queue.push(new Promise((r) => (release = r)));
		people.add({ name: 'Max', me: false, form: form('2000-03-03'), signs: stored[0].signs });
		const before = reads();
		t.show();
		expect(reads()).toBe(before);
		release(reply(200, { version: 4 }));
		await people.synced;

		let late: (v: unknown) => void = () => {};
		queue.push(new Promise((r) => (late = r)));
		t.show();
		queue.push(reply(200, { version: 5 }));
		people.rename(people.list[2].id, 'Maxim');
		late(reply(200, { people: stored, version: 9 }));
		await people.synced;
		await settle();
		expect(people.list.map((p) => p.name)).toEqual(['Ann', 'Bo', 'Maxim']);
		expect(people.version).toBe(5);
	});
});

describe('the sheet on sign-out', () => {
	async function signedInWithSheet() {
		const t = await fresh(true);
		queue.push(reply(200, { people: stored, version: 3 }));
		await t.people.load();
		t.people.openSheet(true);
		return t;
	}

	it('closes (and leaves edit mode) in the same step as the list clears, when nobody is left in this browser', async () => {
		const { people, account } = await signedInWithSheet();
		let seen: { open: boolean; edit: boolean; count: number } | null = null;
		// Runs right after the store's own handler, still inside the sign-out: what the next screen update gets.
		account.onChange(() => void (seen = { ...people.sheet, count: people.list.length }));
		await account.signOut();
		expect(seen).toEqual({ open: false, edit: false, count: 0 });
	});

	it('stays open with the people kept in this browser', async () => {
		const { people, account } = await signedInWithSheet();
		local.setItem(PEOPLE_KEY, JSON.stringify({ v: 1, people: [person('l1', 'Lo', '1980-01-01')] }));
		await account.signOut();
		expect(people.sheet.open).toBe(true);
		expect(people.list.map((p) => p.name)).toEqual(['Lo']);
	});
});

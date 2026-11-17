import { account } from '$lib/account/store.svelte';
import type { BirthFormValue } from '$lib/form/types';
import { addPerson, forgetPerson, isPerson, mergeLocal, newId, ordered, PEOPLE_KEY, readPeople, renamePerson, sameBirth, setMe, writePeople, type Person } from './people';

/** One change to the list, as a pure function of the list it is made on (so it can be made again on another one). */
type Change = (people: Person[]) => Person[];
type ListState = { people: Person[]; version: number };

/** How often changes are made again on another tab's or device's newer list (a 409) before giving up. */
const MAX_REPLAYS = 3;

/** The browser's storage, or null where it is missing or blocked (reading it can throw). */
function local(): Storage | null {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null;
	}
}

/**
 * "My people" for this page. Signed out: read from localStorage once in the browser, written back on every change,
 * and another tab's changes arrive through the storage event. Signed in: the account's list, sealed on the server.
 */
class PeopleStore {
	list = $state<Person[]>([]);
	/** false until read in the browser (the prerendered page has nobody). */
	ready = $state(false);
	/** The browser refused the last write. */
	failed = $state(false);
	/** The pair on screen's names ("You", "Tanya", or null for someone not saved), set by the home page. */
	pairNames = $state<{ a: string | null; b: string | null } | null>(null);
	/** The saved person whose chart is on screen (set by the home page), for the reading button. */
	current = $state<Person | null>(null);
	/** The people sheet (the header button, or Edit next to the chips). */
	sheet = $state<{ open: boolean; edit: boolean }>({ open: false, edit: false });

	get people() {
		return ordered(this.list);
	}
	get me() {
		return this.list.find((p) => p.me) ?? null;
	}

	/** 'account' when signed in: the list lives on the server and every change is sent there. Signed in never touches localStorage. */
	mode = $state<'local' | 'account'>('local');
	/** The last list the server accepted, and its version (sent back with every write so a stale write is refused). */
	confirmed = $state.raw<{ people: Person[]; version: number }>({ people: [], version: 0 });
	get version() {
		return this.confirmed.version;
	}
	/** The last write to the server (settled whatever the outcome), for tests. */
	synced: Promise<void> = Promise.resolve();
	private listening = false;
	/** Goes up on every sign-in and sign-out: a reply that started in an earlier one is ignored. */
	private epoch = 0;
	/**
	 * The changes made here that the server hasn't accepted yet, oldest first. The list on screen is these made on the
	 * confirmed list; on a 409 they are made again on the server's list and sent again.
	 */
	private pending: Change[] = [];
	private running = false;
	/** The account's list has been read: until then (a failed read) writes are refused. */
	private listRead = $state(false);
	/** Signed in and the account's list is here (false signed out, and while it loads or after a failed read). */
	get loaded() {
		return this.listRead;
	}
	/** Signed in, the account's list couldn't be read: My people and Save say so (nothing can be saved until a reload). */
	private readFailed = $state(false);
	get listFailed() {
		return this.readFailed;
	}

	async load() {
		await account.load();
		if (!this.listening) {
			this.listening = true;
			account.onChange((s) => (s === 'in' ? this.enterAccount() : this.leaveAccount()));
			window.addEventListener('storage', (e) => {
				const st = local();
				if (this.mode === 'local' && st && (e.key === null || e.key === PEOPLE_KEY)) this.list = readPeople(st);
			});
			// Back in this tab: another device may have changed the list meanwhile.
			if (typeof document !== 'undefined') {
				document.addEventListener('visibilitychange', () => {
					if (document.visibilityState === 'visible') void this.refresh();
				});
			}
		}
		if (account.status === 'in') await this.enterAccount();
		else this.fromBrowser();
		this.ready = true;
	}

	private reset() {
		this.epoch++;
		this.pending = [];
		this.running = false;
		this.listRead = false;
		this.readFailed = false;
		this.failed = false;
	}

	private fromBrowser() {
		// Blocked site data makes even reading `localStorage` throw: then nobody is saved, and the page still works.
		const storage = local();
		this.mode = 'local';
		this.list = storage ? readPeople(storage) : [];
	}

	/** Signed in: takes the account's list, adds the people saved in this browser, and drops the browser's copy once the server has them. */
	private async enterAccount() {
		this.reset();
		const ep = this.epoch;
		this.mode = 'account';
		const got = await this.read();
		if (ep !== this.epoch) return;
		if (got === 'signed-out') return void (await account.sessionEnded());
		if (!got) {
			// Not read: showing or writing a list now could overwrite the real one. Writes are refused until a load works.
			this.list = [];
			this.confirmed = { people: [], version: 0 };
			this.failed = true;
			this.readFailed = true;
			// A save waiting from a Google return can't happen now; it must not open on a later chart either.
			account.resumeSave = false;
			return;
		}
		this.confirmed = got;
		this.list = got.people;
		this.listRead = true;
		const storage = local();
		const mine = storage ? readPeople(storage) : [];
		if (!storage || mine.length === 0) return;
		// One change, so a 409 makes it again on the newer list (another device wrote first).
		if (mergeLocal(got.people, mine).length > got.people.length) {
			this.change((list) => mergeLocal(list, mine));
			await this.synced;
			if (ep !== this.epoch || this.failed) return;
		}
		// Every browser person is now in the confirmed list (a duplicate birth counts as being in it).
		if (mine.every((p) => this.confirmed.people.some((x) => sameBirth(x.form, p.form)))) {
			try {
				storage.removeItem(PEOPLE_KEY);
			} catch {
				/* stays in the browser; merged again next time, with no duplicates */
			}
		}
	}

	private leaveAccount() {
		this.reset();
		this.fromBrowser();
		// Nobody in this browser (Sign out, Delete account): the sheet closes in this same update, so it slides away
		// with the account's people still in it. Closed after the list had cleared, it emptied first, then left.
		if (this.list.length === 0) this.closeSheet();
	}

	/** Back in this tab: reads the account's list again, unless a change of ours is waiting or on its way. */
	private async refresh() {
		if (this.mode !== 'account' || !this.listRead || this.running || this.pending.length > 0) return;
		const ep = this.epoch;
		const before = this.confirmed;
		const got = await this.read();
		if (ep !== this.epoch) return;
		if (got === 'signed-out') return void (await account.sessionEnded());
		// Not read, nothing new, or a change made meanwhile (it will meet the newer list as a 409): keep what's here.
		if (!got || got.version === before.version || this.confirmed !== before || this.running || this.pending.length > 0) return;
		this.confirmed = got;
		this.list = got.people;
	}

	/** The account's list; 'signed-out' when the server no longer knows the session (401); null when it couldn't be read. */
	private async read(): Promise<ListState | 'signed-out' | null> {
		try {
			const r = await fetch('/api/people');
			if (r.status === 401) return 'signed-out';
			if (!r.ok) return null;
			const b = (await r.json()) as { people?: unknown[]; version?: number };
			return { people: Array.isArray(b.people) ? b.people.filter(isPerson) : [], version: typeof b.version === 'number' ? b.version : 0 };
		} catch {
			return null;
		}
	}

	/**
	 * One write: 200 gives the new version, 409 the server's own list, 401 a session the server no longer knows;
	 * anything else (a damaged reply too, or no network) is a failure.
	 */
	private async put(
		people: Person[],
		version: number
	): Promise<{ kind: 'ok'; version: number } | { kind: 'conflict'; current: ListState } | { kind: 'signed-out' } | { kind: 'failed' }> {
		try {
			const r = await fetch('/api/people', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ people, version }) });
			if (r.status === 401) return { kind: 'signed-out' };
			const b = (await r.json().catch(() => null)) as { people?: unknown[]; version?: number } | null;
			if (r.status === 200 && b && typeof b.version === 'number') return { kind: 'ok', version: b.version };
			if (r.status === 409 && b && Array.isArray(b.people) && typeof b.version === 'number') return { kind: 'conflict', current: { people: b.people.filter(isPerson), version: b.version } };
		} catch {
			/* no network */
		}
		return { kind: 'failed' };
	}

	/**
	 * Sends the list while changes are waiting: one write at a time, each carrying the version the last one returned.
	 * A 409 (another tab or device wrote first) takes the server's list and makes the waiting changes again on it, up
	 * to MAX_REPLAYS times; then, or on any other failure, the server's (or the last accepted) list stays and `failed`
	 * says the change didn't save.
	 */
	private sync(): Promise<void> {
		if (this.running) return this.synced;
		this.running = true;
		const ep = this.epoch;
		this.synced = (async () => {
			let replays = 0;
			while (this.pending.length > 0 && ep === this.epoch) {
				const sent = this.list;
				const count = this.pending.length;
				const r = await this.put(sent, this.confirmed.version);
				if (ep !== this.epoch) return;
				if (r.kind === 'ok') {
					// Changes made while this write was on its way stay waiting, already made on top of `sent`.
					this.confirmed = { people: sent, version: r.version };
					this.pending = this.pending.slice(count);
					replays = 0;
				} else if (r.kind === 'signed-out') {
					return void (await account.sessionEnded());
				} else if (r.kind === 'conflict' && replays < MAX_REPLAYS) {
					replays++;
					this.confirmed = r.current;
					this.list = this.pending.reduce((list, change) => change(list), r.current.people);
				} else {
					if (r.kind === 'conflict') this.confirmed = r.current;
					this.list = this.confirmed.people;
					this.pending = [];
					this.failed = true;
				}
			}
			if (ep === this.epoch) this.running = false;
		})();
		return this.synced;
	}

	/**
	 * Makes a change. Signed out it is kept only if the browser stored it: the list never shows someone who'd be gone
	 * after a reload. Signed in the list changes at once, then the server is told.
	 */
	private change(change: Change): boolean {
		if (this.mode === 'account') {
			if (!this.listRead) {
				this.failed = true;
				return false;
			}
			this.failed = false;
			this.list = change(this.list);
			this.pending.push(change);
			void this.sync();
			return true;
		}
		const next = change(this.list);
		const storage = local();
		const ok = !!storage && writePeople(next, storage);
		this.failed = !ok;
		if (ok) this.list = next;
		return ok;
	}

	find(form: BirthFormValue | null) {
		return form ? (this.list.find((p) => sameBirth(p.form, form)) ?? null) : null;
	}
	/** The new (or renamed) person's id; null when the browser refused to store it. */
	add(p: Omit<Person, 'id'>): string | null {
		// Chosen now, so the change keeps this id if it is made again on another device's list.
		const id = this.find(p.form)?.id ?? newId(this.list);
		return this.change((list) => addPerson(list, p, id).people) ? id : null;
	}
	rename(id: string, name: string) {
		this.change((list) => renamePerson(list, id, name));
	}
	setMe(id: string, me: boolean) {
		this.change((list) => setMe(list, id, me));
	}
	forget(id: string) {
		this.change((list) => forgetPerson(list, id));
	}
	forgetAll() {
		this.change(() => []);
	}
	openSheet(edit = false) {
		this.failed = false;
		this.sheet = { open: true, edit };
	}
	closeSheet() {
		this.sheet = { open: false, edit: false };
	}
}

export const people = new PeopleStore();

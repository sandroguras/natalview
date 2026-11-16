import { account } from '$lib/account/store.svelte';
import type { BirthFormValue } from '$lib/form/types';
import { addPerson, forgetPerson, isPerson, mergeLocal, ordered, PEOPLE_KEY, readPeople, renamePerson, sameBirth, setMe, writePeople, type Person } from './people';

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
	private dirty = false;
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
		}
		if (account.status === 'in') await this.enterAccount();
		else this.fromBrowser();
		this.ready = true;
	}

	private reset() {
		this.epoch++;
		this.dirty = false;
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
		for (let attempt = 0; attempt < 2; attempt++) {
			const merged = mergeLocal(this.confirmed.people, mine);
			if (merged.length === this.confirmed.people.length) break;
			this.list = merged;
			this.dirty = true;
			await this.sync();
			if (ep !== this.epoch) return;
			if (this.confirmed.people === merged) break;
			if (this.failed) return;
		}
		if (ep !== this.epoch) return;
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
	}

	private async read(): Promise<{ people: Person[]; version: number } | null> {
		try {
			const r = await fetch('/api/people');
			if (!r.ok) return null;
			const b = (await r.json()) as { people?: unknown[]; version?: number };
			return { people: Array.isArray(b.people) ? b.people.filter(isPerson) : [], version: typeof b.version === 'number' ? b.version : 0 };
		} catch {
			return null;
		}
	}

	/** One write: 200 gives the new version, 409 the server's own list; anything else (a damaged reply too, or no network) is a failure. */
	private async put(people: Person[], version: number): Promise<{ ok: true; version: number } | { ok: false; conflict: { people: Person[]; version: number } | null }> {
		try {
			const r = await fetch('/api/people', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ people, version }) });
			const b = (await r.json().catch(() => null)) as { people?: unknown[]; version?: number } | null;
			if (r.status === 200 && b && typeof b.version === 'number') return { ok: true, version: b.version };
			if (r.status === 409 && b && Array.isArray(b.people) && typeof b.version === 'number') return { ok: false, conflict: { people: b.people.filter(isPerson), version: b.version } };
		} catch {
			/* no network */
		}
		return { ok: false, conflict: null };
	}

	/** Sends the current list while edits keep coming: one write at a time, each carrying the version the last one returned. */
	private sync(): Promise<void> {
		if (this.running) return this.synced;
		this.running = true;
		const ep = this.epoch;
		this.synced = (async () => {
			while (this.dirty && ep === this.epoch) {
				this.dirty = false;
				const sent = this.list;
				const r = await this.put(sent, this.confirmed.version);
				if (ep !== this.epoch) return;
				if (r.ok) this.confirmed = { people: sent, version: r.version };
				else if (r.conflict) {
					this.confirmed = r.conflict;
					this.list = r.conflict.people;
					this.dirty = false;
				} else {
					this.list = this.confirmed.people;
					this.dirty = false;
					this.failed = true;
				}
			}
			if (ep === this.epoch) this.running = false;
		})();
		return this.synced;
	}

	/** Account mode: the list changes at once, then the server is told. */
	private commitRemote(next: Person[]): boolean {
		if (!this.listRead) {
			this.failed = true;
			return false;
		}
		this.failed = false;
		this.list = next;
		this.dirty = true;
		void this.sync();
		return true;
	}

	/** Keeps the change only if the browser stored it: the list never shows someone who'd be gone after a reload. */
	private commit(next: Person[]): boolean {
		if (this.mode === 'account') return this.commitRemote(next);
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
		const r = addPerson(this.list, p);
		return this.commit(r.people) ? r.id : null;
	}
	rename(id: string, name: string) {
		this.commit(renamePerson(this.list, id, name));
	}
	setMe(id: string, me: boolean) {
		this.commit(setMe(this.list, id, me));
	}
	forget(id: string) {
		this.commit(forgetPerson(this.list, id));
	}
	forgetAll() {
		this.commit([]);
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

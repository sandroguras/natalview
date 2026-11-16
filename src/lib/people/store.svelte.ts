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
 * "My people" for this page: read from localStorage once in the browser, written back on every change. Nothing
 * here ever leaves the browser. Another tab's changes arrive through the storage event.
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

	/** 'account' when signed in: the list lives on the server and every change is sent there. */
	mode = $state<'local' | 'account'>('local');
	/** The server's version of the list, sent back with every write so a stale write is refused. */
	version = $state(0);
	/** The last write to the server (settled whatever the outcome), for tests. */
	synced: Promise<void> = Promise.resolve();
	private listening = false;

	async load() {
		await account.load();
		if (!this.listening) {
			this.listening = true;
			account.onChange((s) => (s === 'in' ? void this.enterAccount() : this.leaveAccount()));
			window.addEventListener('storage', (e) => {
				const s = local();
				if (this.mode === 'local' && s && (e.key === null || e.key === PEOPLE_KEY)) this.list = readPeople(s);
			});
		}
		if (account.status === 'in') await this.enterAccount();
		else this.fromBrowser();
		this.ready = true;
	}

	private fromBrowser() {
		// Blocked site data makes even reading `localStorage` throw: then nobody is saved, and the page still works.
		const storage = local();
		this.mode = 'local';
		this.version = 0;
		this.list = storage ? readPeople(storage) : [];
	}

	/** Signed in: takes the account's list, adds the people saved in this browser, and drops the browser's copy once the server has them. */
	private async enterAccount() {
		const got = await this.read();
		if (!got) {
			this.fromBrowser();
			this.failed = true;
			return;
		}
		this.mode = 'account';
		this.list = got.people;
		this.version = got.version;
		this.failed = false;
		const storage = local();
		const mine = storage ? readPeople(storage) : [];
		if (!storage || mine.length === 0) return;
		const merged = mergeLocal(this.list, mine);
		let r = await this.put(merged, this.version);
		if (r.status === 409) r = await this.put(mergeLocal(r.people, mine), r.version);
		if (r.status === 200) {
			this.list = r.people;
			this.version = r.version;
			try {
				storage.removeItem(PEOPLE_KEY);
			} catch {
				/* stays in the browser; merged again next time, with no duplicates */
			}
		} else if (r.status === 409) {
			this.list = r.people;
			this.version = r.version;
		} else this.failed = true;
	}

	private leaveAccount() {
		this.fromBrowser();
		this.list = [];
		this.failed = false;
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

	/** One write: 200 gives the new version, 409 the server's own list, anything else (or no network) status 0. */
	private async put(people: Person[], version: number): Promise<{ status: number; people: Person[]; version: number }> {
		try {
			const r = await fetch('/api/people', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ people, version }) });
			if (r.status === 200) return { status: 200, people, version: ((await r.json()) as { version: number }).version };
			if (r.status === 409) {
				const b = (await r.json()) as { people?: unknown[]; version?: number };
				if (Array.isArray(b.people) && typeof b.version === 'number') return { status: 409, people: b.people.filter(isPerson), version: b.version };
			}
			return { status: r.status || 0, people, version };
		} catch {
			return { status: 0, people, version };
		}
	}

	/** Account mode: the list changes at once, then the server is told; writes go one after another so versions follow each other. */
	private commitRemote(next: Person[]): boolean {
		const before = this.list;
		this.failed = false;
		this.list = next;
		this.synced = this.synced.then(async () => {
			const r = await this.put(this.list === next ? next : this.list, this.version);
			if (r.status === 200) this.version = r.version;
			else if (r.status === 409) {
				this.list = r.people;
				this.version = r.version;
			} else {
				this.list = before;
				this.failed = true;
			}
		});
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

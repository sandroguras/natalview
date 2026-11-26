import type { BirthFormValue } from '$lib/form/types';
import { addPerson, forgetPerson, ordered, PEOPLE_KEY, readPeople, renamePerson, sameBirth, setMe, writePeople, type Person } from './people';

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

	load() {
		if (this.ready) return;
		// Blocked site data makes even reading `localStorage` throw: then nobody is saved, and the page still works.
		const storage = local();
		this.list = storage ? readPeople(storage) : [];
		this.ready = true;
		window.addEventListener('storage', (e) => {
			const s = local();
			if (s && (e.key === null || e.key === PEOPLE_KEY)) this.list = readPeople(s);
		});
	}

	/** Keeps the change only if the browser stored it: the list never shows someone who'd be gone after a reload. */
	private commit(next: Person[]): boolean {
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
		// A page that never read the list must not write a list of one over everyone saved.
		this.load();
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

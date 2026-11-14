import type { BirthFormValue } from '$lib/form/types';
import { addPerson, forgetPerson, ordered, readPeople, renamePerson, sameBirth, setMe, writePeople, type Person } from './people';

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
		if (typeof localStorage === 'undefined') return;
		this.list = readPeople(localStorage);
		this.ready = true;
		window.addEventListener('storage', (e) => {
			if (e.key === null || e.key === 'natalview-people') this.list = readPeople(localStorage);
		});
	}

	private commit(next: Person[]) {
		this.list = next;
		try {
			this.failed = !writePeople(next, localStorage);
		} catch {
			this.failed = true;
		}
	}

	find(form: BirthFormValue | null) {
		return form ? (this.list.find((p) => sameBirth(p.form, form)) ?? null) : null;
	}
	add(p: Omit<Person, 'id'>) {
		const r = addPerson(this.list, p);
		this.commit(r.people);
		return r.id;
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
		this.sheet = { open: true, edit };
	}
	closeSheet() {
		this.sheet = { open: false, edit: false };
	}
}

export const people = new PeopleStore();

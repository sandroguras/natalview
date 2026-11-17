import type { BirthFormValue } from '$lib/form/types';

/** Someone saved in "My people": their birth details as typed, a name, and their Sun, Moon and Rising for the list. */
export interface Person {
	id: string;
	name: string;
	/** The visitor's own chart: it fills the first place in Match. At most one person has it. */
	me: boolean;
	form: BirthFormValue;
	/** Sun, Moon and Rising signs (0–11) at the time of saving; asc is null without a birth time. */
	signs: { sun: number; moon: number; asc: number | null };
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const PEOPLE_KEY = 'natalview-people';
const VERSION = 1;

export const isPerson = (p: unknown): p is Person => {
	const x = p as Person;
	return !!x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.form?.date === 'string' && !!x.form.settings && !!x.form.place && typeof x.signs?.sun === 'number';
};

/** Everyone saved in this browser; an empty list when there is nothing, or storage is blocked or damaged. */
export function readPeople(storage: Storage): Person[] {
	try {
		const raw = storage.getItem(PEOPLE_KEY);
		if (!raw) return [];
		const v = JSON.parse(raw) as { v?: number; people?: unknown[] };
		return v?.v === VERSION && Array.isArray(v.people) ? v.people.filter(isPerson) : [];
	} catch {
		return [];
	}
}

/** false when the browser refused (blocked storage, a full quota). */
export function writePeople(people: Person[], storage: Storage): boolean {
	try {
		if (people.length === 0) storage.removeItem(PEOPLE_KEY);
		else storage.setItem(PEOPLE_KEY, JSON.stringify({ v: VERSION, people }));
		return true;
	} catch {
		return false;
	}
}

const round = (n: number) => Math.round(n * 1e4) / 1e4;

/** The same birth: date, time, place and settings (a chart saved once is not offered for saving again). */
export function sameBirth(a: BirthFormValue, b: BirthFormValue): boolean {
	return (
		a.date === b.date &&
		(a.time ?? null) === (b.time ?? null) &&
		!!a.place && !!b.place &&
		round(a.place.lat) === round(b.place.lat) &&
		round(a.place.lon) === round(b.place.lon) &&
		a.settings.zodiac === b.settings.zodiac &&
		a.settings.houseSystem === b.settings.houseSystem &&
		a.settings.node === b.settings.node &&
		(a.offsetOverrideMinutes ?? null) === (b.offsetOverrideMinutes ?? null)
	);
}

/** A new id, unique among `people`. */
export function newId(people: Person[]): string {
	let id = '';
	do id = Math.random().toString(36).slice(2, 10);
	while (people.some((p) => p.id === id));
	return id;
}

/** "Me" first, then in the order they were saved. */
export const ordered = (people: Person[]) => [...people.filter((p) => p.me), ...people.filter((p) => !p.me)];

/**
 * Adds a person (or renames the one with the same birth), keeping at most one "me". A new person gets `preferId` when
 * it is free (so the same change made again on another list keeps its id), else a new id.
 */
export function addPerson(people: Person[], p: Omit<Person, 'id'>, preferId?: string): { people: Person[]; id: string } {
	const same = people.find((x) => sameBirth(x.form, p.form));
	const id = same?.id ?? (preferId && !people.some((x) => x.id === preferId) ? preferId : newId(people));
	const rest = people.filter((x) => x.id !== id).map((x) => (p.me ? { ...x, me: false } : x));
	const next = same ? people.map((x) => (x.id === id ? { ...p, id } : p.me ? { ...x, me: false } : x)) : [...rest, { ...p, id }];
	return { people: next, id };
}

export const renamePerson = (people: Person[], id: string, name: string) => people.map((x) => (x.id === id ? { ...x, name } : x));
/** Marks one person as the visitor (or unmarks them). */
export const setMe = (people: Person[], id: string, me: boolean) => people.map((x) => ({ ...x, me: x.id === id ? me : me ? false : x.me }));
export const forgetPerson = (people: Person[], id: string) => people.filter((x) => x.id !== id);

/**
 * The server's list first, then the people saved only in this browser (a birth the server has is not added twice).
 * Each keeps its browser id when the server's list doesn't use it, so merging again on a newer list gives the same ids.
 */
export function mergeLocal(server: Person[], local: Person[]): Person[] {
	let merged = server;
	for (const { id, ...p } of local) {
		if (merged.some((x) => sameBirth(x.form, p.form))) continue;
		// The server's "me" wins: a local "me" only counts when the server has none.
		merged = addPerson(merged, { ...p, me: p.me && !merged.some((x) => x.me) }, id).people;
	}
	return merged;
}

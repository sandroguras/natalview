import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import type { BirthFormValue } from '$lib/form/types';
import {
	addPerson,
	forgetPerson,
	ordered,
	PEOPLE_KEY,
	readPeople,
	renamePerson,
	sameBirth,
	samePerson,
	setMe,
	writePeople,
	type Person
} from './people';

// Made-up births, as everywhere in the tests.
const lisbon = { id: 2267057, label: 'Lisbon, Portugal', lat: 38.71667, lon: -9.13333, tz: 'Europe/Lisbon' };
const porto = { id: 2735943, label: 'Porto, Portugal', lat: 41.14961, lon: -8.61099, tz: 'Europe/Lisbon' };
const form = (date: string, time: string | null, place = lisbon): BirthFormValue => ({
	date,
	time,
	place,
	settings: { ...DEFAULT_SETTINGS }
});
const signs = { sun: 2, moon: 3, asc: null };
const memory = () => {
	const m = new Map<string, string>();
	return {
		getItem: (k: string) => m.get(k) ?? null,
		setItem: (k: string, v: string) => void m.set(k, v),
		removeItem: (k: string) => void m.delete(k),
		m
	};
};

describe('samePerson', () => {
	const a = form('1992-06-03', '07:40');
	it('blocks the same person even with different chart settings or a manual offset', () => {
		expect(
			samePerson(a, { ...a, settings: { ...a.settings, houseSystem: 'koch' }, offsetOverrideMinutes: 60 })
		).toBe(true);
		expect(samePerson(a, { ...a, place: { ...lisbon, id: null } })).toBe(true);
	});
	it('handles unknown times and incomplete forms', () => {
		expect(samePerson({ ...a, time: null }, { ...a, time: null })).toBe(true);
		expect(samePerson(a, { ...a, place: null })).toBe(false);
	});
	it('allows different births on the same day', () => {
		expect(samePerson(a, { ...a, time: '07:41' })).toBe(false);
		expect(samePerson(a, { ...a, place: porto })).toBe(false);
	});
});

describe('sameBirth', () => {
	it('matches the same date, time, place and settings', () =>
		expect(sameBirth(form('1992-06-03', '07:40'), form('1992-06-03', '07:40'))).toBe(true));
	it('tells another time apart', () =>
		expect(sameBirth(form('1992-06-03', '07:40'), form('1992-06-03', '07:41'))).toBe(false));
	it('tells an unknown time apart', () =>
		expect(sameBirth(form('1992-06-03', null), form('1992-06-03', '12:00'))).toBe(false));
	it('tells another place apart', () =>
		expect(sameBirth(form('1992-06-03', '07:40'), form('1992-06-03', '07:40', porto))).toBe(false));
	it('distinguishes advanced chart settings without treating them as a new partner', () => {
		const a = form('1992-06-03', '07:40');
		const b = form('1992-06-03', '07:40');
		b.settings.advanced = { disabled: [], orbs: { trine: 2 }, asteroids: ['ceres'] };
		expect(sameBirth(a, b)).toBe(false);
		expect(samePerson(a, b)).toBe(true);
	});
	it('tells other settings apart', () => {
		const b = form('1992-06-03', '07:40');
		b.settings.houseSystem = 'koch';
		expect(sameBirth(form('1992-06-03', '07:40'), b)).toBe(false);
	});
});

describe('the list', () => {
	const a = { name: 'Me', me: true, form: form('1992-06-03', '07:40'), signs };
	const b = { name: 'Anna', me: false, form: form('1995-03-21', '14:05', porto), signs };

	it('adds people and keeps one "me"', () => {
		let { people } = addPerson([], a);
		people = addPerson(people, b).people;
		expect(people.map((p) => p.name)).toEqual(['Me', 'Anna']);
		const next = addPerson(people, { ...b, form: form('1990-08-09', null), name: 'Mark', me: true }).people;
		expect(next.filter((p) => p.me).map((p) => p.name)).toEqual(['Mark']);
	});

	it('saving the same birth again renames instead of adding', () => {
		const { people, id } = addPerson([], b);
		const again = addPerson(people, { ...b, name: 'Anna K' });
		expect(again.id).toBe(id);
		expect(again.people.map((p) => p.name)).toEqual(['Anna K']);
	});

	it('puts "me" first, renames, moves "me" and forgets', () => {
		let people: Person[] = addPerson(addPerson([], b).people, a).people;
		expect(ordered(people).map((p) => p.name)).toEqual(['Me', 'Anna']);
		const anna = people.find((p) => p.name === 'Anna')!;
		people = renamePerson(people, anna.id, 'Ann');
		people = setMe(people, anna.id, true);
		expect(people.filter((p) => p.me).map((p) => p.name)).toEqual(['Ann']);
		expect(forgetPerson(people, anna.id).map((p) => p.name)).toEqual(['Me']);
	});
});

describe('storage', () => {
	it('writes and reads back', () => {
		const s = memory();
		const { people } = addPerson([], { name: 'Me', me: true, form: form('1992-06-03', '07:40'), signs });
		expect(writePeople(people, s)).toBe(true);
		expect(readPeople(s)).toEqual(people);
	});
	it('removes the key when nobody is left', () => {
		const s = memory();
		writePeople(addPerson([], { name: 'Me', me: true, form: form('1992-06-03', '07:40'), signs }).people, s);
		writePeople([], s);
		expect(s.m.has(PEOPLE_KEY)).toBe(false);
	});
	it('reads damaged or foreign data as nobody', () => {
		const s = memory();
		s.setItem(PEOPLE_KEY, '{not json');
		expect(readPeople(s)).toEqual([]);
		s.setItem(PEOPLE_KEY, JSON.stringify({ v: 99, people: [{}] }));
		expect(readPeople(s)).toEqual([]);
	});
	it('reports a refused write', () => {
		const s = {
			...memory(),
			setItem: () => {
				throw new Error('quota');
			}
		};
		expect(
			writePeople(addPerson([], { name: 'Me', me: true, form: form('1992-06-03', '07:40'), signs }).people, s)
		).toBe(false);
	});
});

import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import type { BirthFormValue } from '$lib/form/types';
import { addPerson, forgetPerson, mergeLocal, ordered, PEOPLE_KEY, readPeople, renamePerson, sameBirth, setMe, writePeople, type Person } from './people';

// Made-up births, as everywhere in the tests.
const lisbon = { id: 2267057, label: 'Lisbon, Portugal', lat: 38.71667, lon: -9.13333, tz: 'Europe/Lisbon' };
const porto = { id: 2735943, label: 'Porto, Portugal', lat: 41.14961, lon: -8.61099, tz: 'Europe/Lisbon' };
const form = (date: string, time: string | null, place = lisbon): BirthFormValue => ({ date, time, place, settings: { ...DEFAULT_SETTINGS } });
const signs = { sun: 2, moon: 3, asc: null };
const memory = () => {
	const m = new Map<string, string>();
	return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
};

describe('sameBirth', () => {
	it('matches the same date, time, place and settings', () => expect(sameBirth(form('1992-06-03', '07:40'), form('1992-06-03', '07:40'))).toBe(true));
	it('tells another time apart', () => expect(sameBirth(form('1992-06-03', '07:40'), form('1992-06-03', '07:41'))).toBe(false));
	it('tells an unknown time apart', () => expect(sameBirth(form('1992-06-03', null), form('1992-06-03', '12:00'))).toBe(false));
	it('tells another place apart', () => expect(sameBirth(form('1992-06-03', '07:40'), form('1992-06-03', '07:40', porto))).toBe(false));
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

	it('a new person takes the id asked for when it is free; a same birth keeps its own', () => {
		const { people, id } = addPerson([], b, 'x1');
		expect(id).toBe('x1');
		expect(addPerson(people, a, 'x1').id).not.toBe('x1');
		expect(addPerson(people, { ...b, name: 'Anna K' }, 'x2').id).toBe('x1');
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
		const s = { ...memory(), setItem: () => { throw new Error('quota'); } };
		expect(writePeople(addPerson([], { name: 'Me', me: true, form: form('1992-06-03', '07:40'), signs }).people, s)).toBe(false);
	});
});

describe('mergeLocal', () => {
	const mk = (id: string, name: string, me: boolean, f: BirthFormValue): Person => ({ id, name, me, form: f, signs });
	const server = [mk('s1', 'Me', true, form('1992-06-03', '07:40')), mk('s2', 'Anna', false, form('1995-03-21', '14:05', porto))];

	it('keeps the server list first and appends a new birth', () => {
		const out = mergeLocal(server, [mk('l1', 'Ben', false, form('1990-01-02', '10:00'))]);
		expect(out.map((p) => p.name)).toEqual(['Me', 'Anna', 'Ben']);
		expect(out.slice(0, 2)).toEqual(server);
	});
	it('drops a local duplicate of the same birth', () => {
		expect(mergeLocal(server, [mk('l1', 'Another name', false, form('1995-03-21', '14:05', porto))])).toEqual(server);
	});
	it('keeps the server me when the local list has one too', () => {
		const out = mergeLocal(server, [mk('l1', 'Ben', true, form('1990-01-02', '10:00'))]);
		expect(out.filter((p) => p.me).map((p) => p.name)).toEqual(['Me']);
		expect(out).toHaveLength(3);
	});
	it('keeps the browser id unless the server list uses it, so merging twice gives the same ids', () => {
		const local = [mk('l1', 'Ben', false, form('1990-01-02', '10:00')), mk('s1', 'Cleo', false, form('1991-01-02', '10:00'))];
		const out = mergeLocal(server, local);
		expect(out[2].id).toBe('l1');
		expect(out[3].id).not.toBe('s1');
		expect(mergeLocal(server, local)[2].id).toBe('l1');
	});
	it('takes a local me when the server has none', () => {
		const out = mergeLocal([server[1]], [mk('l1', 'Ben', true, form('1990-01-02', '10:00'))]);
		expect(out.find((p) => p.me)?.name).toBe('Ben');
	});
});

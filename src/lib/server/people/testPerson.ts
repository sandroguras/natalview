import type { Person } from '$lib/people/people';

export const person = (over: Partial<Person> = {}): Person => ({
	id: 'p1',
	name: 'Zelda Testington',
	me: false,
	form: {
		date: '1990-01-02',
		time: '12:30',
		place: { name: 'Testville', lat: 10, lon: 20, tz: 'UTC' },
		settings: { zodiac: 'tropical', houseSystem: 'placidus', node: 'true' }
	} as unknown as Person['form'],
	signs: { sun: 1, moon: 2, asc: null },
	...over
});

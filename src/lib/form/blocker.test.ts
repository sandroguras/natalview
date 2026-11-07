import { describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { castBlocker } from './blocker';
import type { BirthFormValue } from './types';

const place = { id: 703448, label: 'Kyiv, Kyiv City, Ukraine', lat: 50.45, lon: 30.52, tz: 'Europe/Kyiv' };
const ready: BirthFormValue = { date: '1990-03-10', time: '09:15', place, settings: DEFAULT_SETTINGS };

describe('castBlocker', () => {
	it('says nothing when the form is ready', () => expect(castBlocker(ready, en)).toBeNull());
	it('asks for a place picked from the list', () => expect(castBlocker({ ...ready, place: null }, en)).toBe('Choose your place of birth from the suggestions.'));
	it('asks for a date', () => expect(castBlocker({ ...ready, date: '' }, en)).toBe('Enter your date of birth.'));
	it('asks for a time unless it is unknown', () => {
		expect(castBlocker({ ...ready, time: '' }, en)).toBe('Enter your birth time, or tick “I don’t know the birth time”.');
		expect(castBlocker({ ...ready, time: null }, en)).toBeNull();
	});
	it('leaves other problems to their own messages', () => {
		expect(castBlocker(ready, en)).toBeNull();
		expect(castBlocker(ready, en)).toBeNull();
	});
	it('speaks about their data for the second person', () => {
		expect(castBlocker({ ...ready, date: '' }, en, 'other')).toBe(en.pair.blocker.date);
		expect(castBlocker({ ...ready, time: '' }, en, 'other')).toBe(en.pair.blocker.time);
		expect(castBlocker({ ...ready, place: null }, en, 'other')).toBe(en.pair.blocker.place);
		expect(castBlocker(ready, en, 'other')).toBeNull();
		expect(castBlocker({ ...ready, date: '' }, en, 'own')).toBe(en.blocker.date);
	});
});

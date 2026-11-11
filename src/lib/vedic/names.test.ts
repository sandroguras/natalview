import { describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { eitherOf, grahaName } from './names';

describe('grahaName', () => {
	it('uses the familiar name for the seven visible grahas', () => {
		expect(grahaName('moon', en)).toBe(en.bodies.moon);
		expect(grahaName('saturn', en)).toBe(en.bodies.saturn);
	});
	it('uses the Sanskrit name for Rahu and Ketu', () => {
		expect(grahaName('rahu', en)).toBe(en.vedic.sanskrit.rahu);
		expect(grahaName('ketu', en)).toBe(en.vedic.sanskrit.ketu);
	});
});

describe('eitherOf', () => {
	it('gives one name as is, two with the language\'s "or", three as a list', () => {
		expect(eitherOf(['Leo'], en, 'en')).toBe('Leo');
		expect(eitherOf(['Leo', 'Virgo'], en, 'en')).toBe('Leo or Virgo');
		expect(eitherOf(['Ashwini', 'Bharani', 'Krittika'], en, 'en')).toBe('Ashwini, Bharani, or Krittika');
	});
});

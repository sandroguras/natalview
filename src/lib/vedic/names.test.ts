import { describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { grahaName } from './names';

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

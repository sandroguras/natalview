import { describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import type { BigPointId, BigThreeSummary } from './bigThree';

const signs: Record<BigPointId, string> = { sun: 'Leo', moon: 'Pisces', asc: 'Scorpio' };
const say = (s: Partial<BigThreeSummary>, shared = false) =>
	en.bigThree.summary({ moved: [], stayed: [], depends: [], timeKnown: true, ...s, shared, signs });

describe('English big three summary', () => {
	it('counts the moves', () => {
		expect(say({ moved: ['sun', 'moon', 'asc'] }).verdict).toBe('All three *move.*');
		expect(say({ moved: ['sun', 'moon'], stayed: ['asc'] }).verdict).toBe('Two of your three *move.*');
		expect(say({ moved: ['sun'], stayed: ['moon', 'asc'] }).verdict).toBe('One of your three *moves.*');
		expect(say({ stayed: ['sun', 'moon', 'asc'] }).verdict).toBe('Your big three *stay put.*');
	});
	it('names what moved and what stayed', () => {
		expect(say({ moved: ['sun', 'moon'], stayed: ['asc'] }).detail).toBe(
			'In the Vedic chart your Sun and Moon sit one sign earlier. Your rising stays in Scorpio.'
		);
		expect(say({ moved: ['sun'], stayed: ['moon', 'asc'] }).detail).toBe(
			'In the Vedic chart your Sun sits one sign earlier. Your Moon stays in Pisces and your rising in Scorpio.'
		);
	});
	it('lists three staying points in different signs with commas', () => {
		const signs3 = { sun: 'Leo', moon: 'Scorpio', asc: 'Aries' };
		const s = en.bigThree.summary({ moved: [], stayed: ['sun', 'moon', 'asc'], depends: [], timeKnown: true, shared: false, signs: signs3 });
		expect(s.detail).toBe('Your Sun stays in Leo, your Moon in Scorpio and your rising in Aries.');
	});
	it('speaks of the Sun and Moon without a time', () => {
		const s = say({ moved: ['sun', 'moon'], timeKnown: false });
		expect(s.verdict).toBe('Your Sun and Moon *both move.*');
		expect(s.detail).toBe('In the Vedic chart your Sun and Moon sit one sign earlier. Add your birth time to see your rising sign.');
		expect(say({ stayed: ['sun', 'moon'], timeKnown: false }).verdict).toBe('Your Sun and Moon *stay put.*');
		expect(say({ moved: ['moon'], stayed: ['sun'], timeKnown: false }).verdict).toBe('Your Moon *moves.*');
	});
	it('says when a sign depends on the time', () => {
		const s = say({ moved: ['sun'], depends: ['moon'], timeKnown: false });
		expect(s.verdict).toBe('Your Sun *moves.*');
		expect(s.detail).toBe(
			'In the Vedic chart your Sun sits one sign earlier. Your Moon depends on the birth time. Add your birth time to see your rising sign.'
		);
	});
	it('uses neutral words for someone else', () => {
		const s = say({ moved: ['sun', 'moon'], stayed: ['asc'] }, true);
		expect(s.verdict).toBe('Two of the three *move.*');
		expect(s.detail).toBe('In the Vedic chart the Sun and Moon sit one sign earlier. The rising stays in Scorpio.');
	});
});

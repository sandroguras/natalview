import { beforeAll, describe, expect, it } from 'vitest';
import { findCrossAspects, type CrossAspect } from '$lib/astro/synastry';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import en from '$lib/i18n/messages/en';
import { closestContacts, contactText, PAIR_TOPICS, pairLabels, pairSummary, TOPIC_BODIES } from './pair';

let fx: PairFixture;
beforeAll(async () => {
	fx = await pairFixture();
});

const c = (a: CrossAspect['a'], b: CrossAspect['b'], type: CrossAspect['type'], orb: number, approx = false): CrossAspect => ({
	a, b, type, orb, approx
});
const L = { a: 'Virgo', b: 'Gemini', pair: 'Virgo and Gemini', whoA: 'Virgo', whoB: 'Gemini' };

describe('pairLabels', () => {
	it('names people by their Sun signs', () => {
		const sun = (ch: PairFixture['pairA']) => en.signs[ch.points.find((p) => p.id === 'sun')!.sign];
		const l = pairLabels(fx.pairA, fx.pairB, en);
		expect(l).toEqual({ a: sun(fx.pairA), b: sun(fx.pairB), pair: `${sun(fx.pairA)} and ${sun(fx.pairB)}`, whoA: sun(fx.pairA), whoB: sun(fx.pairB) });
		expect([l.a, l.b]).toEqual(['Leo', 'Gemini']);
	});
	it('numbers them when the signs are the same', () => {
		expect(pairLabels(fx.pairB, fx.pairB, en)).toEqual({ a: 'Gemini 1', b: 'Gemini 2', pair: 'Gemini 1 and Gemini 2', whoA: 'Gemini 1', whoB: 'Gemini 2' });
	});
	it('adds the names of people saved in My people after their signs', () => {
		const l = pairLabels(fx.pairA, fx.pairB, en, { a: 'You', b: 'Tanya' });
		// "You" stays out of running text ("You's Venus"): the visitor's own chart keeps its sign there.
		expect(l).toMatchObject({ a: 'Leo (You)', b: 'Gemini (Tanya)', pair: 'Leo (You) and Gemini (Tanya)', whoA: 'Leo', whoB: 'Tanya' });
	});
	it('keeps the sign alone for someone not saved', () => {
		expect(pairLabels(fx.pairA, fx.pairB, en, { a: 'You', b: null })).toMatchObject({ a: 'Leo (You)', b: 'Gemini', whoB: 'Gemini' });
	});
	it('numbers two saved people with the same name', () => {
		expect(pairLabels(fx.pairA, fx.pairB, en, { a: 'Anna', b: 'Anna' })).toMatchObject({ a: 'Leo (Anna 1)', b: 'Gemini (Anna 2)' });
	});
	it('names them alone in the contact phrases', () => {
		const l = pairLabels(fx.pairA, fx.pairB, en, { a: 'You', b: 'Tanya' });
		expect(contactText(c('sun', 'moon', 'trine', 1), l, en)).toBe('Leo’s Sun trine Tanya’s Moon');
		const both = pairLabels(fx.pairA, fx.pairB, en, { a: 'Anna', b: 'Tanya' });
		expect(contactText(c('sun', 'moon', 'trine', 1), both, en)).toBe('Anna’s Sun trine Tanya’s Moon');
	});
});

describe('TOPIC_BODIES', () => {
	it('lists the key bodies of each topic', () => {
		expect(PAIR_TOPICS).toEqual(['love', 'friendship', 'work']);
		expect(TOPIC_BODIES).toEqual({
			love: ['sun', 'moon', 'venus', 'mars', 'asc'],
			friendship: ['sun', 'moon', 'mercury', 'venus', 'jupiter'],
			work: ['sun', 'mercury', 'mars', 'jupiter', 'saturn', 'mc']
		});
	});
});

describe('pairSummary', () => {
	it('says so when there are no contacts', () => {
		expect(pairSummary([], 'love', L, en)).toBe(en.pair.noContacts);
	});
	it('counts harmonious, tense and conjunctions', () => {
		const cross = [
			c('sun', 'moon', 'trine', 1), c('venus', 'mars', 'sextile', 2), c('sun', 'sun', 'square', 3),
			c('moon', 'moon', 'opposition', 4), c('mars', 'mars', 'conjunction', 5)
		];
		expect(pairSummary(cross, 'love', L, en).startsWith(en.pair.counts(5, 2, 2, 1))).toBe(true);
	});
	it('is the counts followed by the closest contacts', () => {
		const cross = [c('sun', 'moon', 'trine', 1), c('venus', 'mars', 'sextile', 2)];
		const list = closestContacts(cross, 'love').map((x) => contactText(x, L, en)).join('; ');
		expect(pairSummary(cross, 'love', L, en)).toBe(`${en.pair.counts(2, 2, 0, 0)} ${en.pair.closest(list)}`);
	});
	it('picks the closest three among the topic bodies', () => {
		const cross = [
			c('saturn', 'node', 'trine', 0.1), c('sun', 'moon', 'trine', 1), c('venus', 'saturn', 'square', 2),
			c('pluto', 'asc', 'sextile', 3), c('moon', 'sun', 'square', 4), c('mars', 'mars', 'conjunction', 5)
		];
		expect(closestContacts(cross, 'love').map((x) => x.orb)).toEqual([1, 2, 3]);
	});
	it('fills from the closest overall when fewer than three are key', () => {
		const cross = [c('saturn', 'node', 'trine', 0.1), c('sun', 'moon', 'trine', 1), c('venus', 'saturn', 'square', 2), c('jupiter', 'node', 'sextile', 3)];
		expect(closestContacts(cross, 'love').map((x) => x.orb)).toEqual([0.1, 1, 2]);
		const two = [c('saturn', 'node', 'trine', 0.1), c('sun', 'moon', 'trine', 1), c('jupiter', 'node', 'sextile', 3), c('venus', 'saturn', 'square', 4)];
		expect(closestContacts(two, 'love').map((x) => x.orb)).toEqual([0.1, 1, 4].sort((x, y) => x - y));
	});
	it('names the bodies and the aspect, with no orb', () => {
		expect(contactText(c('sun', 'moon', 'trine', 1.3), L, en)).toBe('Virgo’s Sun trine Gemini’s Moon');
		expect(contactText(c('moon', 'moon', 'trine', 1.3, true), L, en)).toBe('Virgo’s Moon trine Gemini’s Moon');
	});
	it('works on the real test pair', () => {
		const s = pairSummary(findCrossAspects(fx.pairA, fx.pairB), 'love', pairLabels(fx.pairA, fx.pairB, en), en);
		expect(s).toContain('aspects between your charts');
		expect(s).toContain('The closest:');
	});
});

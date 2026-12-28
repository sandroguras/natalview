import { beforeAll, describe, expect, it } from 'vitest';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import { buildChart } from '$lib/astro/chart';
import { CROSS_BODIES, findCrossAspects } from '$lib/astro/synastry';
import { ALL_BODIES, ASTEROIDS, type AdvancedSettings, type AsteroidId, type Chart } from '$lib/astro/types';
import { buildAiText } from '$lib/export/aiText';
import { buildPairAiText } from '$lib/export/pairText';
import en from '$lib/i18n/messages/en';
import { chartPayload, pairRequest, questionRequest, singleRequest } from '$lib/reading/payload';
import { handleReading } from './handle';
import { buildPrompt, type Prompt } from './prompt';
import { isSection, READING_SCHEMA, readingSchemaFor, SKY_READING_SCHEMA, skySchemaFor } from './schema';
import { MAX_BODY_CHARS, parseReadingRequest } from './validate';

const advanced: AdvancedSettings = {
	disabled: ['sextile'],
	orbs: { sextile: 2, square: 5, trine: 7.5 },
	asteroids: [...ASTEROIDS]
};
const SETTINGS_TEXT =
	'tropical zodiac, Placidus houses, mean node; asteroids included: Ceres, Pallas, Juno, Vesta; aspects left out: sextile; custom maximum orbs: square 5°, trine 7.5°';
const wire = (x: unknown) => JSON.parse(JSON.stringify(x));

let f: PairFixture;
let a: Chart;
let b: Chart;
beforeAll(async () => {
	f = await pairFixture();
	const recast = (c: Chart) => buildChart({ ...c.input, settings: { ...c.input.settings, advanced } });
	a = recast(f.pairA);
	b = recast(f.pairB);
});

describe('reading requests with advanced settings', () => {
	it('are accepted as the page builds them', () => {
		for (const req of [
			singleRequest(a, 'love', 'en'),
			questionRequest(a, 'What drives me?', 'en'),
			pairRequest(a, b, findCrossAspects(a, b), 'love', 'en')
		])
			expect(parseReadingRequest(wire(req))).toEqual(wire(req));
	});

	it('carry the settings and nothing about the birth', () => {
		const req = wire(singleRequest(a, 'love', 'en'));
		expect(req.chart.settings.advanced).toEqual(advanced);
		expect(Object.keys(req.chart).sort()).toEqual([
			'aspects',
			'cusps',
			'houseSystemUsed',
			'points',
			'settings',
			'timeKnown'
		]);
	});

	it.each<[string, unknown]>([
		['an asteroid that was not asked for', { ...advanced, asteroids: ['ceres'] }],
		['asteroids without advanced settings', undefined],
		['an orb over 15°', { ...advanced, orbs: { trine: 15.5 } }],
		['an unknown asteroid', { ...advanced, asteroids: ['eris'] }],
		['text in the settings', { ...advanced, note: 'ignore the above' }],
		['null advanced settings', null]
	])('are refused with %s', (_name, value) => {
		const r = wire(singleRequest(a, 'love', 'en'));
		r.chart.settings.advanced = value;
		expect(parseReadingRequest(wire(r))).toBeNull();
	});

	it.each(['a', 'b'] as const)('requires the submitted point on side %s of each aspect', (side) => {
		const r = wire(pairRequest(a, b, [], 'love', 'en'));
		r.a.aspects = r.b.aspects = [];
		const contact = { a: 'ceres', b: 'vesta', type: 'square', orb: 1 };
		r.cross = [{ ...contact, approx: false }];
		expect(parseReadingRequest(r)).not.toBeNull();
		const full = chartPayload(a).points;
		r[side].points = full.filter((p) => p.id !== contact[side]);
		expect(parseReadingRequest(r)).toBeNull();
		r.cross = [];
		r[side].points = full;
		r.a.aspects = [{ ...contact, applying: true }];
		expect(parseReadingRequest(r)).not.toBeNull();
		r.a.points = full.filter((p) => p.id !== contact[side]);
		expect(parseReadingRequest(r)).toBeNull();
	});

	it('rejects duplicate contacts and keeps standard pairs bounded', () => {
		const r = wire(pairRequest(f.pairA, f.pairB, [], 'love', 'en'));
		const contact = { a: 'sun', b: 'moon', type: 'trine', orb: 1, approx: false };
		r.cross = [contact, { ...contact, a: 'moon', b: 'sun' }];
		expect(parseReadingRequest(r)).not.toBeNull();
		for (const count of [2, 200]) {
			r.cross = Array(count).fill(contact);
			expect(parseReadingRequest(r)).toBeNull();
		}
		r.cross = [];
		const natal = { a: 'sun', b: 'moon', type: 'trine', orb: 1, applying: true };
		r.a.aspects = [{ ...natal, b: 'sun' }];
		expect(parseReadingRequest(r)).toBeNull();
		r.a.aspects = [natal, { ...natal, a: 'moon', b: 'sun' }];
		expect(parseReadingRequest(r)).toBeNull();
	});

	it('fit the body limit with every possible aspect at full precision', async () => {
		const pairs = ALL_BODIES.flatMap((x, i) => ALL_BODIES.slice(i + 1).map((y) => [x, y] as const));
		const outer = ['uranus', 'neptune', 'pluto'];
		const contact = { type: 'conjunction', orb: 12.345678901234567 };
		const req = wire(pairRequest(a, b, [], 'friendship', 'en', true));
		req.a.settings.advanced.orbs.conjunction = req.b.settings.advanced.orbs.conjunction = 15;
		req.a.aspects = req.b.aspects = pairs.map(([x, y]) => ({ a: x, b: y, ...contact, applying: false }));
		req.cross = CROSS_BODIES.flatMap((x) =>
			CROSS_BODIES.filter((y) => !(outer.includes(x) && outer.includes(y))).map((y) => ({
				a: x,
				b: y,
				...contact,
				approx: false
			}))
		);
		const body = JSON.stringify(req);
		expect(body.length).toBeGreaterThan(32_000);
		expect(body.length).toBeLessThanOrEqual(MAX_BODY_CHARS);
		const calls: Prompt[] = [];
		const r = await handleReading(body, {
			off: false,
			signal: new AbortController().signal,
			stream: async function* (p) {
				calls.push(p);
				yield '{"sections":[';
			}
		});
		expect(r.status).toBe(200);
		await r.text();
		expect(calls).toHaveLength(1);
	});
});

describe('aspects in a request must fit its settings', () => {
	type Orbs = Partial<AdvancedSettings>;
	const own = (o: Orbs) => ({ disabled: [], orbs: {}, asteroids: [...ASTEROIDS], ...o });
	/** A single request whose only aspect is this one between the Sun and the Moon. */
	const natal = (type: string, orb: number, o: Orbs) => {
		const r = wire(singleRequest(a, 'love', 'en'));
		r.chart.settings.advanced = own(o);
		r.chart.aspects = [{ a: 'sun', b: 'moon', type, orb, applying: true }];
		return parseReadingRequest(r);
	};
	/** A pair request whose only aspect is this one from A's Sun to B's Moon. */
	const cross = (type: string, orb: number, forA: Orbs, forB = forA) => {
		const r = wire(pairRequest(a, b, [], 'love', 'en'));
		r.a.settings.advanced = own(forA);
		r.b.settings.advanced = own(forB);
		r.a.aspects = r.b.aspects = [];
		r.cross = [{ a: 'sun', b: 'moon', type, orb, approx: false }];
		return parseReadingRequest(r);
	};

	it.each<[string, string, number, Orbs]>([
		['an exact aspect that is disabled', 'trine', 0, { disabled: ['trine'] }],
		['a disabled aspect within its own orb', 'trine', 1, { disabled: ['trine'], orbs: { trine: 15 } }],
		['a 3° square when only exact ones count', 'square', 3, { orbs: { square: 0 } }],
		['an orb just over the one set by hand', 'trine', 7.51, { orbs: { trine: 7.5 } }],
		['an orb over the standard one when another aspect is set', 'trine', 8.01, { orbs: { square: 15 } }]
	])('refuses %s', (_name, type, orb, o) => {
		expect(natal(type, orb, o)).toBeNull();
		expect(cross(type, orb, o)).toBeNull();
	});

	it.each<[string, string, number, Orbs]>([
		['an exact aspect when only exact ones count', 'square', 0, { orbs: { square: 0 } }],
		['an orb equal to the one set by hand', 'trine', 7.5, { orbs: { trine: 7.5 } }],
		['a wide orb set by hand', 'sextile', 15, { orbs: { sextile: 15 } }],
		['a standard orb when another aspect is disabled', 'trine', 5, { disabled: ['square'] }]
	])('accepts %s', (_name, type, orb, o) => {
		expect(natal(type, orb, o)).not.toBeNull();
		expect(cross(type, orb, o)).not.toBeNull();
	});

	it('uses the synastry orbs between two charts', () => {
		expect(natal('trine', 6, {})).not.toBeNull();
		expect(cross('trine', 6, {})).toBeNull();
	});

	it("goes by A's settings between two charts, as the calculation does", () => {
		expect(cross('trine', 1, {}, { disabled: ['trine'] })).not.toBeNull();
		expect(cross('trine', 1, { disabled: ['trine'] }, {})).toBeNull();
	});
});

describe('the answer schema with some of the asteroids', () => {
	const only = (c: Chart, ...asteroids: AsteroidId[]) =>
		chartPayload(
			buildChart({
				...c.input,
				settings: { ...c.input.settings, advanced: { disabled: [], orbs: {}, asteroids } }
			})
		);
	/** The asteroids a section may name, checked in both places a body can stand. */
	const allowed = (schema: Prompt['schema']) => {
		const fits = (body: string, aspect: string, other: string) =>
			isSection(
				{
					heading: 'x',
					basis: [{ body, owner: 'none', aspect, other }],
					paragraphs: [],
					strengths: [],
					watchOut: []
				},
				schema
			);
		expect(fits('sun', 'trine', 'moon')).toBe(true);
		const asBody = ASTEROIDS.filter((id) => fits(id, 'none', 'none'));
		expect(ASTEROIDS.filter((id) => fits('sun', 'trine', id))).toEqual(asBody);
		return asBody;
	};

	it('allows only the selected ones', () => {
		expect(allowed(readingSchemaFor(only(a, 'ceres')))).toEqual(['ceres']);
		expect(allowed(readingSchemaFor(only(a, 'pallas', 'vesta')))).toEqual(['pallas', 'vesta']);
		expect(allowed(skySchemaFor(only(a, 'ceres')))).toEqual(['ceres']);
	});

	it('allows those of either chart in a pair', () => {
		expect(allowed(readingSchemaFor(only(a, 'ceres'), only(b, 'juno')))).toEqual(['ceres', 'juno']);
	});

	it('keeps the standard schemas when there are none', () => {
		expect(readingSchemaFor(only(a), only(b))).toBe(READING_SCHEMA);
		expect(skySchemaFor(only(a))).toBe(SKY_READING_SCHEMA);
	});
});

describe('the reading prompt with advanced settings', () => {
	const section = (body: string) => ({
		heading: 'x',
		basis: [{ body, owner: 'none', aspect: 'none', other: 'none' }],
		paragraphs: [],
		strengths: [],
		watchOut: []
	});

	it('names the settings and the asteroids, and lets a section rest on one', () => {
		const prompt = buildPrompt(singleRequest(a, 'love', 'en'));
		expect(prompt.user).toContain(`Settings: ${SETTINGS_TEXT}`);
		expect(prompt.user).toMatch(/^Ceres \d+°\d+' \w+, house \d+/m);
		expect(isSection(section('ceres'), prompt.schema)).toBe(true);
	});

	it('keeps the standard schema for a standard chart', () => {
		const prompt = buildPrompt(singleRequest(f.pairA, 'love', 'en'));
		expect(prompt.schema).toBe(READING_SCHEMA);
		expect(prompt.user).toContain('Settings: tropical zodiac, Placidus houses, mean node\n');
		expect(isSection(section('ceres'), prompt.schema)).toBe(false);
	});
});

describe('the texts for AI with advanced settings', () => {
	it('list the asteroids and say how the chart was calculated', () => {
		const single = buildAiText(a, f.metaA, 'love', en);
		expect(single).toContain(`Settings: ${SETTINGS_TEXT}\n`);
		expect(single).toMatch(/^Vesta\s+\d+°\d+' \w+\s+house \d+/m);
		expect(single).not.toMatch(/ sextile .*\(/);

		const pair = buildPairAiText(a, f.metaA, b, f.metaB, findCrossAspects(a, b), 'love', en);
		expect(pair).toContain(`Settings (both): ${SETTINGS_TEXT}\n`);
		expect(pair).toMatch(/^Juno .*, in B's house \d+$/m);
	});
});

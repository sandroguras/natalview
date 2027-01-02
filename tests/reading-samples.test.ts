// Real sample readings for the language check. Costs money (~35 readings), so it runs only on demand:
//   READING_SAMPLES=1 DEEPSEEK_API_KEY=… npx vitest run tests/reading-samples.test.ts
//   READING_SAMPLES=1 SAMPLE_PROVIDER=claude ANTHROPIC_API_KEY=… npx vitest run tests/reading-samples.test.ts
// Each reading is written to .cache/readings/<provider>/<locale>-<mode>-<topic>[-notime].json (git-ignored) for review.
import { mkdirSync, writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { findCrossAspects } from '$lib/astro/synastry';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import { LOCALES, type Locale } from '$lib/i18n/locales';
import { resolveBasis, type BasisContext } from '$lib/reading/basis';
import { pairRequest, singleRequest } from '$lib/reading/payload';
import type { ReadingEvent, ReadingRequest, ReadingSection } from '$lib/reading/types';
import { websiteReading } from '$lib/server/reading/chinese';
import { handleReading } from '$lib/server/reading/handle';

const provider = process.env.SAMPLE_PROVIDER === 'claude' ? 'claude' : 'deepseek';
const key = provider === 'claude' ? process.env.ANTHROPIC_API_KEY : process.env.DEEPSEEK_API_KEY;
const OUT = `.cache/readings/${provider}`;
let known: Chart;
let unknown: Chart;
let pair: PairFixture;

beforeAll(async () => {
	await initEphemeris();
	const at = { jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, settings: DEFAULT_SETTINGS };
	known = buildChart({ ...at, timeKnown: true });
	unknown = buildChart({ ...at, timeKnown: false });
	pair = await pairFixture();
	mkdirSync(OUT, { recursive: true });
});

async function sample(name: string, req: ReadingRequest, ctx: BasisContext) {
	const res = await handleReading(JSON.stringify(req), {
		off: false,
		stream: (p, signal, req, names) => websiteReading(provider, p, key ?? '', signal, req, null, names),
		signal: new AbortController().signal
	});
	expect(res.status, name).toBe(200);
	const events = (await res.text())
		.trim()
		.split('\n')
		.map((l) => JSON.parse(l) as ReadingEvent);
	writeFileSync(`${OUT}/${name}.json`, JSON.stringify(events, null, 2));
	expect(events.at(-1), name).toEqual({ t: 'end' });
	const sections = events.filter((e) => e.t === 'section').map((e) => (e as { section: ReadingSection }).section);
	expect(sections.length, name).toBeGreaterThanOrEqual(5);
	expect(sections.length, name).toBeLessThanOrEqual(6);
	expect(
		events.find((e) => e.t === 'summary'),
		name
	).toBeTruthy();
	for (const s of sections) for (const b of s.basis) resolveBasis(b, ctx);
}

const single = (l: Locale, topic: 'personality' | 'love' | 'work', chart = known) =>
	sample(`${l}-single-${topic}${chart === unknown ? '-notime' : ''}`, singleRequest(chart, topic, l), {
		mode: 'single',
		chart
	});
const pairSample = (l: Locale, noTime = false) => {
	const b = noTime ? pair.pairBNoTime : pair.pairB;
	const cross = findCrossAspects(pair.pairA, b);
	return sample(`${l}-pair-love${noTime ? '-notime' : ''}`, pairRequest(pair.pairA, b, cross, 'love', l), {
		mode: 'pair',
		a: pair.pairA,
		b,
		cross
	});
};

describe.runIf(process.env.READING_SAMPLES === '1')('sample readings', { timeout: 120_000 }, () => {
	it.concurrent.each(LOCALES)('%s: personality', (l) => single(l, 'personality'));
	it.concurrent.each(['en', 'ru'] as const)('%s: love and work', async (l) => {
		await single(l, 'love');
		await single(l, 'work');
	});
	it.concurrent.each(['en', 'ru'] as const)('%s: personality, time unknown', (l) =>
		single(l, 'personality', unknown)
	);
	it.concurrent.each(LOCALES)('%s: pair, love', (l) => pairSample(l));
	it.concurrent.each(['en', 'ru'] as const)('%s: pair, love, B’s time unknown', (l) => pairSample(l, true));
});

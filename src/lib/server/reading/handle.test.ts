import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import { pairRequest, singleRequest } from '$lib/reading/payload';
import { findCrossAspects } from '$lib/astro/synastry';
import { pairFixture } from '$lib/astro/__fixtures__/pair';
import { pairLabels } from '$lib/content/pair';
import ru from '$lib/i18n/messages/ru';
import type { Reading, ReadingEvent } from '$lib/reading/types';
import { handleReading } from './handle';
import type { Prompt } from './prompt';
import { READING_SCHEMA, VEDIC_READING_SCHEMA } from './schema';
import { MAX_BODY_CHARS } from './validate';
import { knownTime, unknownTime } from './vedicFixture';

let body: string;
const reading: Reading = {
	sections: [
		{ heading: 'Strong outside, sensitive inside', basis: [], paragraphs: ['One.'], strengths: [], watchOut: [] },
		{ heading: 'A builder', basis: [], paragraphs: ['Two.'], strengths: [], watchOut: [] }
	],
	summary: 'Sum.'
};
const text = JSON.stringify(reading);

beforeAll(async () => {
	await initEphemeris();
	const chart = buildChart({
		jdUT: julianDayUT(...FIX_DATE),
		lat: FIX_META.lat,
		lon: FIX_META.lon,
		timeKnown: true,
		settings: DEFAULT_SETTINGS
	});
	body = JSON.stringify(singleRequest(chart, 'love', 'en'));
});
afterEach(() => vi.restoreAllMocks());

/** A fake model stream: yields the chunks, then throws `fail` if given. */
function fake(chunks: string[], fail?: Error) {
	const calls: Prompt[] = [];
	const stream = async function* (p: Prompt) {
		calls.push(p);
		for (const c of chunks) yield c;
		if (fail) throw fail;
	};
	return { stream, calls };
}
const pieces = (s: string, n: number) =>
	Array.from({ length: n }, (_, i) => s.slice((i * s.length) / n, ((i + 1) * s.length) / n));
const deps = (stream: (p: Prompt, s: AbortSignal) => AsyncIterable<string>, off = false) => ({
	off,
	stream,
	signal: new AbortController().signal
});
const events = async (r: Response): Promise<ReadingEvent[]> =>
	(await r.text())
		.trim()
		.split('\n')
		.map((l) => JSON.parse(l));

describe('handleReading', () => {
	it.each([
		['zh-TW', 'zh-Hant'],
		['zh-HK', 'zh-Hant'],
		['zh-Hant', 'zh-Hant'],
		['zh-CN', 'zh-Hans'],
		['yue', 'yue']
	])('routes %s to Chinese reading output', async (locale, style) => {
		const r = await handleReading(JSON.stringify({ ...knownTime(), locale }), {
			...deps(fake([]).stream),
			stream: (p, _signal, req, _names, language) => {
				expect(req.locale).toBe('zh');
				expect(language).toBe(style);
				return fake([text]).stream(p);
			}
		});
		expect(r.status).toBe(200);
	});
	it('refuses a body that is not JSON', async () => {
		const r = await handleReading('{oops', deps(fake([]).stream));
		expect(r.status).toBe(400);
		expect(await r.json()).toEqual({ error: 'bad_request' });
	});

	it('refuses the year-ahead topic', async () => {
		const r = await handleReading(JSON.stringify({ ...JSON.parse(body), topic: 'year' }), deps(fake([]).stream));
		expect(r.status).toBe(400);
	});

	it('refuses an oversize body without parsing it', async () => {
		const parse = vi.spyOn(JSON, 'parse');
		const r = await handleReading('x'.repeat(MAX_BODY_CHARS + 1), deps(fake([]).stream));
		expect(parse).not.toHaveBeenCalled();
		expect(r.status).toBe(400);
	});

	it('answers 503 and never calls the model when readings are off', async () => {
		const f = fake([text]);
		const r = await handleReading(body, deps(f.stream, true));
		expect(r.status).toBe(503);
		expect(await r.json()).toEqual({ error: 'unavailable' });
		expect(f.calls).toHaveLength(0);
	});

	it('answers 503 when the model fails before writing anything', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const r = await handleReading(body, deps(fake([], new Error('credit balance too low')).stream));
		expect(r.status).toBe(503);
	});

	it('streams each section, then the summary and the end', async () => {
		const r = await handleReading(body, deps(fake(pieces(text, 7)).stream));
		expect(r.status).toBe(200);
		expect(r.headers.get('content-type')).toBe('application/x-ndjson; charset=utf-8');
		expect(r.headers.get('cache-control')).toBe('no-store');
		expect(await events(r)).toEqual([
			{ t: 'section', section: reading.sections[0] },
			{ t: 'section', section: reading.sections[1] },
			{ t: 'summary', text: 'Sum.' },
			{ t: 'end' }
		]);
	});

	it('ends with an error line when the model fails mid-way', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const cut = text.indexOf('A builder');
		const r = await handleReading(body, deps(fake([text.slice(0, cut)], new Error('overloaded')).stream));
		expect(await events(r)).toEqual([{ t: 'section', section: reading.sections[0] }, { t: 'error' }]);
	});

	it('ends with an error line when the reading is cut off', async () => {
		const r = await handleReading(body, deps(fake([text.slice(0, text.indexOf('A builder'))]).stream));
		expect(await events(r)).toEqual([{ t: 'section', section: reading.sections[0] }, { t: 'error' }]);
	});

	it('stops the model when the visitor goes away mid-reading, without logging an error', async () => {
		const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
		let seen: AbortSignal | undefined;
		let release!: () => void;
		const stream = async function* (_p: Prompt, signal: AbortSignal) {
			seen = signal;
			yield text.slice(0, text.indexOf('A builder'));
			await new Promise<void>((r) => (release = r));
			yield text.slice(text.indexOf('A builder'));
		};
		const r = await handleReading(body, deps(stream));
		const reader = r.body!.getReader();
		await reader.read();
		await reader.cancel();
		expect(seen?.aborted).toBe(true);
		release();
		await new Promise((res) => setTimeout(res, 0));
		expect(spy).not.toHaveBeenCalled();
	});

	it("gives the model the pair's sign names in the visitor's language", async () => {
		const { pairA, pairB } = await pairFixture();
		const f = fake([text]);
		const pairBody = JSON.stringify(pairRequest(pairA, pairB, findCrossAspects(pairA, pairB), 'love', 'ru'));
		await (await handleReading(pairBody, deps(f.stream))).text();
		const names = pairLabels(pairA, pairB, ru);
		expect(f.calls[0].system).toContain(`"${names.a}" and "${names.b}"`);
	});

	it('gives the model the Western schema for a natal chart', async () => {
		const f = fake([text]);
		await (await handleReading(body, deps(f.stream))).text();
		expect(f.calls[0].schema).toBe(READING_SCHEMA);
	});

	it('streams a Vedic reading with the Jyotish prompt and the Vedic schema', async () => {
		for (const req of [knownTime('work', 'en'), unknownTime(null, 'ru')]) {
			const f = fake(pieces(text, 5));
			const r = await handleReading(JSON.stringify(req), deps(f.stream));
			expect(r.status).toBe(200);
			expect(await events(r)).toEqual([
				{ t: 'section', section: reading.sections[0] },
				{ t: 'section', section: reading.sections[1] },
				{ t: 'summary', text: 'Sum.' },
				{ t: 'end' }
			]);
			expect(f.calls).toHaveLength(1);
			expect(f.calls[0].schema).toBe(VEDIC_READING_SCHEMA);
			expect(f.calls[0].system).toContain('Jyotish');
		}
	});

	it('streams a sky reading with the sky prompt and schema', async () => {
		const { skyFixture } = await import('./skyFixture');
		const { SKY_READING_SCHEMA } = await import('./schema');
		const f = fake(pieces(text, 3));
		const r = await handleReading(JSON.stringify(skyFixture()), deps(f.stream));
		expect(r.status).toBe(200);
		expect((await events(r)).at(-1)).toEqual({ t: 'end' });
		expect(f.calls[0].schema).toBe(SKY_READING_SCHEMA);
		expect(f.calls[0].user).toContain('ACTIVE TRANSITS');
	});

	it('refuses a Vedic request with a pair topic before calling the model', async () => {
		const f = fake([text]);
		const r = await handleReading(JSON.stringify({ ...knownTime(), topic: 'friendship' }), deps(f.stream));
		expect(r.status).toBe(400);
		expect(f.calls).toHaveLength(0);
	});

	it('removes Chinese or Japanese characters that slipped into a reading in another language', async () => {
		const slipped: Reading = {
			sections: [
				{ heading: 'Сила', basis: [], paragraphs: ['Для одного是 простая мысль'], strengths: [], watchOut: [] }
			],
			summary: 'Итог的 здесь'
		};
		const r = await handleReading(body, deps(fake([JSON.stringify(slipped)]).stream));
		expect(JSON.stringify(await events(r))).not.toMatch(/[是的]/);
	});

	it('never logs the chart or the reading', async () => {
		const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((k) =>
			vi.spyOn(console, k).mockImplementation(() => {})
		);
		await (await handleReading(body, deps(fake([text.slice(0, 80)], new Error('boom')).stream))).text();
		await (await handleReading(body, deps(fake([], new Error('early')).stream))).text();
		const printed = spies
			.flatMap((s) => s.mock.calls.flat())
			.map(String)
			.join('\n');
		expect(printed).not.toMatch(/Strong outside|PLANETS|Gemini|boom|early/);
	});
});

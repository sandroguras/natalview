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
import { RULE_LENGTH, RULE_LENGTH_SHORT, type Prompt } from './prompt';
import { READING_SCHEMA, VEDIC_READING_SCHEMA } from './schema';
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
	const chart = buildChart({ jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, timeKnown: true, settings: DEFAULT_SETTINGS });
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
const pieces = (s: string, n: number) => Array.from({ length: n }, (_, i) => s.slice((i * s.length) / n, ((i + 1) * s.length) / n));
/** A counter for the day's readings: records each take's limit and give-back; `ok` false means the day's limit is reached. */
function usage(ok = true) {
	const takes: number[] = [];
	let backs = 0;
	return { takes, backs: () => backs, take: async (limit: number) => (takes.push(limit), ok), giveBack: async () => void backs++ };
}
type Access = { userId: string; plan: boolean } | null;
const PLAN: Access = { userId: 'u1', plan: true };
const FREE: Access = { userId: 'u1', plan: false };
const deps = (
	stream: (p: Prompt, s: AbortSignal) => AsyncIterable<string>,
	off = false,
	access: Access = PLAN,
	u: { take(limit: number): Promise<boolean>; giveBack(): Promise<void> } = usage()
) => ({ off, stream, signal: new AbortController().signal, access, usage: u });
const events = async (r: Response): Promise<ReadingEvent[]> => (await r.text()).trim().split('\n').map((l) => JSON.parse(l));

describe('handleReading', () => {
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
		const r = await handleReading('x'.repeat(40_000), deps(fake([]).stream));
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

	it('gives Claude the pair\'s sign names in the visitor\'s language', async () => {
		const { pairA, pairB } = await pairFixture();
		const f = fake([text]);
		const pairBody = JSON.stringify(pairRequest(pairA, pairB, findCrossAspects(pairA, pairB), 'love', 'ru'));
		await (await handleReading(pairBody, deps(f.stream))).text();
		const names = pairLabels(pairA, pairB, ru);
		expect(f.calls[0].system).toContain(`"${names.a}" and "${names.b}"`);
	});

	it('gives Claude the Western schema for a natal chart', async () => {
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
			sections: [{ heading: 'Сила', basis: [], paragraphs: ['Для одного是 простая мысль'], strengths: [], watchOut: [] }],
			summary: 'Итог的 здесь'
		};
		const r = await handleReading(body, deps(fake([JSON.stringify(slipped)]).stream));
		expect(JSON.stringify(await events(r))).not.toMatch(/[是的]/);
	});

	it('never logs the chart or the reading', async () => {
		const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
		await (await handleReading(body, deps(fake([text.slice(0, 80)], new Error('boom')).stream))).text();
		await (await handleReading(body, deps(fake([], new Error('early')).stream))).text();
		const printed = spies.flatMap((s) => s.mock.calls.flat()).map(String).join('\n');
		expect(printed).not.toMatch(/Strong outside|PLANETS|Gemini|boom|early/);
	});
});

describe('handleReading: the account gate', () => {
	const pairBody = async () => {
		const { pairA, pairB } = await pairFixture();
		return JSON.stringify(pairRequest(pairA, pairB, findCrossAspects(pairA, pairB), 'love', 'en'));
	};

	it('answers 401 without an account, before looking at the body, and never calls the model', async () => {
		const f = fake([text]);
		const u = usage();
		for (const raw of [body, '{oops', 'x'.repeat(40_000)]) {
			const r = await handleReading(raw, deps(f.stream, true, null, u));
			expect(r.status).toBe(401);
			expect(await r.json()).toEqual({ error: 'sign_in' });
			expect(r.headers.get('cache-control')).toBe('no-store');
		}
		expect(f.calls).toHaveLength(0);
		expect(u.takes).toHaveLength(0);
	});

	it('answers 400 for a bad body from an account, before 503 and before counting', async () => {
		const u = usage();
		const r = await handleReading('{oops', deps(fake([]).stream, true, FREE, u));
		expect(r.status).toBe(400);
		expect(u.takes).toHaveLength(0);
	});

	it('answers 503 when readings are off, counting nothing', async () => {
		const u = usage();
		const f = fake([text]);
		const r = await handleReading(body, deps(f.stream, true, FREE, u));
		expect(r.status).toBe(503);
		expect(u.takes).toHaveLength(0);
		expect(f.calls).toHaveLength(0);
	});

	it('answers 402 to a free account asking for a pair, a Vedic or a sky reading, counting nothing', async () => {
		const { skyFixture } = await import('./skyFixture');
		const u = usage();
		const f = fake([text]);
		for (const raw of [await pairBody(), JSON.stringify(knownTime('work', 'en')), JSON.stringify(skyFixture())]) {
			const r = await handleReading(raw, deps(f.stream, false, FREE, u));
			expect(r.status).toBe(402);
			expect(await r.json()).toEqual({ error: 'plan' });
			expect(r.headers.get('cache-control')).toBe('no-store');
		}
		expect(u.takes).toHaveLength(0);
		expect(f.calls).toHaveLength(0);
	});

	it('gives a free account a single chart with the short prompt, 3 a day', async () => {
		const f = fake([text]);
		const u = usage();
		const r = await handleReading(body, deps(f.stream, false, FREE, u));
		expect(r.status).toBe(200);
		expect(r.headers.get('x-natal-reading')).toBe('short');
		await r.text();
		expect(u.takes).toEqual([3]);
		expect(f.calls[0].system).toContain(RULE_LENGTH_SHORT);
		expect(f.calls[0].system).not.toContain(RULE_LENGTH);
	});

	it('gives the plan the full prompt, 30 a day, and every mode', async () => {
		const f = fake([text]);
		const u = usage();
		const r = await handleReading(body, deps(f.stream, false, PLAN, u));
		expect(r.headers.get('x-natal-reading')).toBe('full');
		await r.text();
		expect(u.takes).toEqual([30]);
		expect(f.calls[0].system).toContain(RULE_LENGTH);
		expect(f.calls[0].system).not.toContain(RULE_LENGTH_SHORT);
		const p = await handleReading(await pairBody(), deps(fake([text]).stream, false, PLAN, u));
		expect(p.status).toBe(200);
		expect(p.headers.get('x-natal-reading')).toBe('full');
		await p.text();
		expect(u.takes).toEqual([30, 30]);
	});

	it('answers 429 with the plan flag when the day is used up, never calling the model', async () => {
		for (const access of [FREE, PLAN]) {
			const f = fake([text]);
			const r = await handleReading(body, deps(f.stream, false, access, usage(false)));
			expect(r.status).toBe(429);
			expect(await r.json()).toEqual({ error: 'limit', plan: access!.plan });
			expect(r.headers.get('cache-control')).toBe('no-store');
			expect(f.calls).toHaveLength(0);
		}
	});

	it('gives the count back once when the model fails before its first words', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const u = usage();
		const r = await handleReading(body, deps(fake([], new Error('down')).stream, false, FREE, u));
		expect(r.status).toBe(503);
		expect(u.backs()).toBe(1);
		const empty = usage();
		expect((await handleReading(body, deps(fake([]).stream, false, FREE, empty))).status).toBe(503);
		expect(empty.backs()).toBe(1);
	});

	// Going away before the first words is the visitor's own doing: the reading was asked for, so it counts.
	it('keeps the count when the visitor goes away before the first words', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const away = new AbortController();
		const stream = async function* (_p: Prompt, signal: AbortSignal) {
			away.abort();
			if (signal.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
			yield text;
		};
		const thrown = usage();
		const r = await handleReading(body, { ...deps(stream, false, FREE, thrown), signal: away.signal });
		expect(r.status).toBe(503);
		expect(thrown.backs()).toBe(0);
		// The same when the stream just ends because the visitor went away.
		const away2 = new AbortController();
		const ends = async function* () {
			away2.abort();
		};
		const ended = usage();
		await handleReading(body, { ...deps(ends, false, FREE, ended), signal: away2.signal });
		expect(ended.backs()).toBe(0);
	});

	it('keeps the count when the stream fails mid-way', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const u = usage();
		const r = await handleReading(body, deps(fake([text.slice(0, 80)], new Error('boom')).stream, false, FREE, u));
		await r.text();
		expect(u.backs()).toBe(0);
	});
});

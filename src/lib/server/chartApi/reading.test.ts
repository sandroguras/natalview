import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Reading } from '$lib/reading/types';
import type { Prompt } from '../reading/prompt';
import { chartReadingStream, handleChartReading } from './reading';

/** The SDK's client options, as the stream built them. */
const clients = vi.hoisted(() => [] as { maxRetries?: number; timeout?: number }[]);
vi.mock('@anthropic-ai/sdk', () => ({
	default: class {
		constructor(opts: { maxRetries?: number; timeout?: number }) {
			clients.push(opts);
		}
		messages = {
			stream: () => ({
				async *[Symbol.asyncIterator]() {
					yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'x' } };
				},
				finalMessage: async () => ({ stop_reason: 'end_turn' })
			})
		};
	}
}));

const KEY = 'secret';
const AUTH = `Bearer ${KEY}`;
const reading: Reading = {
	sections: [
		{ heading: 'Strong outside', basis: [], paragraphs: ['One \u662f two.'], strengths: [], watchOut: [] },
		{ heading: 'A builder', basis: [], paragraphs: ['Two.'], strengths: [], watchOut: [] }
	],
	summary: 'Sum \u662f done.'
};
const text = JSON.stringify(reading);
const BERLIN = { id: 2950159, name: 'Berlin, Germany', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' };
const person = { date: '1990-05-17', time: '14:25', place: BERLIN };
const other = { date: '1988-12-02', time: null, place: BERLIN };
const single = { mode: 'single', topic: 'love', lang: 'en', person };
const pair = { mode: 'pair', topic: 'friendship', lang: 'en', a: person, b: other };

afterEach(() => vi.restoreAllMocks());

function fake(chunks: string[], fail?: Error, failFirst = false) {
	const calls: Prompt[] = [];
	const stream = async function* (p: Prompt) {
		calls.push(p);
		if (failFirst && fail) throw fail;
		for (const c of chunks) yield c;
		if (fail) throw fail;
	};
	return { stream, calls };
}
const pieces = (s: string, n: number) => Array.from({ length: n }, (_, i) => s.slice((i * s.length) / n, ((i + 1) * s.length) / n));
const deps = (stream: (p: Prompt, s: AbortSignal) => AsyncIterable<string>, off = false) => ({ key: KEY, off, stream });
const call = (body: unknown, d = deps(fake([text]).stream), auth: string | null = AUTH) =>
	handleChartReading(typeof body === 'string' ? body : JSON.stringify(body), auth, d);

describe('handleChartReading', () => {
	it('401 without the key', async () => {
		expect((await call(single, undefined, null)).status).toBe(401);
		expect((await call(single, undefined, 'Bearer nope')).status).toBe(401);
	});

	it('400 for a body over 4000 chars, bad JSON, an unknown mode, a topic not in the list, a refused language', async () => {
		expect((await call('x'.repeat(4001))).status).toBe(400);
		expect((await call('{oops')).status).toBe(400);
		expect((await call({ ...single, mode: 'vedic' })).status).toBe(400);
		expect((await call({ ...single, topic: 'year' })).status).toBe(400);
		expect((await call({ ...pair, topic: 'personality' })).status).toBe(400);
		expect((await call({ ...single, lang: 'xx' })).status).toBe(400);
		expect((await call({ ...single, person: null })).status).toBe(400);
	});

	it('400 for a person whose time falls in a clock gap', async () => {
		const r = await call({ ...single, person: { ...person, date: '2021-03-28', time: '02:30' } });
		expect(r.status).toBe(400);
		expect(await r.json()).toEqual({ error: 'bad_request' });
	});

	it('single: 200 with cleaned sections and summary, and a prompt with no birth date', async () => {
		const f = fake(pieces(text, 7));
		const r = await call(single, deps(f.stream));
		expect(r.status).toBe(200);
		const out = await r.json();
		expect(out.status).toBe('ok');
		expect(out.reading.sections).toHaveLength(2);
		expect(out.reading.sections[0].paragraphs[0]).not.toMatch(/\p{Script=Han}/u);
		expect(out.reading.summary).not.toMatch(/\p{Script=Han}/u);
		expect(f.calls).toHaveLength(1);
		const prompt = f.calls[0].system + f.calls[0].user;
		expect(prompt).not.toContain('1990');
		expect(prompt).not.toContain('Berlin');
	});

	it('pair: 200, the prompt names the pair by Sun signs', async () => {
		const f = fake([text]);
		const r = await call(pair, deps(f.stream));
		expect(r.status).toBe(200);
		expect((await r.json()).reading.sections).toHaveLength(2);
		const prompt = f.calls[0].system + f.calls[0].user;
		expect(prompt).toContain('Taurus');
		expect(prompt).toContain('Sagittarius');
		expect(prompt).not.toContain('1988');
	});

	it('503 and no model call when off', async () => {
		const f = fake([text]);
		const r = await call(single, deps(f.stream, true));
		expect(r.status).toBe(503);
		expect(await r.json()).toEqual({ error: 'unavailable' });
		expect(f.calls).toHaveLength(0);
	});

	it('503 when the stream throws before or midway, logging only the kind', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const err = new Error('birth 1990-05-17 Berlin');
		expect((await call(single, deps(fake([text], err, true).stream))).status).toBe(503);
		expect((await call(single, deps(fake([text.slice(0, 40)], err).stream))).status).toBe(503);
		expect(JSON.stringify(log.mock.calls)).not.toMatch(/1990|Berlin/);
	});

	it('503 when the JSON never completes or the stream is empty', async () => {
		expect((await call(single, deps(fake([text.slice(0, text.length - 10)]).stream))).status).toBe(503);
		expect((await call(single, deps(fake([]).stream))).status).toBe(503);
	});

	it('the bot’s stream calls Claude without retries: a slow failure must leave the bot time to answer', async () => {
		clients.length = 0;
		const chunks: string[] = [];
		for await (const c of chartReadingStream('k')({ system: 's', user: 'u', schema: {} } as unknown as Prompt, new AbortController().signal)) chunks.push(c);
		expect(chunks).toEqual(['x']);
		expect(clients).toHaveLength(1);
		expect(clients[0].maxRetries).toBe(0);
	});
});

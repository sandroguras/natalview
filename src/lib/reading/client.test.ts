import { describe, expect, it } from 'vitest';
import { fetchReading } from './client';
import type { ReadingEvent, ReadingRequest, ReadingSection } from './types';

const req = { mode: 'single', topic: 'love', locale: 'en' } as unknown as ReadingRequest;
const section = (heading: string): ReadingSection => ({ heading, basis: [], paragraphs: ['p'], strengths: [], watchOut: [] });
const line = (e: ReadingEvent) => JSON.stringify(e) + '\n';

/** A fetch that answers with `status` and a body arriving in the given chunks. */
function fakeFetch(status: number, chunks: string[] = [], opts: { hang?: boolean; headers?: Record<string, string> } = {}) {
	const sent: { url: string; init: RequestInit }[] = [];
	const impl = async (url: string, init: RequestInit) => {
		sent.push({ url, init });
		const enc = new TextEncoder();
		const body = new ReadableStream<Uint8Array>({
			async start(c) {
				for (const ch of chunks) c.enqueue(enc.encode(ch));
				if (opts.hang) {
					init.signal?.addEventListener('abort', () => c.error(new DOMException('aborted', 'AbortError')));
					return;
				}
				c.close();
			}
		});
		return new Response(body, { status, headers: opts.headers });
	};
	return { impl: impl as unknown as typeof fetch, sent };
}

async function run(f: ReturnType<typeof fakeFetch>, signal = new AbortController().signal) {
	const got: ReadingEvent[] = [];
	const outcome = await fetchReading(req, (e) => got.push(e), signal, f.impl);
	return { got, outcome };
}

describe('fetchReading', () => {
	it('posts the request as JSON to the endpoint', async () => {
		const f = fakeFetch(200, [line({ t: 'end' })]);
		await run(f);
		expect(f.sent[0].url).toBe('/api/reading');
		expect(f.sent[0].init.method).toBe('POST');
		expect(JSON.parse(f.sent[0].init.body as string)).toEqual(req);
	});

	it('delivers lines split across chunks whole and in order', async () => {
		const all = line({ t: 'section', section: section('One') }) + line({ t: 'section', section: section('Two') }) + line({ t: 'summary', text: 'S' }) + line({ t: 'end' });
		const chunks = [all.slice(0, 13), all.slice(13, 60), all.slice(60, 61), all.slice(61)];
		const { got, outcome } = await run(fakeFetch(200, chunks));
		expect(got.map((e) => e.t)).toEqual(['section', 'section', 'summary', 'end']);
		expect(outcome).toBe('done');
	});

	it('reports a reading that stopped with an error line, keeping what came before', async () => {
		const { got, outcome } = await run(fakeFetch(200, [line({ t: 'section', section: section('One') }), line({ t: 'error' })]));
		expect(got.map((e) => e.t)).toEqual(['section', 'error']);
		expect(outcome).toBe('stopped');
	});

	it('reports a body that ends without an end line as stopped', async () => {
		expect((await run(fakeFetch(200, [line({ t: 'section', section: section('One') })]))).outcome).toBe('stopped');
	});

	it.each([[429, 'busy'], [503, 'unavailable'], [400, 'error'], [500, 'error'], [401, 'sign_in'], [402, 'plan']] as const)('maps status %i to %s', async (status, outcome) => {
		expect((await run(fakeFetch(status))).outcome).toBe(outcome);
	});

	it('maps a 429 whose body says the day\u2019s limit is used to limit, and any other 429 to busy', async () => {
		expect((await run(fakeFetch(429, [JSON.stringify({ error: 'limit', plan: false })]))).outcome).toBe('limit');
		expect((await run(fakeFetch(429, ['<html>Too many requests</html>']))).outcome).toBe('busy');
		expect((await run(fakeFetch(429, [JSON.stringify({ error: 'other' })]))).outcome).toBe('busy');
	});

	it('says whether the day\u2019s limit was the plan\u2019s', async () => {
		const answers: { short: boolean; plan: boolean | null }[] = [];
		const f = fakeFetch(429, [JSON.stringify({ error: 'limit', plan: true })]);
		await fetchReading(req, () => {}, new AbortController().signal, f.impl, (a) => answers.push(a));
		expect(answers).toEqual([{ short: false, plan: true }]);
	});

	it.each([['short', true], ['full', false]] as const)('reports a %s reading from the x-natal-reading header', async (kind, short) => {
		const answers: { short: boolean; plan: boolean | null }[] = [];
		const f = fakeFetch(200, [line({ t: 'end' })], { headers: { 'x-natal-reading': kind } });
		await fetchReading(req, () => {}, new AbortController().signal, f.impl, (a) => answers.push(a));
		expect(answers).toEqual([{ short, plan: null }]);
	});

	it('reports a network failure as an error', async () => {
		const impl = (async () => {
			throw new TypeError('Failed to fetch');
		}) as unknown as typeof fetch;
		expect(await fetchReading(req, () => {}, new AbortController().signal, impl)).toBe('error');
	});

	it('stops quietly when aborted mid-stream', async () => {
		const ac = new AbortController();
		const got: ReadingEvent[] = [];
		const done = fetchReading(req, (e) => {
			got.push(e);
			ac.abort();
		}, ac.signal, fakeFetch(200, [line({ t: 'section', section: section('One') }), line({ t: 'section', section: section('Two') })], { hang: true }).impl);
		expect(await done).toBe('aborted');
		expect(got).toHaveLength(1);
	});
});

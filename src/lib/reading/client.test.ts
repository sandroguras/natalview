import { describe, expect, it, vi } from 'vitest';
import { readingAccess } from './access.svelte';
import { fetchReading } from './client';
import type { ReadingEvent, ReadingRequest, ReadingSection } from './types';

const req = { mode: 'single', topic: 'love', locale: 'en' } as unknown as ReadingRequest;
const section = (heading: string): ReadingSection => ({
	heading,
	basis: [],
	paragraphs: ['p'],
	strengths: [],
	watchOut: []
});
const line = (e: ReadingEvent) => JSON.stringify(e) + '\n';

/** A fetch that answers with `status` and a body arriving in the given chunks. */
function fakeFetch(status: number, chunks: string[] = [], opts: { hang?: boolean } = {}) {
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
		return new Response(body, { status });
	};
	return { impl: impl as unknown as typeof fetch, sent };
}

async function run(f: ReturnType<typeof fakeFetch>, signal = new AbortController().signal) {
	const got: ReadingEvent[] = [];
	const outcome = await fetchReading(req, (e) => got.push(e), signal, f.impl);
	return { got, outcome };
}

describe('fetchReading', () => {
	it('refreshes a changed disclosure without resubmitting the chart', async () => {
		const f = fakeFetch(409);
		const lookup = vi.fn(async () => Response.json('deepseek'));
		vi.stubGlobal('fetch', lookup);
		readingAccess.provider = 'claude';
		try {
			expect((await run(f)).outcome).toBe('unavailable');
			expect(f.sent).toHaveLength(1);
			expect(new Headers(f.sent[0].init.headers).get('x-reading-provider')).toBe('claude');
			expect(lookup).toHaveBeenCalledOnce();
			expect(lookup).toHaveBeenCalledWith('/api/reading-access', expect.objectContaining({ cache: 'no-store' }));
			expect(readingAccess.provider).toBe('deepseek');
		} finally {
			vi.unstubAllGlobals();
			readingAccess.provider = null;
		}
	});
	it('posts the request as JSON to the endpoint', async () => {
		const f = fakeFetch(200, [line({ t: 'end' })]);
		await run(f);
		expect(f.sent[0].url).toBe('/api/reading');
		expect(f.sent[0].init.method).toBe('POST');
		expect(JSON.parse(f.sent[0].init.body as string)).toEqual(req);
	});

	it('delivers lines split across chunks whole and in order', async () => {
		const all =
			line({ t: 'section', section: section('One') }) +
			line({ t: 'section', section: section('Two') }) +
			line({ t: 'summary', text: 'S' }) +
			line({ t: 'end' });
		const chunks = [all.slice(0, 13), all.slice(13, 60), all.slice(60, 61), all.slice(61)];
		const { got, outcome } = await run(fakeFetch(200, chunks));
		expect(got.map((e) => e.t)).toEqual(['section', 'section', 'summary', 'end']);
		expect(outcome).toBe('done');
	});

	it('reports a reading that stopped with an error line, keeping what came before', async () => {
		const { got, outcome } = await run(
			fakeFetch(200, [line({ t: 'section', section: section('One') }), line({ t: 'error' })])
		);
		expect(got.map((e) => e.t)).toEqual(['section', 'error']);
		expect(outcome).toBe('stopped');
	});

	it('reports a body that ends without an end line as stopped', async () => {
		expect((await run(fakeFetch(200, [line({ t: 'section', section: section('One') })]))).outcome).toBe('stopped');
	});

	it.each([
		[429, 'busy'],
		[503, 'unavailable'],
		[400, 'error'],
		[500, 'error']
	] as const)('maps status %i to %s', async (status, outcome) => {
		expect((await run(fakeFetch(status))).outcome).toBe(outcome);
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
		const done = fetchReading(
			req,
			(e) => {
				got.push(e);
				ac.abort();
			},
			ac.signal,
			fakeFetch(
				200,
				[line({ t: 'section', section: section('One') }), line({ t: 'section', section: section('Two') })],
				{ hang: true }
			).impl
		);
		expect(await done).toBe('aborted');
		expect(got).toHaveLength(1);
	});
});

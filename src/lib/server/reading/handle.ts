// The reading endpoint's logic, apart from SvelteKit and the SDK so it can be tested with a fake model.
// Nothing is stored, and nothing about the chart or the reading is logged.
import type { ReadingEvent } from '$lib/reading/types';
import { buildPrompt, type Prompt } from './prompt';
import { SectionScanner } from './scanner';
import { MAX_BODY_CHARS, parseReadingRequest } from './validate';

export interface ReadingDeps {
	/** True when readings are switched off (READING_OFF, or no API key). */
	off: boolean;
	/** The model's answer as text chunks; throws on any API failure. */
	stream: (p: Prompt, signal: AbortSignal) => AsyncIterable<string>;
	/** Aborted when the visitor goes away. */
	signal: AbortSignal;
}

const json = (status: number, error: string) =>
	new Response(JSON.stringify({ error }), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** Only the kind of failure: an error's message could echo the request. */
const logFailure = (where: string, err: unknown) =>
	console.error(`reading: ${where}`, (err as Error)?.constructor?.name, (err as { status?: number })?.status);

export async function handleReading(raw: string, deps: ReadingDeps): Promise<Response> {
	if (raw.length > MAX_BODY_CHARS) return json(400, 'bad_request');
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return json(400, 'bad_request');
	}
	const req = parseReadingRequest(body);
	if (!req) return json(400, 'bad_request');
	if (deps.off) return json(503, 'unavailable');

	const chunks = deps.stream(buildPrompt(req), deps.signal)[Symbol.asyncIterator]();
	// Wait for the first words before answering 200: a refused key, a spent credit or an outage is a plain 503.
	let first: IteratorResult<string>;
	try {
		first = await chunks.next();
	} catch (err) {
		logFailure('before the first words', err);
		return json(503, 'unavailable');
	}
	if (first.done) return json(503, 'unavailable');

	const encoder = new TextEncoder();
	const body$ = new ReadableStream<Uint8Array>({
		async start(controller) {
			const send = (e: ReadingEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + '\n'));
			const scanner = new SectionScanner();
			try {
				for (const s of scanner.push(first.value)) send({ t: 'section', section: s });
				for (let next = await chunks.next(); !next.done; next = await chunks.next()) {
					if (deps.signal.aborted) break;
					for (const s of scanner.push(next.value)) send({ t: 'section', section: s });
				}
				if (!deps.signal.aborted) {
					const reading = scanner.finish();
					if (reading) {
						send({ t: 'summary', text: reading.summary });
						send({ t: 'end' });
					} else send({ t: 'error' });
				}
			} catch (err) {
				if (!deps.signal.aborted) {
					logFailure('mid-way', err);
					send({ t: 'error' });
				}
			}
			controller.close();
		}
	});
	return new Response(body$, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' } });
}

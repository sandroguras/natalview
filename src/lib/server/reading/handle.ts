// The reading endpoint's logic, apart from SvelteKit and the SDK so it can be tested with a fake model.
// Nothing is stored, and nothing about the chart or the reading is logged.
import type { ReadingEvent, ReadingRequest } from '$lib/reading/types';
import { loadMessages } from '$lib/i18n';
import { buildPrompt, pairNames, personName, type Prompt, type PairNames } from './prompt';
import { buildVedicPrompt } from './vedicPrompt';
import { buildSkyPrompt } from './skyPrompt';
import { buildCityPrompt } from './cityPrompt';
import { buildQuestionPrompt } from './questionPrompt';
import { cleanReadingText, cleanSection } from './clean';
import { SectionScanner } from './scanner';
import { MAX_BODY_CHARS, parseReadingRequest } from './validate';

export interface ReadingDeps {
	/** True when readings are switched off (READING_OFF, or no API key). */
	off: boolean;
	/** The model's answer as text chunks; throws on any API failure. */
	stream: (
		p: Prompt,
		signal: AbortSignal,
		req: ReadingRequest,
		names?: PairNames,
		language?: string
	) => AsyncIterable<string>;
	/** Aborted when the visitor goes away. */
	signal: AbortSignal;
}

const json = (status: number, error: string) =>
	new Response(JSON.stringify({ error }), {
		status,
		headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
	});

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
	// Reading-only language tags do not create site locales or determine regional access.
	let language: string | undefined;
	if (body && typeof body === 'object' && 'locale' in body && typeof body.locale === 'string') {
		switch (body.locale) {
			case 'zh-Hans':
			case 'zh-CN':
				language = 'zh-Hans';
				break;
			case 'zh-Hant':
			case 'zh-TW':
			case 'zh-HK':
				language = 'zh-Hant';
				break;
			case 'yue':
			case 'yue-HK':
				language = 'yue';
				break;
		}
		if (language) body.locale = 'zh';
	}
	const req = parseReadingRequest(body);
	if (!req) return json(400, 'bad_request');
	if (deps.off) return json(503, 'unavailable');

	// Our own abort: the request's signal does not fire once its body was read (SvelteKit on Node), so a visitor who
	// goes away is noticed by the response stream being cancelled, and that stops the model too.
	const ac = new AbortController();
	const stop = () => ac.abort();
	if (deps.signal.aborted) stop();
	else deps.signal.addEventListener('abort', stop, { once: true });
	const gone = ac.signal;

	// A pair is named by its Sun signs in the visitor's language, worked out here from the charts (never sent in).
	// A saved person's single chart is named the same way, by their Sun sign.
	const names =
		req.mode === 'pair'
			? pairNames(req.a, req.b, await loadMessages(req.locale))
			: (req.mode === 'single' || req.mode === 'question') && req.marks
				? personName(req.chart, await loadMessages(req.locale))
				: undefined;
	const prompt =
		req.mode === 'vedic'
			? buildVedicPrompt(req)
			: req.mode === 'sky'
				? buildSkyPrompt(req)
				: req.mode === 'city'
					? buildCityPrompt(req)
					: req.mode === 'question'
						? buildQuestionPrompt(req, names?.a ?? null)
						: buildPrompt(req, names);
	const chunks = deps.stream(prompt, gone, req, names, language)[Symbol.asyncIterator]();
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
			const send = (e: ReadingEvent) => {
				if (!gone.aborted) controller.enqueue(encoder.encode(JSON.stringify(e) + '\n'));
			};
			const scanner = new SectionScanner(prompt.schema);
			try {
				for (const s of scanner.push(first.value)) send({ t: 'section', section: cleanSection(s, req.locale) });
				for (let next = await chunks.next(); !next.done; next = await chunks.next()) {
					if (gone.aborted) break;
					for (const s of scanner.push(next.value))
						send({ t: 'section', section: cleanSection(s, req.locale) });
				}
				if (!gone.aborted) {
					const reading = scanner.finish();
					if (reading) {
						send({ t: 'summary', text: cleanReadingText(reading.summary, req.locale) });
						send({ t: 'end' });
					} else send({ t: 'error' });
				}
			} catch (err) {
				if (!gone.aborted) {
					logFailure('mid-way', err);
					send({ t: 'error' });
				}
			}
			if (!gone.aborted) controller.close();
		},
		cancel() {
			stop();
		}
	});
	return new Response(body$, {
		headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' }
	});
}

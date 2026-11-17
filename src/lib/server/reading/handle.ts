// The reading endpoint's logic, apart from SvelteKit and the SDK so it can be tested with a fake model.
// Nothing is stored, and nothing about the chart or the reading is logged.
import type { ReadingEvent } from '$lib/reading/types';
import { loadMessages } from '$lib/i18n';
import { buildPrompt, pairNames, personName, type Prompt } from './prompt';
import { FREE_DAILY, PLAN_DAILY } from '$lib/server/billing/usage';
import { buildVedicPrompt } from './vedicPrompt';
import { buildSkyPrompt } from './skyPrompt';
import { cleanReadingText, cleanSection } from './clean';
import { SectionScanner } from './scanner';
import { MAX_BODY_CHARS, parseReadingRequest } from './validate';

export interface ReadingDeps {
	/** True when readings are switched off (READING_OFF, or no API key). */
	off: boolean;
	/** The model's answer as text chunks; throws on any API failure. */
	stream: (p: Prompt, signal: AbortSignal) => AsyncIterable<string>;
	/** Aborted when the visitor goes away. */
	signal: AbortSignal;
	/** Who asks: null without an account. `plan` is whether they have the monthly plan. */
	access: { userId: string; plan: boolean } | null;
	/** The day's reading count for this user: `take` counts one if the limit allows, `giveBack` returns it. */
	usage: { take(limit: number): Promise<boolean>; giveBack(): Promise<void> };
}


const json = (status: number, error: string, extra: Record<string, unknown> = {}) =>
	new Response(JSON.stringify({ error, ...extra }), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** Only the kind of failure: an error's message could echo the request. */
const logFailure = (where: string, err: unknown) =>
	console.error(`reading: ${where}`, (err as Error)?.constructor?.name, (err as { status?: number })?.status);

export async function handleReading(raw: string, deps: ReadingDeps): Promise<Response> {
	// Answer order: no account (401), a bad body (400), readings off (503), a mode the account lacks (402), the day's
	// limit (429). A caller without an account learns nothing about the request shape, and nothing is counted for a
	// refused or switched-off reading.
	if (!deps.access) return json(401, 'sign_in');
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
	const { plan } = deps.access;
	if (!plan && req.mode !== 'single') return json(402, 'plan');
	if (!(await deps.usage.take(plan ? PLAN_DAILY : FREE_DAILY))) return json(429, 'limit', { plan });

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
			: req.mode === 'single' && req.marks
				? personName(req.chart, await loadMessages(req.locale))
				: undefined;
	const prompt = req.mode === 'vedic' ? buildVedicPrompt(req) : req.mode === 'sky' ? buildSkyPrompt(req) : buildPrompt(req, names, { short: !plan });
	const chunks = deps.stream(prompt, gone)[Symbol.asyncIterator]();
	// Wait for the first words before answering 200: a refused key, a spent credit or an outage is a plain 503, and the
	// count goes back. Not when the visitor went away meanwhile: that reading was asked for, and its stop is theirs.
	let first: IteratorResult<string>;
	try {
		first = await chunks.next();
	} catch (err) {
		if (!gone.aborted) {
			logFailure('before the first words', err);
			await deps.usage.giveBack();
		}
		return json(503, 'unavailable');
	}
	if (first.done) {
		if (!gone.aborted) await deps.usage.giveBack();
		return json(503, 'unavailable');
	}

	const encoder = new TextEncoder();
	const body$ = new ReadableStream<Uint8Array>({
		async start(controller) {
			const send = (e: ReadingEvent) => {
				if (!gone.aborted) controller.enqueue(encoder.encode(JSON.stringify(e) + '\n'));
			};
			const scanner = new SectionScanner();
			try {
				for (const s of scanner.push(first.value)) send({ t: 'section', section: cleanSection(s, req.locale) });
				for (let next = await chunks.next(); !next.done; next = await chunks.next()) {
					if (gone.aborted) break;
					for (const s of scanner.push(next.value)) send({ t: 'section', section: cleanSection(s, req.locale) });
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
	return new Response(body$, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-natal-reading': plan ? 'full' : 'short' } });
}

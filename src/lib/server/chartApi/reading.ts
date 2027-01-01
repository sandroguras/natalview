// A finished AI reading as JSON, for the Telegram bot: the chart is cast here from the birth details, then the same
// prompt, scanner and cleaning as the page's reading. Nothing is stored, and nothing about the request is logged.
import { initCharts } from '$lib/astro/ephemeris';
import { findCrossAspects } from '$lib/astro/synastry';
import type { Chart } from '$lib/astro/types';
import { PAIR_TOPICS, type PairTopic } from '$lib/content/pair';
import { loadMessages } from '$lib/i18n';
import { pairRequest, singleRequest } from '$lib/reading/payload';
import { READING_TOPICS, type ReadingTopic } from '$lib/reading/types';
import { streamReadingText } from '../reading/claude';
import { cleanReadingText, cleanSection } from '../reading/clean';
import { buildPrompt, pairNames, type Prompt } from '../reading/prompt';
import { SectionScanner } from '../reading/scanner';
import { castRequest, isObject, parseChartRequest } from './compute';
import { authorized, json, logFailure } from './handle';

/** A pair is two people with their places: still a small body. */
export const MAX_READING_BODY_CHARS = 4000;

export interface ChartReadingDeps {
	key: string;
	/** True when readings are switched off (READING_OFF, or no API key). */
	off: boolean;
	/** The model's answer as text chunks; throws on any API failure. */
	stream: (p: Prompt, signal: AbortSignal) => AsyncIterable<string>;
}

const BAD = () => json(400, { error: 'bad_request' });

/**
 * The model call for this endpoint: one try, no retries. The bot waits a fixed time for the reading, so a retry after
 * a slow failure would only use up the time the bot needs to tell the person.
 */
export const chartReadingStream =
	(apiKey: string): ChartReadingDeps['stream'] =>
	(prompt, signal) =>
		streamReadingText(prompt, apiKey, signal, 0);

/**
 * POST /api/chart-reading: `{ mode: 'single', topic, lang, person }` or `{ mode: 'pair', topic, lang, a, b }`, each
 * person `{ date, time, place, overlap? }` as for /api/chart. Answers `{ status: 'ok', reading }`, 400 for a body or
 * a cast that is not ok, 503 when readings are off or the model gave no complete reading.
 */
export async function handleChartReading(raw: string, auth: string | null, deps: ChartReadingDeps): Promise<Response> {
	if (!authorized(auth, deps.key)) return json(401, { error: 'unauthorized' });
	if (raw.length > MAX_READING_BODY_CHARS) return BAD();
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return BAD();
	}
	if (!isObject(body)) return BAD();
	const { mode, topic, lang } = body;
	const people = mode === 'single' ? [body.person] : mode === 'pair' ? [body.a, body.b] : null;
	if (!people) return BAD();
	if (mode === 'single' ? !READING_TOPICS.includes(topic as ReadingTopic) : !PAIR_TOPICS.includes(topic as PairTopic))
		return BAD();
	const reqs = people.map((p) => (isObject(p) ? parseChartRequest({ ...p, lang }) : null));
	if (reqs.some((r) => !r)) return BAD();
	if (deps.off) return json(503, { error: 'unavailable' });

	let prompt: Prompt;
	let locale;
	try {
		await initCharts(...reqs.map((r) => r!));
		const charts: Chart[] = [];
		for (const r of reqs) {
			const cast = castRequest(r!);
			if (!cast.ok) return BAD();
			charts.push(cast.chart);
		}
		locale = reqs[0]!.lang;
		if (mode === 'single') prompt = buildPrompt(singleRequest(charts[0], topic as ReadingTopic, locale));
		else {
			const req = pairRequest(
				charts[0],
				charts[1],
				findCrossAspects(charts[0], charts[1]),
				topic as PairTopic,
				locale
			);
			if (req.mode !== 'pair') throw new Error('not a pair');
			prompt = buildPrompt(req, pairNames(req.a, req.b, await loadMessages(locale)));
		}
	} catch (err) {
		logFailure('reading prepare', err);
		return json(503, { error: 'unavailable' });
	}

	try {
		const scanner = new SectionScanner();
		for await (const chunk of deps.stream(prompt, new AbortController().signal)) scanner.push(chunk);
		const reading = scanner.finish();
		if (!reading) return json(503, { error: 'unavailable' });
		return json(200, {
			status: 'ok',
			reading: {
				sections: reading.sections.map((s) => cleanSection(s, locale)),
				summary: cleanReadingText(reading.summary, locale)
			}
		});
	} catch (err) {
		logFailure('reading model', err);
		return json(503, { error: 'unavailable' });
	}
}

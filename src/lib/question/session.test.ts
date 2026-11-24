import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('$lib/analytics', () => ({ track }));

const { buildChart } = await import('$lib/astro/chart');
const { initEphemeris } = await import('$lib/astro/ephemeris');
const { julianDayUT } = await import('$lib/astro/julian');
const { DEFAULT_SETTINGS } = await import('$lib/astro/types');
const { FIX_DATE, FIX_META } = await import('$lib/i18n/__fixtures__/inputs');
const { QuestionSession } = await import('./session.svelte');
const { QUESTIONS_KEY } = await import('./limit');
import type { Chart } from '$lib/astro/types';
import type { ReadingOutcome } from '$lib/reading/client';
import type { ReadingEvent, ReadingRequest } from '$lib/reading/types';

let chart: Chart;
let other: Chart;
beforeAll(async () => {
	await initEphemeris();
	const at = { jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, settings: DEFAULT_SETTINGS };
	chart = buildChart({ ...at, timeKnown: true });
	other = buildChart({ ...at, timeKnown: false });
});
beforeEach(() => track.mockClear());

const tick = () => new Promise((r) => setTimeout(r, 0));

function setup(now = 1_800_000_000_000) {
	const calls: { req: ReadingRequest; emit: (e: ReadingEvent) => void; finish: (o: ReadingOutcome) => void; signal: AbortSignal }[] = [];
	const fetcher = (req: ReadingRequest, onEvent: (e: ReadingEvent) => void, signal: AbortSignal) =>
		new Promise<ReadingOutcome>((resolve) => calls.push({ req, emit: onEvent, finish: resolve, signal }));
	const m = new Map<string, string>();
	const storage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
	const clock = { now };
	const s = new QuestionSession(fetcher, () => storage, () => clock.now);
	s.setSource(chart, 'en', false);
	return { s, calls, m, clock };
}

describe('QuestionSession', () => {
	it('sends the question with the chart, never a name, and shows the answer as it arrives', async () => {
		const { s, calls } = setup();
		expect(s.ask('  Why do I find it hard to rest?  ')).toBe(true);
		expect(calls[0].req).toMatchObject({ mode: 'question', locale: 'en', question: 'Why do I find it hard to rest?' });
		expect(calls[0].req).not.toHaveProperty('marks');
		expect(s.answers[0]).toMatchObject({ question: 'Why do I find it hard to rest?', status: 'writing' });
		calls[0].emit({ t: 'section', section: { heading: 'Rest', basis: [], paragraphs: ['p'], strengths: [], watchOut: [] } });
		calls[0].emit({ t: 'summary', text: 'Short.' });
		calls[0].finish('done');
		await tick();
		expect(s.answers[0]).toMatchObject({ status: 'done', summary: 'Short.' });
		expect(s.answers[0].sections).toHaveLength(1);
		expect(track).toHaveBeenCalledWith('question_ask', { mode: 'own' });
		expect(track).toHaveBeenCalledWith('question_done', { mode: 'own' });
	});

	it('asks about a saved person with marks', () => {
		const { s, calls } = setup();
		s.setSource(chart, 'ru', true);
		s.ask('Что ей важно?');
		expect(calls[0].req).toMatchObject({ mode: 'question', locale: 'ru', marks: true });
	});

	it('counts only written answers, keeps their times in this browser, and stops at 3', async () => {
		const { s, calls, m } = setup();
		for (let i = 0; i < 3; i++) {
			expect(s.left).toBe(3 - i);
			s.ask(`Question ${i}`);
			calls[i].finish('done');
			await tick();
		}
		expect(s.left).toBe(0);
		expect(JSON.parse(m.get(QUESTIONS_KEY)!)).toHaveLength(3);
		expect(m.get(QUESTIONS_KEY)).not.toContain('Question');
		expect(track).toHaveBeenCalledWith('question_limit', { mode: 'own' });
		expect(s.ask('One more')).toBe(false);
		expect(calls).toHaveLength(3);
	});

	it('gives a question back a day after its answer', async () => {
		const { s, calls, clock } = setup();
		for (let i = 0; i < 3; i++) {
			s.ask(`Q${i}`);
			calls[i].finish('done');
			await tick();
			clock.now += 60_000;
		}
		expect(s.left).toBe(0);
		clock.now += 24 * 60 * 60 * 1000 - 3 * 60_000;
		expect(s.left).toBe(1);
	});

	it('counts nothing for a failed answer, and asks it again on retry', async () => {
		const { s, calls } = setup();
		s.ask('Why?');
		calls[0].finish('busy');
		await tick();
		expect(s.answers[0]).toMatchObject({ status: 'failed', reason: 'busy' });
		expect(s.left).toBe(3);
		expect(track).toHaveBeenCalledWith('question_fail', { reason: 'busy', mode: 'own' });
		s.retry(s.answers[0].id);
		expect(calls).toHaveLength(2);
		expect(calls[1].req).toMatchObject({ question: 'Why?' });
		expect(s.answers).toHaveLength(1);
	});

	it('asks one question at a time, and nothing empty', () => {
		const { s, calls } = setup();
		expect(s.ask('   ')).toBe(false);
		s.ask('One');
		expect(s.ask('Two')).toBe(false);
		expect(calls).toHaveLength(1);
	});

	it('keeps the answers when the chart is saved as someone else, and asks the next one about them', () => {
		const { s, calls } = setup();
		s.ask('One');
		s.setSource(chart, 'en', true);
		expect(calls[0].signal.aborted).toBe(false);
		expect(s.answers).toHaveLength(1);
	});

	it('starts afresh for another chart or language, stopping the answer being written', () => {
		const { s, calls } = setup();
		s.ask('One');
		s.setSource(other, 'en', false);
		expect(calls[0].signal.aborted).toBe(true);
		expect(s.answers).toEqual([]);
		s.setSource(other, 'en', false);
		s.ask('Two');
		s.setSource(other, 'de', false);
		expect(calls[1].signal.aborted).toBe(true);
	});
});

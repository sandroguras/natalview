import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('$lib/analytics', () => ({ track }));

const { buildChart } = await import('$lib/astro/chart');
const { initEphemeris } = await import('$lib/astro/ephemeris');
const { julianDayUT } = await import('$lib/astro/julian');
const { DEFAULT_SETTINGS } = await import('$lib/astro/types');
const { FIX_DATE, FIX_META } = await import('$lib/i18n/__fixtures__/inputs');
const { ReadingSession } = await import('./session.svelte');
import type { Chart } from '$lib/astro/types';
import type { ReadingOutcome } from './client';
import type { ReadingEvent, ReadingRequest, ReadingSection } from './types';

let chart: Chart;
let other: Chart;
const section = (heading: string): ReadingSection => ({ heading, basis: [], paragraphs: ['p'], strengths: [], watchOut: [] });

beforeAll(async () => {
	await initEphemeris();
	const at = { jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, settings: DEFAULT_SETTINGS };
	chart = buildChart({ ...at, timeKnown: true });
	other = buildChart({ ...at, timeKnown: false });
});
beforeEach(() => track.mockClear());

/** A fetcher the test drives by hand: each call is recorded with its emit and finish handles. */
function fakeFetcher() {
	const calls: { req: ReadingRequest; emit: (e: ReadingEvent) => void; finish: (o: ReadingOutcome) => void; signal: AbortSignal }[] = [];
	const fetcher = (req: ReadingRequest, onEvent: (e: ReadingEvent) => void, signal: AbortSignal) =>
		new Promise<ReadingOutcome>((resolve) => calls.push({ req, emit: onEvent, finish: resolve, signal }));
	return { fetcher, calls };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

function session() {
	const f = fakeFetcher();
	const s = new ReadingSession(f.fetcher);
	s.setSource({ mode: 'single', chart }, 'en');
	return { s, ...f };
}

describe('ReadingSession', () => {
	it('fetches a topic once, however many buttons start it', () => {
		const { s, calls } = session();
		s.start('love', 'top');
		s.start('love', 'bottom');
		expect(calls).toHaveLength(1);
		expect(calls[0].req).toMatchObject({ mode: 'single', topic: 'love', locale: 'en' });
		expect(track).toHaveBeenCalledWith('reading_request', { topic: 'love', place: 'top', mode: 'single' });
	});

	it('shows sections as they arrive, then the summary, then done', async () => {
		const { s, calls } = session();
		s.start('love', 'top');
		expect(s.shown?.status).toBe('writing');
		calls[0].emit({ t: 'section', section: section('One') });
		expect(s.shown?.sections.map((x) => x.heading)).toEqual(['One']);
		calls[0].emit({ t: 'summary', text: 'Sum' });
		calls[0].emit({ t: 'end' });
		calls[0].finish('done');
		await tick();
		expect(s.shown).toMatchObject({ status: 'done', summary: 'Sum', reason: null });
		expect(track).toHaveBeenCalledWith('reading_done', { topic: 'love', mode: 'single' });
	});

	it('reports a busy site as a failure with its reason', async () => {
		const { s, calls } = session();
		s.start('work', 'top');
		calls[0].finish('busy');
		await tick();
		expect(s.shown).toMatchObject({ status: 'failed', reason: 'busy' });
		expect(track).toHaveBeenCalledWith('reading_fail', { reason: 'busy', mode: 'single' });
	});

	it('keeps the sections of a reading that stopped, and reports it as an error', async () => {
		const { s, calls } = session();
		s.start('work', 'top');
		calls[0].emit({ t: 'section', section: section('One') });
		calls[0].finish('stopped');
		await tick();
		expect(s.shown).toMatchObject({ status: 'failed', reason: 'stopped' });
		expect(s.shown?.sections).toHaveLength(1);
		expect(track).toHaveBeenCalledWith('reading_fail', { reason: 'error', mode: 'single' });
	});

	it('tries again after a failure', async () => {
		const { s, calls } = session();
		s.start('work', 'top');
		calls[0].finish('unavailable');
		await tick();
		s.retry();
		expect(calls).toHaveLength(2);
		expect(s.shown?.status).toBe('writing');
		expect(s.shown?.sections).toEqual([]);
	});

	it('keeps an earlier topic when another one is started', async () => {
		const { s, calls } = session();
		s.start('love', 'top');
		calls[0].emit({ t: 'section', section: section('Love') });
		calls[0].finish('done');
		await tick();
		s.start('work', 'view');
		expect(s.shown?.topic).toBe('work');
		expect(s.has('love')).toBe(true);
		s.start('love', 'view');
		expect(calls).toHaveLength(2);
		expect(s.shown?.sections.map((x) => x.heading)).toEqual(['Love']);
	});

	it('drops everything for a new chart, aborting the reading being written', async () => {
		const { s, calls } = session();
		s.start('love', 'top');
		calls[0].emit({ t: 'section', section: section('Old') });
		s.setSource({ mode: 'single', chart: other }, 'en');
		expect(calls[0].signal.aborted).toBe(true);
		expect(s.shown).toBeNull();
		expect(s.has('love')).toBe(false);
		calls[0].emit({ t: 'section', section: section('Late') });
		calls[0].finish('aborted');
		await tick();
		s.start('love', 'top');
		expect(s.shown?.sections).toEqual([]);
	});

	it('keeps readings when the same chart is set again', () => {
		const { s, calls } = session();
		s.start('love', 'top');
		s.setSource({ mode: 'single', chart }, 'en');
		expect(calls[0].signal.aborted).toBe(false);
		expect(s.has('love')).toBe(true);
	});

	it('drops readings in the old language when the site language changes', () => {
		const { s, calls } = session();
		s.start('love', 'top');
		s.setSource({ mode: 'single', chart }, 'ru');
		expect(calls[0].signal.aborted).toBe(true);
		expect(s.has('love')).toBe(false);
		s.start('love', 'top');
		expect(calls[1].req).toMatchObject({ locale: 'ru' });
	});

	it('does nothing without a chart', () => {
		const f = fakeFetcher();
		const s = new ReadingSession(f.fetcher);
		s.start('love', 'top');
		expect(f.calls).toHaveLength(0);
		expect(s.shown).toBeNull();
	});
});

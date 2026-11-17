import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('$lib/analytics', () => ({ track }));

const { buildChart } = await import('$lib/astro/chart');
const { initEphemeris } = await import('$lib/astro/ephemeris');
const { julianDayUT } = await import('$lib/astro/julian');
const { DEFAULT_SETTINGS } = await import('$lib/astro/types');
const { FIX_DATE, FIX_META } = await import('$lib/i18n/__fixtures__/inputs');
const { ReadingSession } = await import('./session.svelte');
const { buildVedicChart } = await import('$lib/vedic/chart');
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

/** The account as the session sees it: the gate asks it, and a sign-in opens through it. */
function fakeAccess(status: 'unknown' | 'out' | 'in', plan: { active: boolean } | null = null) {
	const opened: { via: string; why: string | null; after: unknown }[] = [];
	let resume: (() => void) | undefined;
	const listeners = new Set<(s: 'in' | 'out') => void>();
	const access = {
		status, plan, planRead: Promise.resolve(),
		onChange: (fn: (s: 'in' | 'out') => void) => {
			listeners.add(fn);
			return () => void listeners.delete(fn);
		},
		openSignIn: (via: string, then?: () => void, why: string | null = null, after: unknown = null) => {
			opened.push({ via, why, after });
			resume = then;
		}
	};
	/** The account changes hands: its listeners hear it first, then what waited for a sign-in goes on. */
	const change = (st: 'in' | 'out', p: { active: boolean } | null = null) => {
		access.status = st;
		access.plan = p;
		for (const fn of listeners) fn(st);
	};
	return { access, opened, change, signIn: (st: 'in' = 'in', p: { active: boolean } | null = null) => { change(st, p); resume?.(); } };
}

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

describe('ReadingSession, Vedic chart', () => {
	// An invented moment and a made-up place.
	const vedic = () => buildVedicChart({ jdUT: julianDayUT(1992, 6, 3, 14.5), lat: 38.72, lon: -9.13, node: 'mean', day: null });

	it('sends a Vedic request with no date, and keeps readings for the same chart', () => {
		const f = fakeFetcher();
		const s = new ReadingSession(f.fetcher);
		const c = vedic();
		s.setSource({ mode: 'vedic', chart: c }, 'en');
		expect(s.mode).toBe('vedic');
		s.start('work', 'top');
		expect(f.calls[0].req).toMatchObject({ mode: 'vedic', topic: 'work', locale: 'en' });
		expect(JSON.stringify(f.calls[0].req)).not.toMatch(/\d{4}-\d{2}-\d{2}|jd|date|start|end/i);
		expect(track).toHaveBeenCalledWith('reading_request', { topic: 'work', place: 'top', mode: 'vedic' });
		s.setSource({ mode: 'vedic', chart: c }, 'en');
		expect(s.has('work')).toBe(true);
		s.setSource({ mode: 'vedic', chart: vedic() }, 'en');
		expect(f.calls[0].signal.aborted).toBe(true);
		expect(s.has('work')).toBe(false);
	});
});

describe('sky readings', () => {
	const sky = (day: number, payloadDays = day) => ({
		mode: 'sky' as const, chart, day, dateLabel: `day ${day}`,
		payload: () => ({ daysFromToday: payloadDays, transits: [], contacts: [], coming: [] })
	});

	it('sends a sky request built when the reading is asked for, and keeps it with the entry', () => {
		const { s, calls } = session();
		s.setSource(sky(12), 'en');
		s.start('overall', 'top');
		expect(calls[0].req).toMatchObject({ mode: 'sky', topic: 'overall', locale: 'en', sky: { daysFromToday: 12 } });
		expect(s.shown?.dateLabel).toBe('day 12');
		expect(s.shown?.ctx).toMatchObject({ mode: 'sky', sky: { daysFromToday: 12 } });
		expect(track).toHaveBeenCalledWith('reading_request', { topic: 'overall', place: 'top', mode: 'sky' });
	});

	it('never throws a reading away when the switch flips or the date moves', () => {
		const { s, calls } = session();
		s.start('personality', 'top');
		s.setSource(sky(0), 'en');
		s.start('overall', 'top');
		s.setSource(sky(30), 'en');
		expect(s.has('overall')).toBe(false);
		s.start('overall', 'top');
		expect(calls).toHaveLength(3);
		s.setSource(sky(0), 'en');
		expect(s.has('overall')).toBe(true);
		s.setSource({ mode: 'single', chart }, 'en');
		expect(s.has('personality')).toBe(true);
		expect(calls.every((c) => !c.signal.aborted)).toBe(true);
	});

	it('drops every reading for a new chart or language', () => {
		const { s } = session();
		s.setSource(sky(0), 'en');
		s.start('overall', 'top');
		s.setSource({ ...sky(0), chart: other }, 'en');
		expect(s.has('overall')).toBe(false);
		s.setSource({ ...sky(0), chart: other }, 'en');
		s.start('overall', 'top');
		s.setSource({ ...sky(0), chart: other }, 'ru');
		expect(s.has('overall')).toBe(false);
	});
});

describe('setSource', () => {
	it('leaves the context untouched when nothing changed, so a page effect that calls it settles', () => {
		const { s } = session();
		const before = s.context;
		s.setSource({ mode: 'single', chart }, 'en');
		expect(s.context).toBe(before);
		const sky = (day: number) => ({ mode: 'sky' as const, chart, day, dateLabel: `d${day}`, payload: () => ({ daysFromToday: day, transits: [], contacts: [], coming: [] }) });
		s.setSource(sky(3), 'en');
		const skyCtx = s.context;
		s.setSource(sky(3), 'en');
		expect(s.context).toBe(skyCtx);
		s.setSource(sky(4), 'en');
		expect(s.context).not.toBe(skyCtx);
	});
});

describe('the reading gate', () => {
	const gated = (status: 'unknown' | 'out' | 'in', plan: { active: boolean } | null = null) => {
		const f = fakeFetcher();
		const a = fakeAccess(status, plan);
		const s = new ReadingSession(f.fetcher, a.access);
		s.setSource({ mode: 'single', chart }, 'en');
		return { s, ...f, ...a };
	};

	it('signed out: asks to sign in, sends nothing, and leaves no entry that blocks a retry', () => {
		const { s, calls, opened } = gated('out');
		// false: the view stays closed, the sign-in sheet shows instead.
		expect(s.start('love', 'top')).toBe(false);
		expect(calls).toHaveLength(0);
		expect(opened).toEqual([{ via: 'read', why: 'read', after: null }]);
		expect(s.shown).toMatchObject({ status: 'failed', reason: 'sign_in' });
		expect(s.has('love')).toBe(false);
		expect(track).toHaveBeenCalledWith('reading_gate', { reason: 'sign_in', mode: 'single' });
		expect(track).not.toHaveBeenCalledWith('reading_fail', expect.anything());
		expect(track).not.toHaveBeenCalledWith('reading_request', expect.anything());
	});

	it('starts the reading by itself after the sign-in', async () => {
		const { s, calls, signIn } = gated('out');
		const reopen = vi.fn();
		s.reopen = reopen;
		s.start('love', 'bottom');
		expect(reopen).not.toHaveBeenCalled();
		signIn('in');
		await tick();
		expect(calls).toHaveLength(1);
		expect(reopen).toHaveBeenCalledTimes(1);
		expect(s.shown).toMatchObject({ topic: 'love', status: 'writing' });
		expect(track).toHaveBeenCalledWith('reading_request', { topic: 'love', place: 'bottom', mode: 'single' });
	});

	it('does not start a reading after the sign-in if the chart changed meanwhile', async () => {
		const { s, calls, signIn } = gated('out');
		s.start('love', 'top');
		s.setSource({ mode: 'single', chart: other }, 'en');
		signIn('in');
		await tick();
		expect(calls).toHaveLength(0);
	});

	it.each([
		['pair', () => ({ mode: 'pair' as const, a: chart, b: other, cross: { aspects: [] } as never })],
		['vedic', () => ({ mode: 'vedic' as const, chart: buildVedicChart({ jdUT: julianDayUT(1992, 6, 3, 14.5), lat: 38.72, lon: -9.13, node: 'mean', day: null }) })],
		['sky', () => ({ mode: 'sky' as const, chart, day: 0, dateLabel: 'today', payload: () => ({ daysFromToday: 0, transits: [], contacts: [], coming: [] }) })]
	])('a free account asking for a %s reading gets the plan offer and nothing is sent', async (mode, source) => {
		const { s, calls, opened } = gated('in', { active: false });
		s.setSource(source(), 'en');
		// true: the view opens and shows the offer.
		expect(s.start(mode === 'pair' ? 'love' : mode === 'sky' ? 'overall' : 'work', 'top')).toBe(true);
		expect(calls).toHaveLength(0);
		expect(opened).toHaveLength(0);
		expect(s.shown).toMatchObject({ status: 'failed', reason: 'plan' });
		expect(s.has(mode === 'pair' ? 'love' : mode === 'sky' ? 'overall' : 'work')).toBe(false);
		expect(track).toHaveBeenCalledWith('reading_gate', { reason: 'plan', mode });
		expect(track).not.toHaveBeenCalledWith('reading_fail', expect.anything());
	});

	// The sheet's line says what these readings need: the plan, not only an account ("read your chart" is the single one).
	it.each([
		['pair', () => ({ mode: 'pair' as const, a: chart, b: other, cross: { aspects: [] } as never }), 'love'],
		['vedic', () => ({ mode: 'vedic' as const, chart: buildVedicChart({ jdUT: julianDayUT(1992, 6, 3, 14.5), lat: 38.72, lon: -9.13, node: 'mean', day: null }) }), 'work'],
		['sky', () => ({ mode: 'sky' as const, chart, day: 0, dateLabel: 'today', payload: () => ({ daysFromToday: 0, transits: [], contacts: [], coming: [] }) }), 'overall']
	])('signed out, a %s reading opens the sign-in with the plan\'s line', (_mode, source, topic) => {
		const { s, opened } = gated('out');
		s.setSource(source(), 'en');
		expect(s.start(topic as never, 'top')).toBe(false);
		expect(opened).toEqual([{ via: 'read', why: 'read_plan', after: null }]);
	});

	it('a free account reading its own chart, or an account whose plan is not read yet, sends the request', () => {
		const a = gated('in', { active: false });
		a.s.start('love', 'top');
		expect(a.calls).toHaveLength(1);
		const b = gated('in', null);
		b.s.setSource({ mode: 'vedic', chart: buildVedicChart({ jdUT: julianDayUT(1992, 6, 3, 14.5), lat: 38.72, lon: -9.13, node: 'mean', day: null }) }, 'en');
		b.s.start('work', 'top');
		expect(b.calls).toHaveLength(1);
		const c = gated('in', { active: true });
		c.s.setSource({ mode: 'sky', chart, day: 0, dateLabel: 't', payload: () => ({ daysFromToday: 0, transits: [], contacts: [], coming: [] }) }, 'en');
		c.s.start('overall', 'top');
		expect(c.calls).toHaveLength(1);
	});

	it('the server answering 401 opens the sign-in and starts the reading again after it', async () => {
		const { s, calls, opened, signIn } = gated('unknown');
		s.start('love', 'top');
		calls[0].finish('sign_in');
		await tick();
		expect(s.shown).toMatchObject({ status: 'failed', reason: 'sign_in' });
		expect(opened).toEqual([{ via: 'read', why: 'read', after: null }]);
		expect(s.has('love')).toBe(false);
		expect(track).toHaveBeenCalledWith('reading_gate', { reason: 'sign_in', mode: 'single' });
		expect(track).not.toHaveBeenCalledWith('reading_fail', expect.anything());
		signIn('in');
		await tick();
		expect(calls).toHaveLength(2);
	});

	it.each(['plan', 'limit'] as const)('the server answering %s is a gate, not a failure, and a retry sends again', async (reason) => {
		const { s, calls } = gated('in', { active: false });
		s.start('love', 'top');
		calls[0].finish(reason);
		await tick();
		expect(s.shown).toMatchObject({ status: 'failed', reason });
		expect(s.has('love')).toBe(false);
		expect(track).toHaveBeenCalledWith('reading_gate', { reason, mode: 'single' });
		expect(track).not.toHaveBeenCalledWith('reading_fail', expect.anything());
		s.retry();
		expect(calls).toHaveLength(2);
		expect(s.shown?.status).toBe('writing');
	});

	it('keeps short on the entry, from what the server said', async () => {
		const f = fakeFetcher();
		const answers: { short: boolean; plan: boolean | null }[] = [{ short: true, plan: null }];
		const fetcher = (req: ReadingRequest, onEvent: (e: ReadingEvent) => void, signal: AbortSignal, ...rest: unknown[]) => {
			(rest[1] as (a: (typeof answers)[number]) => void)(answers[0]);
			return f.fetcher(req, onEvent, signal);
		};
		const s = new ReadingSession(fetcher as never, fakeAccess('in', { active: false }).access);
		s.setSource({ mode: 'single', chart }, 'en');
		s.start('love', 'top');
		expect(s.shown?.short).toBe(true);
		f.calls[0].emit({ t: 'summary', text: 'S' });
		f.calls[0].finish('done');
		await tick();
		expect(s.shown).toMatchObject({ status: 'done', short: true });
	});

	it('a new entry is a full reading until the server says otherwise', () => {
		const { s } = gated('in', { active: true });
		s.start('love', 'top');
		expect(s.shown?.short).toBe(false);
	});

	it('keeps the day\u2019s limit with whether it was the plan\u2019s', async () => {
		const f = fakeFetcher();
		const fetcher = (req: ReadingRequest, onEvent: (e: ReadingEvent) => void, signal: AbortSignal, ...rest: unknown[]) => {
			(rest[1] as (a: { short: boolean; plan: boolean }) => void)({ short: false, plan: true });
			return f.fetcher(req, onEvent, signal);
		};
		const s = new ReadingSession(fetcher as never, fakeAccess('in', { active: true }).access);
		s.setSource({ mode: 'single', chart }, 'en');
		s.start('love', 'top');
		f.calls[0].finish('limit');
		await tick();
		expect(s.shown).toMatchObject({ reason: 'limit', plan: true });
	});
});

describe('the account changing hands', () => {
	const watched = (plan: { active: boolean } | null = { active: true }) => {
		const f = fakeFetcher();
		const a = fakeAccess('in', plan);
		const s = new ReadingSession(f.fetcher, a.access);
		const stop = s.watchAccount();
		s.setSource({ mode: 'single', chart }, 'en');
		return { s, stop, ...f, ...a };
	};
	const pair = () => ({ mode: 'pair' as const, a: chart, b: other, cross: { aspects: [] } as never });

	it('signing out drops every reading, so the buttons say Get again', async () => {
		const { s, calls, change } = watched();
		s.setSource(pair(), 'en');
		s.start('love', 'top');
		calls[0].emit({ t: 'section', section: section('H') });
		calls[0].emit({ t: 'summary', text: 'S' });
		calls[0].finish('done');
		await tick();
		expect(s.has('love')).toBe(true);
		change('out');
		expect(s.has('love')).toBe(false);
		expect(s.shown).toBeNull();
	});

	it('signing out stops a reading still being written', () => {
		const { s, calls, change } = watched();
		s.start('love', 'top');
		change('out');
		expect(calls[0].signal.aborted).toBe(true);
		expect(s.shown).toBeNull();
	});

	it('signing in as someone else drops the earlier account\u2019s readings', async () => {
		const { s, calls, change } = watched();
		s.start('love', 'top');
		calls[0].emit({ t: 'summary', text: 'S' });
		calls[0].finish('done');
		await tick();
		change('in', { active: false });
		expect(s.has('love')).toBe(false);
		expect(s.shown).toBeNull();
	});

	it('a sign-in that is waiting keeps going: the reading still starts after it', async () => {
		const f = fakeFetcher();
		const a = fakeAccess('out');
		const s = new ReadingSession(f.fetcher, a.access);
		s.watchAccount();
		s.setSource({ mode: 'single', chart }, 'en');
		s.start('love', 'top');
		a.signIn('in');
		await tick();
		expect(f.calls).toHaveLength(1);
		expect(s.shown).toMatchObject({ topic: 'love', status: 'writing' });
	});

	it('stops listening once the page is gone', async () => {
		const { s, stop, calls, change } = watched();
		s.start('love', 'top');
		calls[0].emit({ t: 'summary', text: 'S' });
		calls[0].finish('done');
		await tick();
		stop();
		change('out');
		expect(s.has('love')).toBe(true);
	});
});

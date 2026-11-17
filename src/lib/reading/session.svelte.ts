// The readings written during one page visit. In memory only: a refresh or a new chart loses them (owner's decision).
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { track } from '$lib/analytics';
import type { PairTopic } from '$lib/content/pair';
import type { Locale } from '$lib/i18n/locales';
import type { BasisContext } from './basis';
import type { Chart } from '$lib/astro/types';
import { account } from '$lib/account/store.svelte';
import { fetchReading, type ReadingAnswer, type ReadingOutcome } from './client';
import { jdNow } from '$lib/vedic/dashaView';
import { vedicRequest } from '$lib/vedic/vedicPayload';
import { chartPayload, pairRequest, singleRequest } from './payload';
import type { ReadingSection, ReadingTopic, SkyPayload, SkyTopic } from './types';

export type ReadingPlace = 'top' | 'bottom' | 'view';
export type AnyTopic = ReadingTopic | PairTopic | SkyTopic;

/**
 * What readings are about. A sky source names its day and builds the day's sky only when a reading is asked for
 * (the date slider moves it many times a second); the entry keeps the sky that was sent, for its basis chips.
 */
export type ReadingSource =
	| Exclude<BasisContext, { mode: 'sky' }>
	| { mode: 'sky'; chart: Chart; day: number; dateLabel: string; payload: () => SkyPayload };

export interface ReadingEntry {
	topic: AnyTopic;
	status: 'writing' | 'done' | 'failed';
	sections: ReadingSection[];
	summary: string | null;
	/** Why it failed. 'sign_in', 'plan' and 'limit' are the account's answers, not failures (see ReadingOutcome). */
	reason: 'busy' | 'unavailable' | 'error' | 'stopped' | 'sign_in' | 'plan' | 'limit' | null;
	/** The short reading of the free account (the server says so in its answer); false until it does. */
	short: boolean;
	/** For 'limit': whether the day's limit was the plan's (30), as the server says. */
	plan: boolean | null;
	/** The chart (and for a sky reading, the day's sky) this reading was written from. */
	ctx: BasisContext;
	/** A sky reading's day, as the page writes it (shown in the view's title, never sent). */
	dateLabel?: string;
}

type Fetcher = typeof fetchReading;

/** What the session asks of the account: whether to send a reading, and the sign-in that lets it go on. */
export interface ReadingAccess {
	status: 'unknown' | 'out' | 'in';
	plan: { active: boolean } | null;
	planRead: Promise<void>;
	/** Calls `fn` whenever the browser signs in or out (including as someone else); returns how to stop. */
	onChange: (fn: (status: 'in' | 'out') => void) => () => void;
	openSignIn: (via: 'read', then: () => void, why: 'read' | 'read_plan', after: null) => void;
}

/**
 * The same chart (or pair) as before: compared by identity, as a new cast is a new object. A natal chart and its sky
 * are the same source: turning the sky on or off, or moving its day, keeps every reading.
 */
function sameSource(x: ReadingSource | null, y: ReadingSource | null): boolean {
	if (x === y) return true;
	if (!x || !y) return false;
	const natal = (s: ReadingSource) => (s.mode === 'single' || s.mode === 'sky' ? s.chart : null);
	if (natal(x) && natal(y)) return natal(x) === natal(y);
	if (x.mode === 'pair' && y.mode === 'pair') return x.a === y.a && x.b === y.b;
	return x.mode === 'vedic' && y.mode === 'vedic' && x.chart === y.chart;
}

/** The same mode and, for a sky source, the same day: nothing for the buttons or the view to change. */
function sameView(x: ReadingSource | null, y: ReadingSource | null): boolean {
	if (!x || !y || x.mode !== y.mode) return x === y;
	return x.mode === 'sky' && y.mode === 'sky' ? x.day === y.day && x.dateLabel === y.dateLabel : true;
}

export class ReadingSession {
	context = $state.raw<ReadingSource | null>(null);
	private current = $state<string | null>(null);
	private entries = new SvelteMap<string, ReadingEntry>();
	private controllers = new Map<string, AbortController>();
	private locale: Locale = 'en';
	/** The single chart is a saved person's, not the visitor's: its readings are about them, by name (see marks.ts). */
	private other = $state(false);

	constructor(private fetcher: Fetcher = fetchReading, private access: ReadingAccess = account) {}

	/**
	 * Readings belong to the account they were written for: on a sign-out, or a sign-in as someone else, every one is
	 * dropped (and the reading view closes with its entry), so a shared device shows the next visitor nothing. A reading
	 * waiting for the sign-in that was just made is the one thing kept. Call from the page once mounted; returns how to
	 * stop listening.
	 */
	watchAccount(): () => void {
		return this.access.onChange((status) => this.reset(status === 'in'));
	}

	/** The reading of the topic last started, or null. */
	get shown(): ReadingEntry | null {
		return this.current ? (this.entries.get(this.current) ?? null) : null;
	}

	/** A Vedic reading is about one chart: anything not 'pair' takes the single-chart wording. */
	get mode(): 'single' | 'pair' | 'vedic' | 'sky' {
		return this.context?.mode ?? 'single';
	}

	/**
	 * The chart (or pair) readings are about, and the language they are written in. A different chart or language
	 * drops every reading, so the view never shows text in the language the visitor just switched away from.
	 */
	setSource(ctx: ReadingSource | null, locale: Locale, other = false): void {
		// Read without tracking and write only on a real change: the page calls this from an effect with a new object
		// each time, and writing the same thing back would make that effect run again, endlessly.
		const prev = untrack(() => this.context);
		const same = sameSource(prev, ctx) && locale === this.locale;
		if (!same) this.reset();
		if (!same || !sameView(prev, ctx)) this.context = ctx;
		this.locale = locale;
		// Saving the chart, or marking it as one's own, keeps the readings already written: each kind has its own.
		if (untrack(() => this.other) !== other) this.other = other;
	}

	/** A topic's reading in the current source: a sky reading belongs to its day. */
	private key(topic: AnyTopic, ctx: ReadingSource | null = this.context): string {
		if (ctx?.mode === 'sky') return `sky|${ctx.day}|${topic}`;
		return ctx?.mode === 'pair' ? `pair|${topic}` : `chart${ctx?.mode === 'single' && this.other ? '|other' : ''}|${topic}`;
	}

	/** Whether this topic has a reading being written or finished (the button then says "Open"). */
	has(topic: AnyTopic): boolean {
		const e = this.entries.get(this.key(topic));
		return !!e && e.status !== 'failed';
	}

	/**
	 * Set by the reading view: opens it again when a reading goes on by itself after a sign-in (the view was closed,
	 * as the sign-in sheet can't show over it).
	 */
	reopen: (() => void) | null = null;

	/**
	 * Shows `topic`'s reading, writing it first if there is none yet (or the last try failed). Returns false when a
	 * sign-in opens instead: the reading view then stays closed, and opens by itself once the reading goes on.
	 */
	start(topic: AnyTopic, place: ReadingPlace): boolean {
		const ctx = this.context;
		if (!ctx) return true;
		const key = this.key(topic);
		this.current = key;
		if (this.has(topic)) return true;

		// A sky reading's sky is built now, when it is asked for, and kept with the entry.
		const sky = ctx.mode === 'sky' ? ctx.payload() : null;
		const entryCtx: BasisContext = ctx.mode === 'sky' ? { mode: 'sky', chart: ctx.chart, sky: sky! } : ctx;
		const entry = $state<ReadingEntry>({
			topic, status: 'writing', sections: [], summary: null, reason: null, short: false, plan: null, ctx: entryCtx,
			dateLabel: ctx.mode === 'sky' ? ctx.dateLabel : undefined
		});
		this.entries.set(key, entry);
		this.controllers.get(key)?.abort();

		// The account's answer before sending: signed out, or a free account asking for what the plan has. The server
		// says the same (and it is the one that decides); this only saves the visitor the trip.
		const gate = this.gateFor(ctx.mode);
		if (gate) {
			this.controllers.delete(key);
			this.gated(entry, gate, { key, topic, place, ctx });
			return gate !== 'sign_in';
		}
		const ac = new AbortController();
		this.controllers.set(key, ac);

		const mode = ctx.mode;
		// A Vedic request's period is worked out from the visitor's clock now, when the reading is asked for.
		const req =
			ctx.mode === 'single'
				? singleRequest(ctx.chart, topic as ReadingTopic, this.locale, this.other)
				: ctx.mode === 'vedic'
					? vedicRequest(ctx.chart, topic as ReadingTopic, this.locale, jdNow())
					: ctx.mode === 'sky'
						? { mode: 'sky' as const, topic: topic as SkyTopic, locale: this.locale, chart: chartPayload(ctx.chart), sky: sky! }
						: pairRequest(ctx.a, ctx.b, ctx.cross, topic as PairTopic, this.locale, true);
		track('reading_request', { topic, place, mode });

		void this.fetcher(
			req,
			(e) => {
				if (ac.signal.aborted) return;
				if (e.t === 'section') entry.sections.push(e.section);
				else if (e.t === 'summary') entry.summary = e.text;
			},
			ac.signal,
			undefined,
			(a: ReadingAnswer) => {
				if (ac.signal.aborted) return;
				entry.short = a.short;
				entry.plan = a.plan;
			}
		).then((outcome: ReadingOutcome) => {
			if (ac.signal.aborted || outcome === 'aborted') return;
			if (outcome === 'done') {
				entry.status = 'done';
				track('reading_done', { topic, mode });
			} else if (outcome === 'sign_in' || outcome === 'plan' || outcome === 'limit') {
				this.gated(entry, outcome, { key, topic, place, ctx });
			} else {
				entry.status = 'failed';
				entry.reason = outcome;
				track('reading_fail', { reason: outcome === 'stopped' ? 'error' : outcome, mode });
			}
		});
		return true;
	}

	/** What the account says about sending this mode's reading now, or null to send it. */
	private gateFor(mode: ReadingSource['mode']): 'sign_in' | 'plan' | null {
		if (this.access.status === 'out') return 'sign_in';
		// The plan not read yet (null) goes to the server, which answers 402 if it is needed.
		if (this.access.status === 'in' && this.access.plan && !this.access.plan.active && mode !== 'single') return 'plan';
		return null;
	}

	/**
	 * A reading the account turned away: shown as a failed entry (so asking again tries again) and counted as a gate,
	 * not a failure. Signed out also opens the sign-in, and the reading goes on by itself once it is done by email.
	 */
	private gated(entry: ReadingEntry, reason: 'sign_in' | 'plan' | 'limit', at: { key: string; topic: AnyTopic; place: ReadingPlace; ctx: ReadingSource }): void {
		entry.status = 'failed';
		entry.reason = reason;
		track('reading_gate', { reason, mode: at.ctx.mode });
		if (reason !== 'sign_in') return;
		// A Google round trip brings the chart back, not the reading or its place on the page: nothing goes on by itself
		// after it (after: null), the visitor taps again.
		this.access.openSignIn(
			'read',
			() => {
				// The plan is read right after a sign-in: wait for it, so a free account's pair reading isn't sent for a 402.
				void this.access.planRead.then(() => {
					const waiting = this.entries.get(at.key) === entry && entry.reason === 'sign_in' && this.current === at.key;
					if (!waiting || !sameSource(this.context, at.ctx)) return;
					this.start(at.topic, at.place);
					this.reopen?.();
				});
			},
			// The sheet's first line: a single chart's reading needs an account; the others need the plan as well.
			at.ctx.mode === 'single' ? 'read' : 'read_plan',
			null
		);
	}

	/** Writes the shown topic again after a failure. */
	retry(): void {
		if (this.shown?.status === 'failed') this.start(this.shown.topic, 'view');
	}

	/** Stops every reading being written and forgets them all (`keepWaiting`: except one waiting for a sign-in). */
	reset(keepWaiting = false): void {
		const waiting = (e: ReadingEntry) => keepWaiting && e.status === 'failed' && e.reason === 'sign_in';
		for (const [key, entry] of [...this.entries]) {
			if (waiting(entry)) continue;
			this.controllers.get(key)?.abort();
			this.controllers.delete(key);
			this.entries.delete(key);
			if (this.current === key) this.current = null;
		}
	}
}

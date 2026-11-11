// The readings written during one page visit. In memory only: a refresh or a new chart loses them (owner's decision).
import { SvelteMap } from 'svelte/reactivity';
import { track } from '$lib/analytics';
import type { PairTopic } from '$lib/content/pair';
import type { Locale } from '$lib/i18n/locales';
import type { BasisContext } from './basis';
import { fetchReading, type ReadingOutcome } from './client';
import { jdNow } from '$lib/vedic/dashaView';
import { vedicRequest } from '$lib/vedic/vedicPayload';
import { pairRequest, singleRequest } from './payload';
import type { ReadingSection, ReadingTopic } from './types';

export type ReadingPlace = 'top' | 'bottom' | 'view';
export type AnyTopic = ReadingTopic | PairTopic;

export interface ReadingEntry {
	topic: AnyTopic;
	status: 'writing' | 'done' | 'failed';
	sections: ReadingSection[];
	summary: string | null;
	reason: 'busy' | 'unavailable' | 'error' | 'stopped' | null;
}

type Fetcher = typeof fetchReading;

/** The same chart (or pair) as before: compared by identity, as a new cast is a new object. */
function sameSource(x: BasisContext | null, y: BasisContext | null): boolean {
	if (x === y) return true;
	if (!x || !y) return false;
	if (x.mode === 'single' && y.mode === 'single') return x.chart === y.chart;
	if (x.mode === 'pair' && y.mode === 'pair') return x.a === y.a && x.b === y.b;
	return x.mode === 'vedic' && y.mode === 'vedic' && x.chart === y.chart;
}

export class ReadingSession {
	context = $state.raw<BasisContext | null>(null);
	private current = $state<AnyTopic | null>(null);
	private entries = new SvelteMap<AnyTopic, ReadingEntry>();
	private controllers = new Map<AnyTopic, AbortController>();
	private locale: Locale = 'en';

	constructor(private fetcher: Fetcher = fetchReading) {}

	/** The reading of the topic last started, or null. */
	get shown(): ReadingEntry | null {
		return this.current ? (this.entries.get(this.current) ?? null) : null;
	}

	/** A Vedic reading is about one chart: anything not 'pair' takes the single-chart wording. */
	get mode(): 'single' | 'pair' | 'vedic' {
		return this.context?.mode ?? 'single';
	}

	/**
	 * The chart (or pair) readings are about, and the language they are written in. A different chart or language
	 * drops every reading, so the view never shows text in the language the visitor just switched away from.
	 */
	setSource(ctx: BasisContext | null, locale: Locale): void {
		if (sameSource(this.context, ctx) && locale === this.locale) return;
		this.reset();
		this.context = ctx;
		this.locale = locale;
	}

	/** Whether this topic has a reading being written or finished (the button then says "Open"). */
	has(topic: AnyTopic): boolean {
		const e = this.entries.get(topic);
		return !!e && e.status !== 'failed';
	}

	/** Shows `topic`'s reading, writing it first if there is none yet (or the last try failed). */
	start(topic: AnyTopic, place: ReadingPlace): void {
		const ctx = this.context;
		if (!ctx) return;
		this.current = topic;
		if (this.has(topic)) return;

		const entry = $state<ReadingEntry>({ topic, status: 'writing', sections: [], summary: null, reason: null });
		this.entries.set(topic, entry);
		this.controllers.get(topic)?.abort();
		const ac = new AbortController();
		this.controllers.set(topic, ac);

		const mode = ctx.mode;
		// A Vedic request's period is worked out from the visitor's clock now, when the reading is asked for.
		const req =
			ctx.mode === 'single'
				? singleRequest(ctx.chart, topic as ReadingTopic, this.locale)
				: ctx.mode === 'vedic'
					? vedicRequest(ctx.chart, topic as ReadingTopic, this.locale, jdNow())
					: pairRequest(ctx.a, ctx.b, ctx.cross, topic as PairTopic, this.locale);
		track('reading_request', { topic, place, mode });

		void this.fetcher(
			req,
			(e) => {
				if (ac.signal.aborted) return;
				if (e.t === 'section') entry.sections.push(e.section);
				else if (e.t === 'summary') entry.summary = e.text;
			},
			ac.signal
		).then((outcome: ReadingOutcome) => {
			if (ac.signal.aborted || outcome === 'aborted') return;
			if (outcome === 'done') {
				entry.status = 'done';
				track('reading_done', { topic, mode });
			} else {
				entry.status = 'failed';
				entry.reason = outcome;
				track('reading_fail', { reason: outcome === 'stopped' ? 'error' : outcome, mode });
			}
		});
	}

	/** Writes the shown topic again after a failure. */
	retry(): void {
		if (this.current && this.shown?.status === 'failed') this.start(this.current, 'view');
	}

	/** Stops every reading being written and forgets them all. */
	reset(): void {
		for (const ac of this.controllers.values()) ac.abort();
		this.controllers.clear();
		this.entries.clear();
		this.current = null;
	}
}

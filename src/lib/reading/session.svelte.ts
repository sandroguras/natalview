import { chinese } from '$lib/reading/chinese.svelte';
// The readings written during one page visit. In memory only: a refresh or a new chart loses them (owner's decision).
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { track } from '$lib/analytics';
import type { PairTopic } from '$lib/content/pair';
import type { Locale } from '$lib/i18n/locales';
import type { BasisContext } from './basis';
import type { Chart } from '$lib/astro/types';
import { fetchReading, type ReadingOutcome } from './client';
import { jdNow } from '$lib/vedic/dashaView';
import { vedicRequest } from '$lib/vedic/vedicPayload';
import type { ThemeKey } from '$lib/map/places';
import { chartPayload, cityRequest, pairRequest, singleRequest } from './payload';
import type { CityPayload, ReadingSection, ReadingTopic, SkyPayload, SkyTopic } from './types';

export type ReadingPlace = 'top' | 'bottom' | 'view';
export type AnyTopic = ReadingTopic | PairTopic | SkyTopic | ThemeKey;

/**
 * What readings are about. A sky source names its day and builds the day's sky only when a reading is asked for
 * (the date slider moves it many times a second); the entry keeps the sky that was sent, for its basis chips.
 */
export type ReadingSource =
	| Exclude<BasisContext, { mode: 'sky' } | { mode: 'city' }>
	| { mode: 'sky'; chart: Chart; day: number; dateLabel: string; payload: () => SkyPayload }
	/** A city of the map: what is sent about it, its name as the page writes it (the view's title) and in English (the file). */
	| { mode: 'city'; chart: Chart; city: CityPayload; cityLabel: string; fileLabel: string };

export interface ReadingEntry {
	topic: AnyTopic;
	status: 'writing' | 'done' | 'failed';
	sections: ReadingSection[];
	summary: string | null;
	reason: 'busy' | 'unavailable' | 'error' | 'stopped' | null;
	/** The chart (and for a sky reading, the day's sky) this reading was written from. */
	ctx: BasisContext;
	/** A sky reading's day, as the page writes it (shown in the view's title, never sent). */
	dateLabel?: string;
	/** A city reading's city, as the page writes it (shown in the view's title) and in English (its file's name). */
	cityLabel?: string;
	fileLabel?: string;
}

type Fetcher = typeof fetchReading;

/**
 * The same chart (or pair) as before: compared by identity, as a new cast is a new object. A natal chart and its sky
 * are the same source: turning the sky on or off, or moving its day, keeps every reading.
 */
function sameSource(x: ReadingSource | null, y: ReadingSource | null): boolean {
	if (x === y) return true;
	if (!x || !y) return false;
	// A city reading belongs to the map's chart: another city keeps the readings already written (each has its own key).
	const natal = (s: ReadingSource) => (s.mode === 'single' || s.mode === 'sky' || s.mode === 'city' ? s.chart : null);
	if (natal(x) && natal(y)) return natal(x) === natal(y);
	if (x.mode === 'pair' && y.mode === 'pair') return x.a === y.a && x.b === y.b;
	return x.mode === 'vedic' && y.mode === 'vedic' && x.chart === y.chart;
}

/** The same mode and, for a sky source, the same day: nothing for the buttons or the view to change. */
function sameView(x: ReadingSource | null, y: ReadingSource | null): boolean {
	if (!x || !y || x.mode !== y.mode) return x === y;
	if (x.mode === 'city' && y.mode === 'city') return x.city.name === y.city.name && x.cityLabel === y.cityLabel;
	return x.mode === 'sky' && y.mode === 'sky' ? x.day === y.day && x.dateLabel === y.dateLabel : true;
}

export class ReadingSession {
	context = $state.raw<ReadingSource | null>(null);
	private current = $state<string | null>(null);
	private entries = new SvelteMap<string, ReadingEntry>();
	private controllers = new Map<string, AbortController>();
	private lastStyle = '';
	private locale: Locale = 'en';
	/** The single chart is a saved person's, not the visitor's: its readings are about them, by name (see marks.ts). */
	private other = $state(false);

	constructor(private fetcher: Fetcher = fetchReading) {}

	/** The reading of the topic last started, or null. */
	get shown(): ReadingEntry | null {
		return this.current ? (this.entries.get(this.current) ?? null) : null;
	}

	/** A Vedic reading is about one chart: anything not 'pair' takes the single-chart wording. */
	get mode(): 'single' | 'pair' | 'vedic' | 'sky' | 'city' {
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
		const style = locale === 'zh' ? chinese.style : '';
		const same = sameSource(prev, ctx) && locale === this.locale && style === this.lastStyle;
		if (!same) this.reset();
		if (!same || !sameView(prev, ctx)) this.context = ctx;
		this.locale = locale;
		this.lastStyle = style;
		// Saving the chart, or marking it as one's own, keeps the readings already written: each kind has its own.
		if (untrack(() => this.other) !== other) this.other = other;
	}

	/** A topic's reading in the current source: a sky reading belongs to its day. */
	private key(topic: AnyTopic, ctx: ReadingSource | null = this.context): string {
		if (ctx?.mode === 'sky') return `sky|${ctx.day}|${topic}`;
		if (ctx?.mode === 'city') return `city|${ctx.city.name}|${ctx.city.country}|${topic}`;
		return ctx?.mode === 'pair'
			? `pair|${topic}`
			: `chart${ctx?.mode === 'single' && this.other ? '|other' : ''}|${topic}`;
	}

	/** Whether this topic has a reading being written or finished (the button then says "Open"). */
	has(topic: AnyTopic): boolean {
		const e = this.entries.get(this.key(topic));
		return !!e && e.status !== 'failed';
	}

	/** Shows `topic`'s reading, writing it first if there is none yet (or the last try failed). */
	start(topic: AnyTopic, place: ReadingPlace): void {
		const ctx = this.context;
		if (!ctx) return;
		const key = this.key(topic);
		this.current = key;
		if (this.has(topic)) return;

		// A sky reading's sky is built now, when it is asked for, and kept with the entry.
		const sky = ctx.mode === 'sky' ? ctx.payload() : null;
		const entryCtx: BasisContext =
			ctx.mode === 'sky'
				? { mode: 'sky', chart: ctx.chart, sky: sky! }
				: ctx.mode === 'city'
					? { mode: 'city', chart: ctx.chart }
					: ctx;
		const entry = $state<ReadingEntry>({
			topic,
			status: 'writing',
			sections: [],
			summary: null,
			reason: null,
			ctx: entryCtx,
			dateLabel: ctx.mode === 'sky' ? ctx.dateLabel : undefined,
			cityLabel: ctx.mode === 'city' ? ctx.cityLabel : undefined,
			fileLabel: ctx.mode === 'city' ? ctx.fileLabel : undefined
		});
		this.entries.set(key, entry);
		this.controllers.get(key)?.abort();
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
						? {
								mode: 'sky' as const,
								topic: topic as SkyTopic,
								locale: this.locale,
								chart: chartPayload(ctx.chart),
								sky: sky!
							}
						: ctx.mode === 'city'
							? cityRequest(ctx.chart, topic as ThemeKey, this.locale, ctx.city)
							: pairRequest(ctx.a, ctx.b, ctx.cross, topic as PairTopic, this.locale, true);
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
		if (this.shown?.status === 'failed') this.start(this.shown.topic, 'view');
	}

	/** Stops every reading being written and forgets them all. */
	reset(): void {
		for (const ac of this.controllers.values()) ac.abort();
		this.controllers.clear();
		this.entries.clear();
		this.current = null;
	}
}

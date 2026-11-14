// What the sky switch and the date slider hold for one chart: on or off, the chosen day, Play, and which transit is
// lit on the wheel. A new chart gets a new state (off, today). Nothing here is stored or sent.
import {
	SKY_MAX_DAY, SKY_MIN_DAY, activeTransits, moonAt, skyAt, transitSpans,
	type ActiveTransit, type NatalTarget, type SkyPoint, type TransitBody, type TransitSpan
} from '$lib/astro/transits';
import type { AspectType, Chart } from '$lib/astro/types';
import type { SkyTopic } from '$lib/reading/types';
import { jdNow, jdToDate } from '$lib/vedic/dashaView';

/** Whole calendar days from `a` to `b` on the visitor's own clock (a 23 or 25 hour day still counts as one). */
function localDaysBetween(a: number, b: number): number {
	const midnight = (jd: number) => {
		const d = jdToDate(jd);
		return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
	};
	return Math.round((midnight(b) - midnight(a)) / 86_400_000);
}

export { SKY_MAX_DAY, SKY_MIN_DAY };
export const PLAY_STEP_DAYS = 2;
export const PLAY_TICK_MS = 60;
/** At most this many transits in the timeline. */
export const TIMELINE_ROWS = 7;

/** The span window: the slider's range, a year after its end for the timeline, and room for long spans either side. */
export function skyWindow(nowJd: number): { from: number; to: number } {
	return { from: nowJd + SKY_MIN_DAY - 1100, to: nowJd + SKY_MAX_DAY + 365 + 1100 };
}

export type SkyPick = { from: 'list' | 'timeline'; index: number } | null;
export interface SkySelection {
	transit: TransitBody;
	natal: NatalTarget;
	type: AspectType;
}

export class SkyState {
	on = $state(false);
	day = $state(0);
	playing = $state(false);
	pick = $state<SkyPick>({ from: 'list', index: 0 });
	/** The sky reading's focus, shared by the panel's and the bottom action block. */
	topic = $state<SkyTopic>('overall');
	/** null until loadSpans() has run: the page asks for them once the ring has built, so the build plays smoothly. */
	spans = $state.raw<TransitSpan[] | null>(null);
	nowJd = $state(0);

	readonly jd = $derived(this.nowJd + this.day);
	readonly sky: SkyPoint[] = $derived.by(() => (this.on ? skyAt(this.jd, this.chart.input.settings.zodiac) : []));
	readonly active: ActiveTransit[] = $derived.by(() => (this.spans ? activeTransits(this.chart, this.spans, this.jd) : []));
	readonly timeline: TransitSpan[] = $derived(
		this.spans
			? this.spans
					.filter((s) => s.end >= this.jd && s.start <= this.jd + 365)
					.sort((a, b) => a.start - b.start)
					.slice(0, TIMELINE_ROWS)
			: []
	);
	readonly moon = $derived.by(() => (this.on ? moonAt(this.chart, this.jd) : null));
	readonly selected: SkySelection | null = $derived.by(() => {
		const p = this.pick;
		const s = p ? (p.from === 'list' ? this.active[p.index] : this.timeline[p.index]) : undefined;
		return s ? { transit: s.transit, natal: s.natal, type: s.type } : null;
	});

	private timer: ReturnType<typeof setInterval> | undefined;

	constructor(
		readonly chart: Chart,
		private now: () => number = () => jdNow(),
		private defer: (f: () => void, ms: number) => void = (f, ms) => void setTimeout(f, ms)
	) {}

	private ready: Promise<void> | null = null;

	turnOn(): void {
		if (!this.nowJd) this.nowJd = this.now();
		else this.refreshNow();
		this.on = true;
	}

	/**
	 * Moves "today" to the visitor's new calendar day once midnight has passed: a phone keeps a tab open for days, and
	 * the sky would go on showing the day it was first turned on. Today stays today; a day picked on the slider keeps
	 * its date. Within the same day nothing moves, so the sky and the transits stay as they are.
	 */
	refreshNow(): void {
		if (!this.nowJd) return;
		const n = this.now();
		const shift = localDaysBetween(this.nowJd, n);
		if (!shift) return;
		this.nowJd = n;
		if (this.day !== 0) this.setDay(this.day - shift);
	}

	/**
	 * Works out the transits of the whole slider range, `afterMs` from now, once; resolves when they are there. The
	 * calculation holds the main thread for a moment, so the page waits for it before playing the ring's build.
	 */
	loadSpans(afterMs = 0): Promise<void> {
		if (this.spans) return Promise.resolve();
		if (!this.ready) {
			const { from, to } = skyWindow(this.nowJd || this.now());
			this.ready = new Promise((done) =>
				this.defer(() => {
					this.spans = transitSpans(this.chart, from, to);
					done();
				}, afterMs)
			);
		}
		return this.ready;
	}

	turnOff(): void {
		this.stop();
		this.on = false;
	}

	setDay(d: number): void {
		this.day = Math.min(SKY_MAX_DAY, Math.max(SKY_MIN_DAY, Math.round(d)));
		this.pick = { from: 'list', index: 0 };
	}

	step(n: 1 | -1): void {
		this.setDay(this.day + n);
	}

	today(): void {
		this.setDay(0);
	}

	togglePlay(): void {
		if (this.playing) return this.stop();
		if (this.day >= SKY_MAX_DAY) return;
		this.playing = true;
		this.timer = setInterval(() => {
			this.setDay(this.day + PLAY_STEP_DAYS);
			if (this.day >= SKY_MAX_DAY) this.stop();
		}, PLAY_TICK_MS);
	}

	stop(): void {
		clearInterval(this.timer);
		this.timer = undefined;
		this.playing = false;
	}

	destroy(): void {
		this.stop();
	}
}

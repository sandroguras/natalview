import { chinese } from '$lib/reading/chinese.svelte';
// The questions asked about the chart on screen during one page visit. In memory only, like the readings: another
// chart, another language or a refresh starts afresh. Only the times of finished answers are kept (limit.ts).
import { track } from '$lib/analytics';
import type { Chart } from '$lib/astro/types';
import type { Locale } from '$lib/i18n/locales';
import { fetchReading, type ReadingOutcome } from '$lib/reading/client';
import { questionRequest } from '$lib/reading/payload';
import type { ReadingSection } from '$lib/reading/types';
import { questionsLeft, readTimes, writeTimes } from './limit';

export interface Answer {
	id: number;
	question: string;
	status: 'writing' | 'done' | 'failed';
	sections: ReadingSection[];
	summary: string | null;
	reason: 'busy' | 'unavailable' | 'error' | 'stopped' | null;
	/** The chart the answer was written from, for its basis chips. */
	chart: Chart;
}

type Fetcher = typeof fetchReading;
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

function local(): Storage | null {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null;
	}
}

export class QuestionSession {
	/** Newest first: the latest answer sits right under the field. */
	answers = $state<Answer[]>([]);
	/** When this browser's recent answers were written (ms), for the free questions left. */
	times = $state<number[]>([]);
	private chart: Chart | null = null;
	private lastStyle = '';
	private locale: Locale = 'en';
	private other = false;
	private controllers = new Set<AbortController>();
	private next = 1;

	constructor(
		private fetcher: Fetcher = fetchReading,
		private storage: () => Storage | null = local,
		private now: () => number = Date.now
	) {
		this.times = readTimes(this.storage(), this.now());
	}

	/**
	 * The chart questions are about, the language of the answers, and whether it is a saved person's chart. Another
	 * chart or language starts afresh; saving the chart, or marking it as one's own, keeps the answers already written
	 * (as the readings are kept) and only changes how the next question is asked.
	 */
	setSource(chart: Chart | null, locale: Locale, other: boolean): void {
		const style = locale === 'zh' ? chinese.style : '';
		if (chart !== this.chart || locale !== this.locale || style !== this.lastStyle) this.reset();
		this.chart = chart;
		this.locale = locale;
		this.lastStyle = style;
		this.other = other;
	}

	/** Free questions left now (another tab may have used some: read again). */
	get left(): number {
		return questionsLeft(this.times, this.now());
	}

	get writing(): boolean {
		return this.answers.some((a) => a.status === 'writing');
	}

	/** Reads the stored times again, for a view that opens after another tab asked. */
	refresh(): void {
		this.times = readTimes(this.storage(), this.now());
	}

	/** Asks; false when nothing was sent (no chart, an answer still being written, or no free question left). */
	ask(text: string): boolean {
		const question = text.trim();
		const chart = this.chart;
		this.refresh();
		if (!chart || !question || this.writing) return false;
		const mode = this.other ? 'other' : 'own';
		if (this.left === 0) {
			track('question_limit', { mode });
			return false;
		}
		this.answers.unshift({
			id: this.next++,
			question,
			status: 'writing',
			sections: [],
			summary: null,
			reason: null,
			chart
		});
		// The proxied entry, so the stream's writes show on the page.
		const entry = this.answers[0];
		const ac = new AbortController();
		this.controllers.add(ac);
		track('question_ask', { mode });
		void this.fetcher(
			questionRequest(chart, question, this.locale, this.other),
			(e) => {
				if (ac.signal.aborted) return;
				if (e.t === 'section') entry.sections.push(e.section);
				else if (e.t === 'summary') entry.summary = e.text;
			},
			ac.signal
		).then((outcome: ReadingOutcome) => {
			this.controllers.delete(ac);
			if (ac.signal.aborted || outcome === 'aborted') return;
			if (outcome === 'done') {
				entry.status = 'done';
				// Only a written answer counts, as in the Telegram bot.
				const now = this.now();
				this.times = [...readTimes(this.storage(), now), now];
				writeTimes(this.storage(), this.times, now);
				track('question_done', { mode });
				if (this.left === 0) track('question_limit', { mode });
			} else {
				entry.status = 'failed';
				entry.reason = outcome;
				track('question_fail', { reason: outcome === 'stopped' ? 'error' : outcome, mode });
			}
		});
		return true;
	}

	/** Asks a failed question again, in its place at the top. */
	retry(id: number): void {
		const failed = this.answers.find((a) => a.id === id && a.status === 'failed');
		if (!failed || this.writing) return;
		this.answers = this.answers.filter((a) => a !== failed);
		this.ask(failed.question);
	}

	/** Stops any answer being written and forgets them all (the counted times stay). */
	reset(): void {
		for (const ac of this.controllers) ac.abort();
		this.controllers.clear();
		this.answers = [];
	}
}

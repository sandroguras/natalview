// The chapters of "Your 2027" for the chart on screen. Written on request, one month at a time, and kept in this
// browser (never on the site) so a paid year opens again without being written twice.
import { track } from '$lib/analytics';
import type { Chart } from '$lib/astro/types';
import type { Locale } from '$lib/i18n/locales';
import { chartPayload } from '$lib/reading/payload';
import { fetchReading, type ReadingOutcome } from '$lib/reading/client';
import type { ReadingRequest, ReadingSection } from '$lib/reading/types';
import { yearMonths, type YearMonth } from './months';
import { forgetPaid, paidSession } from './purchase.svelte';

export type MonthStatus = 'idle' | 'writing' | 'done' | 'failed';
export interface MonthText {
	status: MonthStatus;
	sections: ReadingSection[];
	summary: string | null;
	reason: Exclude<ReadingOutcome, 'done' | 'aborted'> | null;
}

const blank = (): MonthText => ({ status: 'idle', sections: [], summary: null, reason: null });
const TEXT_KEY = 'natal-year-text';

/** A short key for a chart in this browser's store (not secret: it never leaves the browser). */
function localKey(c: Chart, locale: Locale): string {
	const s = `${locale}|${c.input.settings.zodiac}|${c.points.map((p) => p.lon.toFixed(2)).join(',')}`;
	let h = 5381;
	for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
	return (h >>> 0).toString(36);
}

export class YearSession {
	months = $state<MonthText[]>(Array.from({ length: 12 }, blank));
	/** The paid session, when this browser has one. */
	session = $state<string | null>(null);
	/** The purchase already covers two other charts. */
	full = $state(false);
	plan = $state.raw<YearMonth[] | null>(null);
	private chart: Chart | null = null;
	private locale: Locale = 'en';
	private key = '';
	private controllers = new Set<AbortController>();

	constructor(private fetcher: typeof fetchReading = fetchReading) {}

	setSource(chart: Chart | null, locale: Locale): void {
		if (chart === this.chart && locale === this.locale) return;
		this.stop();
		this.chart = chart;
		this.locale = locale;
		this.plan = null;
		this.full = false;
		this.months = Array.from({ length: 12 }, blank);
		this.key = chart ? localKey(chart, locale) : '';
		this.session = paidSession();
		if (chart) this.restore();
	}

	/** Works the months out (the dates, lunations and what is sent), once per chart. */
	prepare(): YearMonth[] | null {
		if (!this.chart) return null;
		this.plan ??= yearMonths(this.chart);
		this.session = paidSession();
		return this.plan;
	}

	get paid(): boolean {
		return !!this.session;
	}

	/** The request body for a month, also what the checkout takes (January's, to tie the purchase to this chart). */
	request(month: number): ReadingRequest | null {
		const plan = this.prepare();
		if (!plan || !this.chart) return null;
		const base = { mode: 'year' as const, locale: this.locale, chart: chartPayload(this.chart), year: plan[month - 1].payload };
		return month > 1 && this.session ? { ...base, session: this.session } : base;
	}

	/** Writes one month; resolves when it ended (written, failed or stopped). */
	write(month: number): Promise<void> {
		const req = this.request(month);
		const entry = this.months[month - 1];
		if (!req || entry.status === 'writing' || entry.status === 'done') return Promise.resolve();
		Object.assign(entry, blank(), { status: 'writing' });
		const ac = new AbortController();
		this.controllers.add(ac);
		return this.fetcher(
			req,
			(e) => {
				if (ac.signal.aborted) return;
				if (e.t === 'section') entry.sections.push(e.section);
				else if (e.t === 'summary') entry.summary = e.text;
			},
			ac.signal
		).then((outcome) => {
			this.controllers.delete(ac);
			if (ac.signal.aborted || outcome === 'aborted') return;
			if (outcome === 'done') {
				entry.status = 'done';
				this.save();
				track('year_month', { month: String(month), mode: month === 1 && !this.paid ? 'free' : 'paid' });
				return;
			}
			entry.status = 'failed';
			entry.reason = outcome;
			if (outcome === 'unpaid') {
				// The receipt in this browser is not (or no longer) a paid one: back to the offer.
				forgetPaid();
				this.session = null;
			}
			if (outcome === 'full') this.full = true;
		});
	}

	/** Every month not written yet, two at a time, in order (January too, if it isn't there). */
	async writeAll(): Promise<void> {
		if (!this.paid) return;
		const queue = this.months.flatMap((m, i) => (m.status === 'idle' || m.status === 'failed' ? [i + 1] : []));
		for (const m of queue) if (this.months[m - 1].status === 'failed') Object.assign(this.months[m - 1], blank());
		const worker = async () => {
			while (queue.length && this.paid && !this.full) await this.write(queue.shift()!);
		};
		await Promise.all([worker(), worker()]);
	}

	stop(): void {
		for (const ac of this.controllers) ac.abort();
		this.controllers.clear();
		for (const m of this.months) if (m.status === 'writing') Object.assign(m, blank());
	}

	private save(): void {
		try {
			const done = this.months.map((m) => (m.status === 'done' ? { sections: m.sections, summary: m.summary } : null));
			const all = JSON.parse(localStorage.getItem(TEXT_KEY) ?? '{}') as Record<string, unknown>;
			all[this.key] = done;
			localStorage.setItem(TEXT_KEY, JSON.stringify(all));
		} catch {
			// Storage full or blocked: the year stays on screen for this visit.
		}
	}

	private restore(): void {
		try {
			const all = JSON.parse(localStorage.getItem(TEXT_KEY) ?? '{}') as Record<string, ({ sections: ReadingSection[]; summary: string | null } | null)[]>;
			const saved = all[this.key];
			if (!Array.isArray(saved)) return;
			saved.forEach((m, i) => {
				if (m && i < 12) this.months[i] = { status: 'done', sections: m.sections, summary: m.summary, reason: null };
			});
		} catch {}
	}
}

// "Your 2027" taken away: a calendar file of the key dates (worked out on the page, no AI), the year as plain text,
// and a page to print or save as PDF. Built in the browser from what is on screen; nothing is sent anywhere.
import type { Messages } from '$lib/i18n';
import { LOCALE_INFO, type Locale } from '$lib/i18n/locales';
import { plainMarks } from '$lib/reading/marks';
import { dayMonth, jdToDate, transitName } from '$lib/transits/text';
import type { YearMonth } from './months';
import type { MonthText } from './session.svelte';

/** "January 2027" in the page's language (Russian and Ukrainian without the trailing "г."/"р."). */
export function monthTitle(locale: Locale, month: number, year: number): string {
	const d = new Date(Date.UTC(year, month - 1, 15));
	return new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, { month: 'long', year: 'numeric', timeZone: 'UTC' })
		.format(d)
		.replace(/\s(г|р)\.$/, '')
		.replace(/^./, (c) => c.toLocaleUpperCase(LOCALE_INFO[locale].intl));
}

const sign = (m: Messages, lon: number) => m.signs[Math.floor((((lon % 360) + 360) % 360) / 30)];

/** A transit's dates as the month shows them: since (if it began before), begins, exact, until. */
export function transitDates(t: YearMonth['transits'][number], month: YearMonth, m: Messages, locale: Locale): string {
	const long = (jd: number) => new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, { day: 'numeric', month: 'long', year: 'numeric' }).format(jdToDate(jd));
	const inYear = (jd: number) => jdToDate(jd).getFullYear() === jdToDate(month.start + 1).getFullYear();
	const fmt = (jd: number) => (inYear(jd) ? dayMonth(locale, jdToDate(jd)) : long(jd));
	const parts = [t.begins ? m.year.begins(fmt(t.span.start)) : m.year.since(fmt(t.span.start)), ...t.exact.map((jd) => m.year.exact(fmt(jd))), m.year.until(fmt(t.span.end))];
	return parts.join(' · ');
}

export function lunationLines(month: YearMonth, m: Messages, locale: Locale): string[] {
	const out: string[] = [];
	if (month.newMoon) out.push(m.year.newMoon(dayMonth(locale, jdToDate(month.newMoon.jd)), sign(m, month.newMoon.lon), month.newMoon.house));
	if (month.fullMoon) out.push(m.year.fullMoon(dayMonth(locale, jdToDate(month.fullMoon.jd)), sign(m, month.fullMoon.lon), month.fullMoon.house));
	return out;
}

/** The year's key dates as an iCalendar file: each exact pass and each beginning, and the New and Full Moons. */
/** Folds a calendar line at 75 bytes (RFC 5545): Cyrillic or CJK text runs past it fast. Never splits a letter. */
function fold(line: string): string {
	const enc = new TextEncoder();
	const out: string[] = [];
	let cur = '';
	let bytes = 0;
	for (const ch of line) {
		const n = enc.encode(ch).length;
		if (bytes + n > (out.length ? 74 : 75)) {
			out.push(cur);
			cur = '';
			bytes = 0;
		}
		cur += ch;
		bytes += n;
	}
	out.push(cur);
	return out.join('\r\n ');
}

/** `who`: a saved person's name, added to the calendar's name. */
export function yearIcs(months: YearMonth[], m: Messages, locale: Locale, who: string | null = null): string {
	const day = (jd: number) => {
		const d = jdToDate(jd);
		return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
	};
	const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
	const events: string[] = [];
	let n = 0;
	const add = (jd: number, summary: string) => {
		events.push(['BEGIN:VEVENT', `UID:year-${++n}-${day(jd)}@natalview.com`, 'DTSTAMP:20261201T000000Z', `DTSTART;VALUE=DATE:${day(jd)}`, `SUMMARY:${esc(summary)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT'].join('\r\n'));
	};
	for (const month of months) {
		for (const t of month.transits) {
			const name = transitName(m, t.span.transit, t.span.type, t.span.natal);
			if (t.begins) add(t.span.start, m.year.calBegins(name));
			for (const jd of t.exact) add(jd, m.year.calExact(name));
		}
		if (month.newMoon) add(month.newMoon.jd, lunationLines({ ...month, fullMoon: null }, m, locale)[0]);
		if (month.fullMoon) add(month.fullMoon.jd, lunationLines({ ...month, newMoon: null }, m, locale)[0]);
	}
	const name = who ? `${m.year.title} · ${who}` : m.year.title;
	return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NatalView//Your 2027//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(name)}`, ...events, 'END:VCALENDAR']
		.flatMap((block) => block.split('\r\n'))
		.map(fold)
		.join('\r\n') + '\r\n';
}

interface Chapter {
	title: string;
	dates: string[];
	text: MonthText;
}

export function chapters(months: YearMonth[], texts: MonthText[], m: Messages, locale: Locale, year: number): Chapter[] {
	return months.map((mo, i) => ({
		title: monthTitle(locale, mo.month, year),
		dates: [
			...mo.transits.map((t) => `${transitName(m, t.span.transit, t.span.type, t.span.natal)}: ${transitDates(t, mo, m, locale)}`),
			...lunationLines(mo, m, locale)
		],
		text: texts[i]
	}));
}

/** The written months as plain text (months not written yet are left out). */
export function yearText(list: Chapter[], m: Messages): string {
	const blocks: string[] = [m.year.title];
	for (const c of list) {
		if (c.text.status !== 'done') continue;
		blocks.push(`${c.title.toUpperCase()}\n${c.dates.join('\n')}`);
		for (const s of c.text.sections) {
			blocks.push(plainMarks(s.heading), ...s.paragraphs);
			if (s.strengths.length) blocks.push([`${m.reading.strengths}:`, ...s.strengths.map((x) => `- ${x}`)].join('\n'));
			if (s.watchOut.length) blocks.push([`${m.reading.watchOut}:`, ...s.watchOut.map((x) => `- ${x}`)].join('\n'));
		}
		if (c.text.summary) blocks.push(`${m.year.inShort}: ${c.text.summary}`);
	}
	blocks.push(m.reading.disclaimer);
	return blocks.join('\n\n') + '\n';
}

const html = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A plain printable page of the written months, for the browser's "Save as PDF". */
export function yearPrintHtml(list: Chapter[], m: Messages, locale: Locale): string {
	const body = list
		.filter((c) => c.text.status === 'done')
		.map((c) => {
			const sections = c.text.sections
				.map((s) => {
					const lists = [
						s.strengths.length ? `<p class="l">${html(m.reading.strengths)}</p><ul>${s.strengths.map((x) => `<li>${html(x)}</li>`).join('')}</ul>` : '',
						s.watchOut.length ? `<p class="l">${html(m.reading.watchOut)}</p><ul>${s.watchOut.map((x) => `<li>${html(x)}</li>`).join('')}</ul>` : ''
					].join('');
					return `<h3>${html(plainMarks(s.heading))}</h3>${s.paragraphs.map((p) => `<p>${html(p)}</p>`).join('')}${lists}`;
				})
				.join('');
			const short = c.text.summary ? `<p class="short"><b>${html(m.year.inShort)}:</b> ${html(c.text.summary)}</p>` : '';
			return `<section><h2>${html(c.title)}</h2><ul class="dates">${c.dates.map((d) => `<li>${html(d)}</li>`).join('')}</ul>${sections}${short}</section>`;
		})
		.join('');
	return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${html(m.year.title)}</title><style>
body{font:11pt/1.55 Georgia,'Times New Roman',serif;color:#222;max-width:40rem;margin:2rem auto;padding:0 1rem}
h1{font-size:22pt;font-weight:400;margin:0 0 1.5rem}h2{font-size:16pt;font-weight:400;margin:2rem 0 .5rem;border-top:1px solid #bbb;padding-top:1rem}
h3{font-size:12pt;margin:1rem 0 .25rem}.dates{font:9.5pt/1.5 system-ui,sans-serif;color:#555;padding-left:1rem}
.l{font:600 9pt system-ui,sans-serif;text-transform:uppercase;letter-spacing:.08em;margin:.5rem 0 0}.short{margin-top:1rem}
section{break-inside:auto}h2,h3{break-after:avoid}footer{margin-top:2rem;font-size:9pt;color:#777;font-style:italic}
</style></head><body><h1>${html(m.year.title)}</h1>${body}<footer>${html(m.reading.disclaimer)} · natalview.com</footer></body></html>`;
}

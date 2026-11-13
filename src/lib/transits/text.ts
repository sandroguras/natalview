// The words around a transit: its name, what it is about, its dates. The patterns live in each language's messages,
// so every language builds its own sentence; dates come from Intl in the page's language.
import type { NatalTarget, TransitBody, TransitSpan } from '$lib/astro/transits';
import type { AspectType } from '$lib/astro/types';
import { LOCALE_INFO, type Locale, type Messages } from '$lib/i18n';
import { jdToDate } from '$lib/vedic/dashaView';

export { jdToDate };

/** "Uranus on your Ascendant", "Saturn squares your Sun". */
export function transitName(m: Messages, t: TransitBody, type: AspectType, n: NatalTarget): string {
	return m.sky.name[type](m.bodies[t], m.sky.natal[n]);
}

/** "sudden change in how you come across". */
export function meaningLine(m: Messages, t: TransitBody, n: NatalTarget): string {
	return m.sky.meaning(m.sky.theme[t], m.sky.area[n]);
}

/** Every date on screen in the visitor's own time zone, like the date over the slider. */
const fmt = (locale: Locale, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, o);

/** "Friday, 13 November 2026", in the visitor's own time zone. */
export const fullDate = (locale: Locale, d: Date) =>
	new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
/** "20 May", "23 февраля": the month in full, so no language shows a cut abbreviation. */
export const dayMonth = (locale: Locale, d: Date) => fmt(locale, { day: 'numeric', month: 'long' }).format(d);
/** "May 2027"; Russian and Ukrainian without the "г." / "р." after the year. */
export const monthYear = (locale: Locale, d: Date) => fmt(locale, { month: 'short', year: 'numeric' }).format(d).replace(/\s(г|р)\.$/, '');
/** "21 October 2027". */
export const dayMonthYear = (locale: Locale, d: Date) => fmt(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);

/** "Today", "in 12 days", "4 months ago": days under 60, months after. */
export function relativeDay(locale: Locale, days: number, todayWord: string): string {
	if (days === 0) return todayWord;
	const rtf = new Intl.RelativeTimeFormat(LOCALE_INFO[locale].intl, { numeric: 'always' });
	return Math.abs(days) < 60 ? rtf.format(days, 'day') : rtf.format(Math.round(days / 30.44), 'month');
}

/** A key for one span: two passes of one contact a year apart are two spans. */
export const spanKey = (s: Pick<TransitSpan, 'transit' | 'type' | 'natal' | 'start'>) => `${s.transit}-${s.type}-${s.natal}-${Math.round(s.start)}`;

/** "Jul 2026 to Mar 2028 · exact 20 May": the next exact day from `atJd`, else the last one passed. */
export function spanLine(m: Messages, locale: Locale, s: TransitSpan, atJd: number): string {
	const span = m.sky.span(monthYear(locale, jdToDate(s.start)), monthYear(locale, jdToDate(s.end)));
	const next = s.exact.find((x) => x >= atJd);
	const last = [...s.exact].reverse().find((x) => x < atJd);
	const ex =
		next !== undefined ? m.sky.exact(dayMonth(locale, jdToDate(next))) : last !== undefined ? m.sky.wasExact(dayMonth(locale, jdToDate(last))) : '';
	return ex ? `${span} · ${ex}` : span;
}

import type { Messages } from '$lib/i18n';
import type { GrahaId, VedicChart } from './types';

/** The name a graha goes by in the page's language: familiar for the seven visible ones, Sanskrit for Rahu and Ketu. */
export function grahaName(id: GrahaId, m: Messages): string {
	return id === 'rahu' || id === 'ketu' ? m.vedic.sanskrit[id] : m.bodies[id];
}

/**
 * "a or b" in the language's own words. Three (a planet crossing two borders in one day) go through the
 * browser's list format for "a, b or c"; where that is missing, the two-way phrase is nested.
 */
export function eitherOf(items: string[], m: Messages, intl: string): string {
	if (items.length === 1) return items[0];
	if (items.length === 2) return m.vedic.table.or(items[0], items[1]);
	try {
		return new Intl.ListFormat(intl, { type: 'disjunction' }).format(items);
	} catch {
		return items.slice(1).reduce((a, b) => m.vedic.table.or(a, b));
	}
}

/** One row of the Vedic big three: its label, the signs behind its glyph (none for the nakshatra), and its words. */
export interface BigThreeRow { label: string; signs: number[]; text: string }

/**
 * The home panel's big three, the Vedic way: lagna, Moon sign, Moon's nakshatra. Without a birth time there is no
 * lagna, and a Moon that may change sign or nakshatra that day shows every candidate, as the table does. Shared by
 * the panel and the pictures, so both say the same.
 */
export function bigThree(chart: VedicChart, m: Messages, intl: string): BigThreeRow[] {
	const moon = chart.grahas.find((g) => g.id === 'moon')!;
	const signRow = (label: string, signs: number[]) => ({ label, signs, text: eitherOf(signs.map((s) => m.signs[s]), m, intl) });
	return [
		...(chart.lagna ? [signRow(m.vedic.lagna, chart.lagna.signs)] : []),
		signRow(m.result.moon, moon.signs),
		{ label: m.vedic.table.nakshatra, signs: [], text: eitherOf(moon.nakshatras.map((n) => m.vedic.nakshatras[n]), m, intl) }
	];
}

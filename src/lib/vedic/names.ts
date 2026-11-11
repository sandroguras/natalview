import type { Messages } from '$lib/i18n';
import type { GrahaId } from './types';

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

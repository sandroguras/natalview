import type { Messages } from '$lib/i18n';
import type { BirthFormValue } from './types';

/**
 * Why "Cast my chart" is disabled, in words, or null. Problems that already show their own message
 * (DST overlap or gap, future or too-early dates) are not repeated here.
 */
export function castBlocker(value: BirthFormValue, m: Messages, who: 'own' | 'other' = 'own'): string | null {
	const b = who === 'other' ? m.pair.blocker : m.blocker;
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value.date)) return b.date;
	if (value.time !== null && !/^\d{2}:\d{2}$/.test(value.time)) return b.time;
	if (!value.place) return b.place;
	return null;
}

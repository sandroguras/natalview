import type { Messages } from '$lib/i18n';
import type { BirthFormValue } from './types';

/**
 * Why "Cast my chart" is disabled, in words, or null. Problems that already show their own message
 * (DST overlap or gap, future or too-early dates) are not repeated here.
 */
export function castBlocker(value: BirthFormValue, m: Messages): string | null {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value.date)) return m.blocker.date;
	if (value.time !== null && !/^\d{2}:\d{2}$/.test(value.time)) return m.blocker.time;
	if (!value.place) return m.blocker.place;
	return null;
}

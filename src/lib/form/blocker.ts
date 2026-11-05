import type { BirthFormValue } from './types';

/**
 * Why "Cast my chart" is disabled, in words, or null. Problems that already show their own message
 * (DST overlap or gap, future or too-early dates) are not repeated here.
 */
export function castBlocker(value: BirthFormValue): string | null {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value.date)) return 'Enter your date of birth.';
	if (value.time !== null && !/^\d{2}:\d{2}$/.test(value.time)) return 'Enter your birth time, or tick “I don’t know the birth time”.';
	if (!value.place) return 'Choose your place of birth from the suggestions.';
	return null;
}

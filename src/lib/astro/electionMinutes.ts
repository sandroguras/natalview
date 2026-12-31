import { monthStart } from './profectionCursor';
import type { WindowJD } from './electionTypes';
import { julianDayUT } from './julian';

export const SKY_FROM = julianDayUT(1800, 1, 2, 0);
export const SKY_UNTIL = julianDayUT(2400, 1, 1, 0);
export const MINUTE = 1 / 1440;

/** A result can be opened only if at least one whole UTC minute lies inside it. */
export function selectableMinutes(windows: readonly WindowJD[]) {
	return windows.flatMap(({ start, end }) => {
		const first = monthStart(start);
		const last = monthStart(end) - MINUTE;
		return first <= last + 1e-9 ? [{ first, last: Math.max(first, last) }] : [];
	});
}

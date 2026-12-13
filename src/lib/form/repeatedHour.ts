import type { ShortLink } from '$lib/share/short';
import { resolveBirthTime, type BirthTimeResult } from '$lib/time/resolve';
import type { BirthFormValue, Place } from './types';

/**
 * A time the clocks went through twice: the form asks "First" or "Second". The answer is kept as `overlap`, and with
 * it that hour's offset, which is what links, My people and the charts already built compare and carry.
 */
export function pickHour(form: BirthFormValue, hour: 'earlier' | 'later', offsetMinutes: number): void {
	form.overlap = hour;
	form.offsetOverrideMinutes = offsetMinutes;
}

/** The form's offset is the answer to that question, not one typed by hand. */
export const hourPicked = (form: BirthFormValue, resolved: BirthTimeResult | null): boolean =>
	form.overlap !== undefined && resolved?.status === 'ok' && resolved.repeated;

/** Before the time or the place changes: the answer was for the old ones. An offset typed by hand stays. */
export function dropPickedHour(form: BirthFormValue, resolved: BirthTimeResult | null): void {
	if (hourPicked(form, resolved)) form.offsetOverrideMinutes = undefined;
	form.overlap = undefined;
}

/** A link's offset as the form keeps it: one of a repeated hour's two is the answer, any other was typed by hand. */
export function offsetFromLink(
	link: Pick<ShortLink, 'date' | 'time' | 'offsetMinutes'>,
	place: Place
): Pick<BirthFormValue, 'offsetOverrideMinutes' | 'overlap'> {
	const offsetOverrideMinutes = link.offsetMinutes;
	if (offsetOverrideMinutes === undefined) return {};
	try {
		const r = resolveBirthTime({ date: link.date, time: link.time, tz: place.tz, lon: place.lon });
		if (r.status === 'overlap') {
			if (offsetOverrideMinutes === r.earlierOffsetMinutes) return { offsetOverrideMinutes, overlap: 'earlier' };
			if (offsetOverrideMinutes === r.laterOffsetMinutes) return { offsetOverrideMinutes, overlap: 'later' };
		}
	} catch {
		// A zone that can't be read: the offset alone is enough for the chart.
	}
	return { offsetOverrideMinutes };
}

import { SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import { monthStart } from '$lib/astro/profectionCursor';
import type { SkyChange } from './skyChanges';
import type { SkyPass } from './skyPasses';

export type DayTarget = SkyPass | Pick<SkyPass, 'jd' | 'moving'>;

/** Round only at the handoff to the minute-based clock. */
export const passMinute = (jd: number) => Math.round(jd * 1440) / 1440;

/** A cached block covers all 365-day windows beginning in the same 32 days. */
export const blockStart = (moment: number) => Math.max(SKY_FROM, Math.floor(moment / 32) * 32 - 1 / 1440);
export const blockEnd = (start: number, last: number) => Math.min(start + 397, SKY_UNTIL, last + 0.5 / 1440);

/** Stations and house entries need the first clock reading in the new state. */
export const changeMinute = monthStart;

export function upcomingChanges(events: SkyChange[], moment: number, last: number) {
	return upcoming(events, moment, last, changeMinute);
}

export function upcomingPasses<T extends { jd: number }>(events: T[], moment: number, last: number) {
	return upcoming(events, moment, last, passMinute);
}

function upcoming<T extends { jd: number }>(
	events: T[],
	moment: number,
	last: number,
	toMinute: (jd: number) => number
) {
	const from = passMinute(moment);
	const until = Math.min(from + 365, SKY_UNTIL);
	const final = passMinute(last);
	return events.filter(({ jd }) => {
		// A pass rounded up to the selected minute must remain on the dashboard after the jump.
		const minute = toMinute(jd);
		return minute >= from && minute < until && minute <= final;
	});
}

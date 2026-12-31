import { SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import type { SkyPass } from './skyPasses';

/** Round only at the handoff to the minute-based clock. */
export const passMinute = (jd: number) => Math.round(jd * 1440) / 1440;

/** A cached block covers all 365-day windows beginning in the same 32 days. */
export const blockStart = (moment: number) => Math.max(SKY_FROM, Math.floor(moment / 32) * 32 - 0.5 / 1440);
export const blockEnd = (start: number, last: number) => Math.min(start + 397, SKY_UNTIL, last + 0.5 / 1440);

export function upcomingPasses(events: SkyPass[], moment: number, last: number) {
	const from = passMinute(moment);
	const until = Math.min(from + 365, SKY_UNTIL);
	const final = passMinute(last);
	return events.filter(({ jd }) => {
		// A pass rounded up to the selected minute must remain on the dashboard after the jump.
		const minute = passMinute(jd);
		return minute >= from && minute < until && minute <= final;
	});
}

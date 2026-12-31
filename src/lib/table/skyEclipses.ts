// The solar and lunar eclipses of an interval and what they touch in the natal chart. Calculated on the device: nothing
// here is sent or logged.
import { bodyPosition, nextEclipse, type EclipseKind } from '$lib/astro/ephemeris';
import type { AspectType, BodyId, Chart } from '$lib/astro/types';
import { skyInterval } from './skyPasses';
import { timingContacts } from './timingContacts';

export interface SkyEclipse {
	/** The global maximum, Julian Day (UT). */
	jd: number;
	/** The eclipsed body: the Sun in a solar eclipse, the Moon in a lunar one. */
	moving: 'sun' | 'moon';
	kind: EclipseKind;
	/** Longitude of the eclipsed body at the maximum, in the chart's zodiac. */
	lon: number;
	/** Closest first. */
	contacts: { natal: BodyId; type: AspectType; orb: number }[];
}

/** The timing contacts of one moving body, without the natal Moon when the birth time is unknown. */
function contactsAt(natal: Chart, moving: 'sun' | 'moon', lon: number, speed: number): SkyEclipse['contacts'] {
	const points = natal.input.timeKnown ? natal.points : natal.points.filter((p) => p.id !== 'moon');
	const point = { id: moving, lon, speed, retrograde: false, sign: Math.floor(lon / 30), house: null };
	return timingContacts({ ...natal, points }, { ...natal, points: [point] }).map(({ natal: id, type, orb }) => ({
		natal: id,
		type,
		orb
	}));
}

/**
 * Every solar and lunar eclipse whose global maximum falls in [from, until), in order of time, wherever on Earth it is
 * visible. Both moments are Julian Days (UT), at most 400 days apart. Contacts follow `timingContacts` with the chart's
 * zodiac and settings. Without a birth time the natal Moon and the angles are left out.
 *
 * The part of the interval outside the ephemeris' range is ignored. Needs `initEphemeris()` first.
 */
export function skyEclipses(chart: Chart, from: number, until: number): SkyEclipse[] {
	const interval = skyInterval(from, until);
	if (!interval) return [];
	const { first, end } = interval;
	const out: SkyEclipse[] = [];
	for (const moving of ['sun', 'moon'] as const) {
		// The search passes over an eclipse at its very start, so it begins a day early. Two of a kind are never closer
		// than a lunation, so a day after each maximum is a safe place to go on from.
		let start = first - 1;
		while (start < end) {
			const { jd, kind } = nextEclipse(start, moving);
			if (!(jd > start)) throw new Error(`Eclipse search went back for ${moving}`);
			if (jd >= end) break;
			if (jd >= first) {
				const { lon, speed } = bodyPosition(jd, moving, chart.input.settings.zodiac);
				out.push({ jd, moving, kind, lon, contacts: contactsAt(chart, moving, lon, speed) });
			}
			start = jd + 1;
		}
	}
	return out.sort((x, y) => x.jd - y.jd);
}

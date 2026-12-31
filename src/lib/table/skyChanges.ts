// The moments a planet turns retrograde or direct, and the moments a slow planet moves into another natal house.
// Calculated on the device: nothing here is sent or logged.
import { houseOf } from '$lib/astro/chart';
import { bodyPosition } from '$lib/astro/ephemeris';
import { RING_BODIES, TRANSIT_BODIES, type RingBody } from '$lib/astro/transits';
import type { BodyId, Chart } from '$lib/astro/types';
import { crossings, samplesOf, skyInterval } from './skyPasses';

/** `jd` is a Julian Day (UT). The other fields tell how things stand just after it. */
export type SkyChange =
	| { kind: 'station'; moving: BodyId; jd: number; retrograde: boolean }
	| { kind: 'house'; moving: BodyId; jd: number; house: number; retrograde: boolean };

/** Mercury to Pluto: the Sun and the Moon never turn. */
const STATION_BODIES = RING_BODIES.filter((id) => id !== 'sun' && id !== 'moon');
const HOUSE_BODIES: ReadonlySet<RingBody> = new Set<RingBody>(TRANSIT_BODIES);
/** Degrees to either side of a cusp where the house is read. */
const BESIDE = 1e-9;

/**
 * Every station of Mercury to Pluto and every move of Jupiter to Pluto into another natal house in [from, until), in
 * order of time. The interval follows the rules of `skyPasses`: Julian Days (UT), at most 400 days, and the part outside
 * the ephemeris' range is ignored. Positions and cusps are in the chart's own zodiac.
 *
 * A planet that goes back over a cusp returns to the house before it, and one that only touches a cusp changes nothing.
 * Without a birth time there are no houses, so only stations are given. Simultaneous changes keep the order of the
 * planets, a station first. Needs `initEphemeris()` first.
 */
export function skyChanges(chart: Chart, from: number, until: number): SkyChange[] {
	const interval = skyInterval(from, until);
	if (!interval) return [];

	const { timeKnown, settings } = chart.input;
	const cusps = timeKnown ? chart.cusps : null;

	const out: SkyChange[] = [];
	for (const moving of STATION_BODIES) {
		const samples = samplesOf(moving, settings.zodiac, interval.first, interval.end);
		for (const { jd, turnsRetrograde } of samples) {
			if (turnsRetrograde !== undefined) out.push({ kind: 'station', moving, jd, retrograde: turnsRetrograde });
		}
		if (!cusps || !HOUSE_BODIES.has(moving)) continue;

		const lonAt = (jd: number) => bodyPosition(jd, moving, settings.zodiac).lon;
		for (const cusp of new Set(cusps)) {
			for (const { jd, from: came, to: went } of crossings(samples, cusp, lonAt)) {
				if (went === 0) continue;
				// Read beside the cusp: the moment itself may fall a hair to either side of it.
				const house = houseOf(cusp + went * BESIDE, cusps);
				if (house === houseOf(cusp + came * BESIDE, cusps)) continue;
				out.push({ kind: 'house', moving, jd, house, retrograde: went < 0 });
			}
		}
	}
	return out.sort((x, y) => x.jd - y.jd);
}

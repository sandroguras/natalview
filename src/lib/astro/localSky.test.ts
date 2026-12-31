import {
	Body,
	EquatorFromVector,
	GeoVector,
	Horizon,
	MakeTime,
	Observer,
	RotateVector,
	Rotation_EQJ_EQD,
	SearchAltitude,
	SetDeltaTFunction
} from 'astronomy-engine';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SKY_FROM, SKY_UNTIL } from './electionMinutes';
import { PLANETS, type Planet } from './electionTypes';
import type * as Ephemeris from './ephemeris';
import { deltaTSeconds, initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { localSky, solarEvents, type SolarEvent } from './localSky';

/** Every moment the ephemeris is asked about. */
const asked = vi.hoisted(() => ({ sun: [] as number[], sidereal: [] as number[] }));

vi.mock('./ephemeris', async (importOriginal) => {
	const original = await importOriginal<typeof Ephemeris>();
	return {
		...original,
		equatorialPosition: (...args: Parameters<typeof original.equatorialPosition>) => {
			asked.sun.push(args[0]);
			return original.equatorialPosition(...args);
		},
		siderealTimeDeg: (jd: number) => {
			asked.sidereal.push(jd);
			return original.siderealTimeDeg(jd);
		}
	};
});

const J2000 = 2451545;
const SECOND = 1 / 86400;
const SUN_ALTITUDE = -0.833;
const BODY: Record<Planet, Body> = {
	sun: Body.Sun,
	moon: Body.Moon,
	mercury: Body.Mercury,
	venus: Body.Venus,
	mars: Body.Mars,
	jupiter: Body.Jupiter,
	saturn: Body.Saturn,
	uranus: Body.Uranus,
	neptune: Body.Neptune,
	pluto: Body.Pluto
};

beforeAll(async () => {
	await initEphemeris();
	// One ΔT for both engines, as in crosscheck.ts. Astronomy Engine passes days since J2000 UT.
	SetDeltaTFunction((ut: number) => deltaTSeconds(ut + J2000));
});
beforeEach(() => {
	asked.sun = [];
	asked.sidereal = [];
});

/** Astronomy Engine's own geocentric view, of date and without refraction. */
function reference(planet: Planet, jd: number, lat: number, lon: number) {
	const time = MakeTime(jd - J2000);
	const eq = EquatorFromVector(RotateVector(Rotation_EQJ_EQD(time), GeoVector(BODY[planet], time, true)));
	const { altitude, azimuth } = Horizon(time, new Observer(lat, lon, 0), eq.ra, eq.dec);
	return { altitude, azimuth, dec: eq.dec };
}

/** Sunrises and sunsets by Astronomy Engine: a plain two-minute scan, then halving. */
function referenceEvents(from: number, until: number, lat: number, lon: number): SolarEvent[] {
	const above = (jd: number) => reference('sun', jd, lat, lon).altitude >= SUN_ALTITUDE;
	const events: SolarEvent[] = [];
	const count = Math.ceil((until - from) * 720);
	let a = from;
	let atA = above(a);
	for (let i = 1; i <= count; i++) {
		const b = from + ((until - from) * i) / count;
		const atB = above(b);
		if (atA !== atB) {
			let low = a;
			let high = b;
			while (high - low > 1e-8) {
				const mid = (low + high) / 2;
				if (above(mid) === atB) high = mid;
				else low = mid;
			}
			events.push({ jd: high, rising: atB });
		}
		a = b;
		atA = atB;
	}
	return events;
}

const sunAltitude = (jd: number, lat: number, lon: number) => localSky(jd, lat, lon)[0].altitude;
const directions = (events: SolarEvent[]) => events.map((e) => e.rising);

/** Same events in the same order, with Astronomy Engine's Sun at the horizon altitude at each of our times. */
function expectSameEvents(from: number, until: number, lat: number, lon: number): SolarEvent[] {
	const events = solarEvents(from, until, lat, lon);
	expect(directions(events)).toEqual(directions(referenceEvents(from, until, lat, lon)));
	for (const { jd } of events) {
		expect(Math.abs(reference('sun', jd, lat, lon).altitude - SUN_ALTITUDE)).toBeLessThan(0.003);
	}
	return events;
}

// Invented moments and places, not anyone's birth data.
const MOMENTS = [
	julianDayUT(1803, 2, 11, 6.25),
	julianDayUT(1958, 9, 30, 23.9),
	julianDayUT(2031, 3, 10, 7.3),
	julianDayUT(2391, 7, 4, 17.5)
];
const PLACES: [number, number][] = [
	[0, 0],
	[47, 20],
	[-33, 151],
	[64.5, -147],
	[-54, -179.9],
	[12, 179.9],
	[90, 0],
	[-90, 40]
];

describe('the sky over a place', () => {
	it.each(PLACES)('agrees with Astronomy Engine at %f, %f', (lat, lon) => {
		for (const jd of MOMENTS) {
			const sky = localSky(jd, lat, lon);
			expect(sky.map((p) => p.id)).toEqual([...PLANETS]);
			for (const { id, altitude, azimuth } of sky) {
				const ref = reference(id, jd, lat, lon);
				const turn = ((azimuth - ref.azimuth + 540) % 360) - 180;
				expect(Math.abs(altitude - ref.altitude), `${id} altitude`).toBeLessThan(0.02);
				// A degree of azimuth shrinks towards the zenith.
				expect(Math.abs(turn) * Math.cos((altitude * Math.PI) / 180), `${id} azimuth`).toBeLessThan(0.02);
				expect(azimuth).toBeGreaterThanOrEqual(0);
				expect(azimuth).toBeLessThan(360);
			}
		}
	});

	it('has the Sun in the east at sunrise and in the west at sunset', () => {
		const from = julianDayUT(2031, 3, 20, 0);
		for (const { jd, rising } of solarEvents(from, from + 2, 47, 20)) {
			expect(Math.abs(localSky(jd, 47, 20)[0].azimuth - (rising ? 90 : 270))).toBeLessThan(3);
		}
	});

	it('is empty outside the ephemeris, without calculating', () => {
		for (const jd of [SKY_FROM - 0.01, SKY_UNTIL]) expect(localSky(jd, 47, 20)).toEqual([]);
		expect(asked.sun).toEqual([]);
		expect(localSky(SKY_FROM, 47, 20)).toHaveLength(10);
	});

	it('refuses malformed input', () => {
		expect(() => localSky(NaN, 0, 0)).toThrow(RangeError);
		expect(() => localSky(MOMENTS[0], 90.1, 0)).toThrow(RangeError);
		expect(() => localSky(MOMENTS[0], 0, Infinity)).toThrow(RangeError);
	});
});

describe('sunrise and sunset', () => {
	const STARTS = [julianDayUT(1991, 6, 19, 5.1), julianDayUT(2024, 12, 19, 13.7), julianDayUT(2031, 3, 10, 7.3)];

	it.each([
		[0, 0],
		[47, 20],
		[-33, 151],
		[35, -120],
		[-41, 179.9],
		[52, -179.9]
	])('are within a second of Astronomy Engine at %f, %f', (lat, lon) => {
		for (const from of STARTS) {
			const events = expectSameEvents(from, from + 5, lat, lon);
			const expected = referenceEvents(from, from + 5, lat, lon);
			expect(events.length).toBeGreaterThanOrEqual(9);
			events.forEach(({ jd }, i) => expect(Math.abs(jd - expected[i].jd)).toBeLessThan(SECOND));
		}
	});

	it('are close to its own search, which adds the parallax of the Sun', () => {
		const from = STARTS[2];
		for (const [lat, lon] of [
			[47, 20],
			[-33, 151]
		]) {
			for (const rising of [true, false]) {
				const found = SearchAltitude(
					Body.Sun,
					new Observer(lat, lon, 0),
					rising ? 1 : -1,
					MakeTime(from - J2000),
					2,
					SUN_ALTITUDE
				);
				const event = solarEvents(from, from + 2, lat, lon).find((e) => e.rising === rising);
				if (!found || !event) throw new Error('Missing sunrise or sunset');
				expect(Math.abs(event.jd - (found.ut + J2000))).toBeLessThan(3 * SECOND);
			}
		}
	});

	it('cross the altitude within a second of the time given', () => {
		for (const from of STARTS) {
			for (const [lat, lon] of [
				[0, 0],
				[47, 20],
				[-54, -70]
			]) {
				for (const { jd, rising } of solarEvents(from, from + 5, lat, lon)) {
					expect(sunAltitude(jd - SECOND, lat, lon) < SUN_ALTITUDE).toBe(rising);
					expect(sunAltitude(jd + SECOND, lat, lon) > SUN_ALTITUDE).toBe(rising);
				}
			}
		}
	});

	it('do not depend on where the range starts, and split cleanly between ranges', () => {
		const from = STARTS[0];
		const whole = solarEvents(from, from + 5, 47, 20);
		expect(whole.length).toBeGreaterThan(8);
		for (const cut of [from, from + 0.3, from + 2.71, from + 5, ...whole.map((e) => e.jd)]) {
			const before = solarEvents(from, cut, 47, 20);
			const after = solarEvents(cut, from + 5, 47, 20);
			expect([...before, ...after]).toEqual(whole);
		}
		// The start belongs to the range and the end does not.
		const { jd } = whole[3];
		expect(solarEvents(jd, jd + 0.01, 47, 20)).toEqual([whole[3]]);
		expect(solarEvents(jd - 0.01, jd, 47, 20)).toEqual([]);
	});
});

describe('high latitudes', () => {
	const DECEMBER = julianDayUT(2030, 12, 21, 0);
	const JUNE = julianDayUT(2031, 6, 21, 12);
	const LON = 20;
	/** Close to the Sun's highest point on the first day and to its lowest in the second range. */
	const TURN = 0.5 - LON / 360;

	// The margins are how far the Sun gets past the sunrise altitude, in degrees.
	it.each([0.03, 0.002])('find a short day when the Sun clears the horizon by %f°', (margin) => {
		const { dec } = reference('sun', DECEMBER + TURN, 0, LON);
		const lat = 90 + dec - SUN_ALTITUDE - margin;
		const events = expectSameEvents(DECEMBER, DECEMBER + 1, lat, LON);
		expect(directions(events)).toEqual([true, false]);
		expect(events[1].jd - events[0].jd).toBeLessThan(1 / 24);
		// A little further north the Sun stays down.
		expect(solarEvents(DECEMBER, DECEMBER + 1, lat + 2 * margin, LON)).toEqual([]);
	});

	it.each([0.03, 0.002])('find a short night when the Sun dips by %f°', (margin) => {
		const { dec } = reference('sun', JUNE + TURN, 0, LON);
		const lat = 90 + SUN_ALTITUDE - margin - dec;
		const events = expectSameEvents(JUNE, JUNE + 1, lat, LON);
		expect(directions(events)).toEqual([false, true]);
		expect(events[1].jd - events[0].jd).toBeLessThan(1 / 24);
		expect(solarEvents(JUNE, JUNE + 1, lat + 2 * margin, LON)).toEqual([]);
	});

	it.each([70, 80, 89.9, 90, -70, -80, -89.9, -90])('have no events at the solstices at %f', (lat) => {
		for (const from of [DECEMBER, JUNE]) expect(solarEvents(from, from + 5, lat, LON)).toEqual([]);
	});

	it('find the one sunrise and the one sunset of the year at the poles', () => {
		const north = julianDayUT(2031, 3, 16, 0);
		const south = julianDayUT(2031, 3, 20, 0);
		expect(directions(expectSameEvents(north, north + 5, 90, LON))).toEqual([true]);
		expect(directions(expectSameEvents(south, south + 5, -90, LON))).toEqual([false]);
	});

	it.each([66, 69, 75, 85, 89.9])('agree with Astronomy Engine around the equinox at %f', (lat) => {
		const from = julianDayUT(2031, 3, 16, 0);
		expectSameEvents(from, from + 5, lat, LON);
	});
});

describe('the range', () => {
	it('is cut at the ephemeris bounds, asking for nothing outside', () => {
		expect(solarEvents(SKY_FROM - 2, SKY_FROM + 2, 47, 20)).toEqual(solarEvents(SKY_FROM, SKY_FROM + 2, 47, 20));
		expect(solarEvents(SKY_UNTIL - 2, SKY_UNTIL + 2, 47, 20)).toEqual(
			solarEvents(SKY_UNTIL - 2, SKY_UNTIL, 47, 20)
		);
		expect(solarEvents(SKY_FROM, SKY_FROM + 2, 47, 20)).toHaveLength(4);
		expect(solarEvents(SKY_UNTIL - 2, SKY_UNTIL, 47, 20)).toHaveLength(4);
		const jds = [...asked.sun, ...asked.sidereal];
		expect(jds.every((jd) => jd >= SKY_FROM && jd < SKY_UNTIL)).toBe(true);
	});

	it('is empty outside them, without calculating', () => {
		expect(solarEvents(SKY_FROM - 4, SKY_FROM, 47, 20)).toEqual([]);
		expect(solarEvents(SKY_UNTIL, SKY_UNTIL + 4, 47, 20)).toEqual([]);
		expect(solarEvents(MOMENTS[2], MOMENTS[2], 47, 20)).toEqual([]);
		expect(asked.sun).toEqual([]);
	});

	it('must run forward for at most five days at a real place', () => {
		const from = MOMENTS[2];
		expect(() => solarEvents(from, from - 1, 47, 20)).toThrow(RangeError);
		expect(() => solarEvents(from, from + 5.01, 47, 20)).toThrow(RangeError);
		expect(() => solarEvents(NaN, from, 47, 20)).toThrow(RangeError);
		expect(() => solarEvents(from, Infinity, 47, 20)).toThrow(RangeError);
		expect(() => solarEvents(from, from + 1, -91, 20)).toThrow(RangeError);
		expect(() => solarEvents(from, from + 1, 47, NaN)).toThrow(RangeError);
	});

	it('takes few positions: about 35 through a polar night, a few hundred at most otherwise', () => {
		const from = julianDayUT(2030, 12, 19, 5.3);
		expect(solarEvents(from, from + 4, 80, 20)).toEqual([]);
		expect(asked.sun.length).toBeLessThanOrEqual(40);
		asked.sun = [];
		expect(solarEvents(from, from + 4, 47, 20)).toHaveLength(8);
		expect(asked.sun.length).toBeLessThanOrEqual(300);
	});
});

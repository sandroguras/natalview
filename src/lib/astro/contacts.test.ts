import { beforeAll, describe, expect, it } from 'vitest';
import { ASPECT_ANGLES, separation } from './aspects';
import { buildChart } from './chart';
import { CONTACT_ORB, skyContacts } from './contacts';
import { initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { activeTransits, transitSpans } from './transits';
import { DEFAULT_SETTINGS, type Chart } from './types';

const cast = (jdUT: number, lat: number, lon: number, timeKnown = true): Chart =>
	buildChart({ jdUT, lat, lon, timeKnown, settings: { ...DEFAULT_SETTINGS } });

const SKY_JD = julianDayUT(2027, 3, 20, 18.5);
const BIRTH_JD = julianDayUT(1990, 5, 17, 12 + 25 / 60);
let sky: Chart;
let natal: Chart;

beforeAll(async () => {
	await initEphemeris();
	sky = cast(SKY_JD, 52.52, 13.405);
	natal = cast(BIRTH_JD, 48.8566, 2.3522);
});

const lonOf = (chart: Chart, id: string) => chart.points.find((p) => p.id === id)!.lon;

describe('skyContacts', () => {
	it('lists every contact within the orb, each with its real distance from exact', () => {
		const ids = [
			'sun',
			'moon',
			'mercury',
			'venus',
			'mars',
			'jupiter',
			'saturn',
			'uranus',
			'neptune',
			'pluto',
			'node',
			'asc',
			'mc'
		];
		const expected = ids.flatMap((s) =>
			ids.flatMap((n) =>
				ASPECT_ANGLES.map(([type, angle]) => ({
					key: `${s} ${type} ${n}`,
					orb: Math.abs(separation(lonOf(sky, s), lonOf(natal, n)) - angle)
				})).filter((x) => x.orb <= CONTACT_ORB)
			)
		);
		const found = skyContacts(sky, natal);
		expect(found.length).toBeGreaterThan(10);
		expect(found.map((c) => `${c.sky} ${c.type} ${c.natal}`).sort()).toEqual(expected.map((x) => x.key).sort());
		for (const c of found)
			expect(c.orb).toBeCloseTo(expected.find((x) => x.key === `${c.sky} ${c.type} ${c.natal}`)!.orb, 9);
	});

	it('puts the closest first', () => {
		const orbs = skyContacts(sky, natal).map((c) => c.orb);
		expect(orbs).toEqual([...orbs].sort((a, b) => a - b));
	});

	it("agrees with the site's transits on the slow planets", () => {
		const transits = activeTransits(natal, transitSpans(natal, SKY_JD - 400, SKY_JD + 400), SKY_JD);
		expect(transits.length).toBeGreaterThan(0);
		const contacts = skyContacts(sky, natal);
		for (const t of transits) {
			const c = contacts.find((x) => x.sky === t.transit && x.natal === t.natal && x.type === t.type);
			expect(c?.orb).toBeCloseTo(t.orb, 6);
			expect(c?.applying).toBe(t.applying);
		}
	});

	it('calls a contact applying when its orb is smaller a moment later, with the birth chart standing still', () => {
		const step = 1 / 86400;
		const later = cast(SKY_JD + step, 52.52, 13.405);
		for (const c of skyContacts(sky, natal)) {
			const angle = ASPECT_ANGLES.find(([type]) => type === c.type)![1];
			const orbLater = Math.abs(separation(lonOf(later, c.sky), lonOf(natal, c.natal)) - angle);
			expect(c.applying, `${c.sky} ${c.type} ${c.natal}`).toBe(orbLater < c.orb);
		}
	});

	it('leaves out the birth Moon and the angles without a birth time', () => {
		const found = skyContacts(sky, cast(BIRTH_JD, 0, 0, false));
		expect(found.length).toBeGreaterThan(0);
		expect(found.filter((c) => ['moon', 'asc', 'mc'].includes(c.natal))).toEqual([]);
		expect(found.some((c) => ['moon', 'asc', 'mc'].includes(c.sky))).toBe(true);
	});
});

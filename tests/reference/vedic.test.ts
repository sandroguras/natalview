// The Vedic chart compared with an outside program: Astro-Seek's "Sidereal Birth Chart" (Vedic) calculator,
// house system Whole Sign, ayanamsa Lahiri. The five births are invented moments, not anyone's birth data.
// The figures were read from screenshots of its nakshatra table on 2026-11-11: sign, degree and arcminute,
// nakshatra and pada for the ascendant and the nine grahas, plus the Moon's nakshatra lord.
// Astro-Seek cuts to whole arcminutes (ours minus theirs is 0 to 1 arcminute), shows the MEAN node, and spells
// some nakshatras differently, so the JSON stores each nakshatra as its index 0 to 26 (0 = Ashwini).
// Only chart 1 came with the site's own header (universal time and coordinates); for the others the universal
// time is what our time-zone pipeline gives, and the Moon agreeing to the arcminute confirms it.
// NOT covered: the Vimshottari period dates and the navamsa (D9); Astro-Seek shows neither.
import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import en from '$lib/i18n/messages/en';
import { buildVedicChart } from '$lib/vedic/chart';
import type { GrahaId, PointId } from '$lib/vedic/types';
import cases from './vedic.json';

interface RefPoint {
	sign: number;
	deg: number;
	min: number;
	nakshatra: number;
	pada: number;
}
interface RefCase {
	label: string;
	utc: string;
	lat: number;
	lon: number;
	node: 'mean';
	source: string;
	note: string;
	points: Record<PointId, RefPoint>;
	firstLord: GrahaId;
}

const NAKSHATRAS: readonly string[] = en.vedic.nakshatras;
const IDS: PointId[] = ['lagna', 'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
const refLon = (p: RefPoint) => p.sign * 30 + p.deg + p.min / 60;
const diffArcmin = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180) * 60;

function chartOf(c: RefCase, node: 'mean' | 'true') {
	const m = c.utc.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):00Z$/);
	if (!m) throw new Error(`Bad utc "${c.utc}"`);
	const jdUT = julianDayUT(+m[1], +m[2], +m[3], +m[4] + +m[5] / 60);
	return buildVedicChart({ jdUT, lat: c.lat, lon: c.lon, node, day: null });
}

beforeAll(async () => {
	await initEphemeris();
});

describe('Vedic chart against Astro-Seek', () => {
	for (const c of cases as RefCase[]) {
		describe(c.label, () => {
			let chart: ReturnType<typeof chartOf>;
			beforeAll(() => {
				chart = chartOf(c, 'mean');
			});
			const point = (id: PointId) => (id === 'lagna' ? chart.lagna! : chart.grahas.find((g) => g.id === id)!);

			for (const id of IDS) {
				it(id, () => {
					const ref = c.points[id];
					const p = point(id);
					expect(NAKSHATRAS[ref.nakshatra]).toBeDefined();
					expect(p.signs, 'sign').toEqual([ref.sign]);
					expect(p.nakshatras, 'nakshatra').toEqual([ref.nakshatra]);
					expect(p.pada, 'pada').toBe(ref.pada);
					// Their value is cut to the minute, ours is exact; the ascendant also depends on the city's coordinates.
					const d = diffArcmin(p.lon, refLon(ref));
					expect(d, `${id} differs by ${d.toFixed(2)} arcmin`).toBeLessThanOrEqual(id === 'lagna' ? 3 : 1.5);
				});
			}

			it('first period lord', () => {
				expect(chart.dasha![0].lord).toBe(c.firstLord);
			});

			it('largest difference (printed)', () => {
				const worst = Math.max(...IDS.filter((id) => id !== 'lagna').map((id) => diffArcmin(point(id).lon, refLon(c.points[id]))));
				console.log(`${c.label}: largest graha difference ${worst.toFixed(2)} arcmin`);
			});
		});
	}

	it('the true node is not the one compared: chart 1 Rahu is over 30 arcmin away', () => {
		const c = (cases as RefCase[])[0];
		const rahu = chartOf(c, 'true').grahas.find((g) => g.id === 'rahu')!;
		expect(diffArcmin(rahu.lon, refLon(c.points.rahu))).toBeGreaterThan(30);
	});
});

import { bodyPosition, houseData } from '$lib/astro/ephemeris';
import type { NodeType } from '$lib/astro/types';
import { buildDasha } from './dasha';
import { findDrishti } from './drishti';
import { nakshatraOf, navamsaSign, signOf } from './nakshatra';
import { GRAHA_ORDER, type GrahaId, type VedicChart, type VedicPoint } from './types';

const SID = 'sidereal-lahiri' as const;

type Day = { startJd: number; endJd: number } | null;

/** Sidereal longitude and retrograde flag of a graha at a moment. Ketu is Rahu + 180. */
function grahaAt(id: GrahaId, jd: number, node: NodeType): { lon: number; retrograde: boolean } {
	if (id === 'rahu' || id === 'ketu') {
		const p = bodyPosition(jd, node === 'true' ? 'true-node' : 'mean-node', SID);
		const lon = id === 'rahu' ? p.lon : (p.lon + 180) % 360;
		// The mean node always runs backward, so the flag would say nothing: only the true node shows it.
		return { lon, retrograde: node === 'true' && p.speed < 0 };
	}
	const p = bodyPosition(jd, id, SID);
	return { lon: p.lon, retrograde: p.speed < 0 };
}

/** Nakshatras from one to another, whichever way round the 27 is shorter, both ends included. */
function nakshatraRun(from: number, to: number): number[] {
	const forward = (to - from + 27) % 27;
	const step = forward <= 27 - forward ? 1 : -1;
	const count = step === 1 ? forward : 27 - forward;
	const out: number[] = [];
	for (let i = 0; i <= count; i++) out.push(((from + step * i) % 27 + 27) % 27);
	return out;
}

function pointAt(id: GrahaId, jd: number, node: NodeType, day: Day): VedicPoint {
	const { lon, retrograde } = grahaAt(id, jd, node);
	if (!day) {
		const n = nakshatraOf(lon);
		return { id, lon, retrograde, signs: [signOf(lon)], nakshatras: [n.index], pada: n.pada, house: null, navamsa: navamsaSign(lon) };
	}
	const start = grahaAt(id, day.startJd, node).lon;
	const end = grahaAt(id, day.endJd, node).lon;
	const [a, n, b] = [start, lon, end].map(nakshatraOf);
	// Start to noon, then noon to end: a graha that turns around during the day may be back where it began by
	// night, and the noon nakshatra must still be listed.
	const nakshatras = [...new Set([...nakshatraRun(a.index, n.index), ...nakshatraRun(n.index, b.index)])];
	const samePada = a.index === n.index && n.index === b.index && a.pada === n.pada && n.pada === b.pada;
	return {
		id, lon, retrograde,
		signs: [...new Set([signOf(lon), signOf(start), signOf(end)])],
		nakshatras,
		pada: samePada ? n.pada : null,
		house: null, navamsa: null
	};
}

const houseFrom = (s: number, first: number) => ((s - first + 12) % 12) + 1;

/**
 * A Vedic chart. `day === null` means the birth time is known; otherwise `jdUT` is local noon and `day` is the
 * whole local day, so anything that moves during it is listed rather than guessed. Synchronous: the ephemeris
 * must already be loaded.
 */
export function buildVedicChart(input: { jdUT: number; lat: number; lon: number; node: NodeType; day: Day }): VedicChart {
	const { jdUT, lat, lon, node, day } = input;
	const grahas = GRAHA_ORDER.map((id) => pointAt(id, jdUT, node, day));
	const moon = grahas[GRAHA_ORDER.indexOf('moon')];
	const signsOf = () => {
		const out: Partial<Record<GrahaId, number>> = {};
		for (const g of grahas) if (g.signs.length === 1) out[g.id as GrahaId] = g.signs[0];
		return out;
	};

	if (day) {
		// Without a birth time the Moon is the only anchor, and only when it stays in one sign all day.
		const firstSign = moon.signs.length === 1 ? moon.signs[0] : null;
		if (firstSign !== null) for (const g of grahas) if (g.signs.length === 1) g.house = houseFrom(g.signs[0], firstSign);
		return {
			timeKnown: false, node, lagna: null, grahas,
			houseBase: firstSign === null ? null : 'moon', firstSign,
			navamsaLagna: null, dasha: null, birthJd: jdUT, drishti: findDrishti(signsOf())
		};
	}

	const asc = houseData(jdUT, lat, lon, 'whole-sign', SID).asc;
	const n = nakshatraOf(asc);
	const firstSign = signOf(asc);
	for (const g of grahas) g.house = houseFrom(g.signs[0], firstSign);
	const lagna: VedicPoint = {
		id: 'lagna', lon: asc, retrograde: false, signs: [firstSign], nakshatras: [n.index], pada: n.pada,
		house: 1, navamsa: navamsaSign(asc)
	};
	return {
		timeKnown: true, node, lagna, grahas, houseBase: 'lagna', firstSign,
		navamsaLagna: lagna.navamsa, dasha: buildDasha(moon.lon, jdUT), birthJd: jdUT, drishti: findDrishti(signsOf())
	};
}

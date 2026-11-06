import { formatLon } from '$lib/astro/format';

/** Point on the wheel (1000×1000 viewBox, centre 500,500): ASC on the left, longitude counter-clockwise. */
export function polar(lon: number, r: number, asc: number): [number, number] {
	const t = ((180 + (lon - asc)) * Math.PI) / 180;
	return [500 + r * Math.cos(t), 500 - r * Math.sin(t)];
}

const norm = (x: number) => ((x % 360) + 360) % 360;

/**
 * Display longitudes for labels so that neighbours are at least `minGap` apart, in input order.
 * Neighbours push each other apart symmetrically, which keeps each cluster centred where it was.
 */
export function spreadLabels(lons: number[], minGap = 12.5): number[] {
	const n = lons.length;
	if (n < 2) return [...lons];
	const order = lons.map((l, i) => ({ i, l: norm(l) })).sort((a, b) => a.l - b.l);
	// Unwrap so that the largest empty arc sits at the end, keeping each cluster contiguous.
	let start = 0;
	let widest = -1;
	for (let k = 0; k < n; k++) {
		const g = norm(order[(k + 1) % n].l - order[k].l) || (n === 1 ? 360 : 0);
		if (g > widest) {
			widest = g;
			start = (k + 1) % n;
		}
	}
	const seq = Array.from({ length: n }, (_, k) => order[(start + k) % n]);
	const pos = seq.map((o, k) => (k === 0 ? o.l : o.l + (o.l < seq[0].l ? 360 : 0)));
	for (let iter = 0; iter < 500; iter++) {
		let moved = false;
		for (let k = 0; k < n - 1; k++) {
			const g = pos[k + 1] - pos[k];
			if (g < minGap - 1e-9) {
				const push = (minGap - g) / 2;
				pos[k] -= push;
				pos[k + 1] += push;
				moved = true;
			}
		}
		if (!moved) break;
	}
	const out = new Array<number>(n);
	seq.forEach((o, k) => {
		const unchanged = Math.abs(pos[k] - (o.l + (k > 0 && o.l < seq[0].l ? 360 : 0))) < 1e-12;
		out[o.i] = unchanged ? lons[o.i] : norm(pos[k]);
	});
	return out;
}

export interface AxisLabel {
	name: 'ASC' | 'DSC' | 'MC' | 'IC';
	/** Longitude where the name sits, just beside the axis line (inside the house ring). */
	nameAt: number;
	/** Longitude of the degree, hugging the axis in the zodiac band (as on Astro-Seek), clear of the sign glyph. */
	degreeAt: number;
	/** SVG rotation (degrees) that lays the degree along its axis line, never upside down. */
	rotate: number;
	/** Degree and minute within the sign, e.g. 4° and 00'; both ends of an axis read the same. */
	deg: string;
	min: string;
}

/** Sign glyphs sit at 15° of each sign; the degree label keeps at least this far from their centre. */
const GLYPH_CLEARANCE = 4.5;
const toGlyph = (lon: number) => Math.abs(norm(lon) % 30 - 15);

/**
 * The side of the axis (and how far from it) for the degree label: at least `min` degrees off the line,
 * on whichever side clears the nearest sign glyph soonest.
 */
function besideAxis(lon: number, min: number): number {
	for (let off = min; off <= 7; off += 0.25) {
		for (const side of [-1, 1]) {
			const at = lon + side * off;
			if (toGlyph(at) >= GLYPH_CLEARANCE) return norm(at);
		}
	}
	return norm(lon - min);
}

/** Direction of the line from the centre at `lon`, as an SVG rotation turned so text on it reads upright. */
function alongLine(lon: number, asc: number): number {
	let a = -(180 + lon - asc);
	a = ((a % 360) + 540) % 360 - 180; // (-180, 180]
	if (a > 90) a -= 180;
	else if (a <= -90) a += 180;
	return a === -0 ? 0 : a;
}

/** Labels for the four angles: the name beside each axis line, its exact degree out in the zodiac band. */
export function axisLabels(asc: number, mc: number, offset = 4.2): AxisLabel[] {
	const ends: [AxisLabel['name'], number, number][] = [
		['ASC', asc, 1], ['DSC', asc + 180, 1], ['MC', mc, -1], ['IC', mc + 180, -1]
	];
	return ends.map(([name, lon, side]) => {
		const { deg, min } = formatLon(lon);
		return { name, nameAt: norm(lon + side * offset), degreeAt: besideAxis(lon, 2), rotate: alongLine(lon, asc), deg: `${deg}°`, min: `${String(min).padStart(2, '0')}'` };
	});
}

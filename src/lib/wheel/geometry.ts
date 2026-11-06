import { formatDegMin } from '$lib/astro/format';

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
	/** Longitude where the name sits, just beside the axis line. */
	nameAt: number;
	/** Longitude of the degree: on the axis itself, drawn inside the house ring where the line ends. */
	degreeAt: number;
	/** Degree and minute within the sign, e.g. 4°00'; both ends of an axis read the same. */
	degree: string;
}

/** Labels for the four angles: the name beside each axis line, its exact degree where the line ends. */
export function axisLabels(asc: number, mc: number, offset = 4.2): AxisLabel[] {
	const ends: [AxisLabel['name'], number, number][] = [
		['ASC', asc, 1], ['DSC', asc + 180, 1], ['MC', mc, -1], ['IC', mc + 180, -1]
	];
	return ends.map(([name, lon, side]) => ({
		name, nameAt: norm(lon + side * offset), degreeAt: norm(lon), degree: formatDegMin(lon)
	}));
}

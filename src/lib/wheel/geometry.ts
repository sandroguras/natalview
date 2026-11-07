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
	/** Degree and minute within the sign, e.g. 4° and 00'; both ends of an axis read the same. */
	deg: string;
	min: string;
}

/** Labels for the four angles: the name beside each axis line, and its exact degree (drawn with degreeArc). */
export function axisLabels(asc: number, mc: number, offset = 4.2): AxisLabel[] {
	const ends: [AxisLabel['name'], number, number][] = [
		['ASC', asc, 1], ['DSC', asc + 180, 1], ['MC', mc, -1], ['IC', mc + 180, -1]
	];
	return ends.map(([name, lon, side]) => {
		const { deg, min } = formatLon(lon);
		return { name, nameAt: norm(lon + side * offset), deg: `${deg}°`, min: `${String(min).padStart(2, '0')}'` };
	});
}

/**
 * The turn (degrees, SVG rotate) for an axis name written on its axis, across the line and along the circle.
 * The tops of the letters face out of the wheel where that reads well (ASC from bottom to top, DSC from top to
 * bottom); near the bottom they face in instead, so no name is ever upside down.
 */
export function axisNameTurn(lon: number, asc: number): number {
	const screen = 180 - (lon - asc); // where polar() puts this longitude, y pointing down
	let turn = ((((screen + 90 + 180) % 360) + 360) % 360) - 180;
	if (turn > 90) turn -= 180;
	else if (turn < -90) turn += 180;
	return turn;
}

export interface DegreeArc {
	/** SVG path for <textPath>: an arc around the wheel centred on the axis, always running left to right. */
	d: string;
	/** Radius of the arc the text sits on. */
	r: number;
	/** Upper half: the text stands on the arc and grows outward. Lower half: it hangs from a slightly wider arc. */
	top: boolean;
}

/**
 * The arc for an axis degree written around the outside of the wheel, centred where the axis meets it.
 * Text on it reads left to right on both halves: on the lower half the arc runs the other way and sits
 * `lift` further out, so the letters, hanging inward from it, keep the same distance from the wheel.
 */
export function degreeArc(lon: number, asc: number, r: number, half: number, lift = 11): DegreeArc {
	const phi = -(180 + lon - asc); // screen angle, y pointing down
	const top = Math.sin((phi * Math.PI) / 180) <= 1e-9;
	const radius = top ? r : r + lift;
	const at = (deg: number) => [500 + radius * Math.cos((deg * Math.PI) / 180), 500 + radius * Math.sin((deg * Math.PI) / 180)];
	const [from, to] = top ? [phi - half, phi + half] : [phi + half, phi - half];
	const [x0, y0] = at(from);
	const [x1, y1] = at(to);
	const n = (v: number) => v.toFixed(2);
	return { d: `M ${n(x0)} ${n(y0)} A ${n(radius)} ${n(radius)} 0 0 ${top ? 1 : 0} ${n(x1)} ${n(y1)}`, r: radius, top };
}

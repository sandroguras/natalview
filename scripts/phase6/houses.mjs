// Sizuste Ephemeris b6029f5 (GPL-3.0-only), natal/houses.mjs and lunar elements from natal/engine.mjs.
const rad = Math.PI / 180;
export const norm = (x) => ((x % 360) + 360) % 360;
const sin = (x) => Math.sin(x * rad);
const cos = (x) => Math.cos(x * rad);
const tan = (x) => Math.tan(x * rad);
const angle = (y, x) => norm(Math.atan2(y, x) / rad);
const asin = (x) => Math.asin(Math.max(-1, Math.min(1, x))) / rad;
export const systems = ['placidus', 'whole-sign', 'koch', 'equal', 'porphyry', 'regiomontanus', 'campanus'];

export function houses(jd, lat, lon, system, epsilon, nutation, shift, ramc) {
	if (!(Math.abs(lat) < 90 && Math.abs(lon) <= 180 && systems.includes(system)))
		throw RangeError('Invalid house input');
	const t = (jd - 2451545) / 36525;
	const theta =
		ramc ??
		norm(
			280.46061837 +
				360.98564736629 * (jd - 2451545) +
				t * t * (0.000387933 - t / 38710000) +
				nutation * cos(epsilon) +
				lon
		);
	const ce = cos(epsilon),
		se = sin(epsilon),
		pole = tan(lat) * se;
	const rising = (h) => angle(cos(h), -sin(h) * ce - pole);
	const meridian = (h) => angle(sin(h), ce * cos(h));
	let mc = meridian(theta);
	const reversed = norm(rising(theta) - mc) > 180;
	const asc = norm(rising(theta) + (reversed ? 180 : 0));
	// Intersection of the prime vertical and ecliptic. In the tropics
	// select the western branch between the lower and upper meridians.
	let vertex = angle(-cos(theta) * sin(lat), sin(theta) * ce * sin(lat) - se * cos(lat));
	if (lat < 0) vertex = norm(vertex + 180);
	if (Math.abs(lat) < epsilon && norm(vertex - mc) < 180) vertex = norm(vertex + 180);
	const used = Math.abs(lat) >= 66.5 && ['placidus', 'koch'].includes(system) ? 'porphyry' : system;
	const cusps = Array(12);
	if (used === 'equal' || used === 'whole-sign') {
		const first = used === 'equal' ? norm(asc - shift) : 30 * Math.floor(norm(asc - shift) / 30);
		for (let i = 0; i < 12; i++) cusps[i] = norm(first + 30 * i);
	} else {
		const circles = used === 'campanus' || used === 'regiomontanus';
		const flip = circles && reversed ? 180 : 0;
		const span = norm(asc - mc);
		const ad = asin(tan(lat) * tan(epsilon) * sin(theta));
		function intermediate(k) {
			const d = 30 * k;
			if (used === 'porphyry') return k < 3 ? mc + (span * k) / 3 : asc + ((180 - span) * (k - 3)) / 3;
			if (used === 'koch') return rising(theta + ((k - 3) * (90 + ad)) / 3);
			if (circles) {
				// The house plane contains the local north axis. Its second vector
				// divides either the prime vertical or the celestial equator.
				const a = used === 'campanus' ? angle(sin(d) * cos(lat), cos(d)) : d;
				return angle(sin(theta + a), ce * cos(theta + a) - pole * sin(a)) + flip;
			}
			// Placidus. Solve for the RA whose own semi-arc is trisected.
			// The derivative stays positive below the polar fallback latitude.
			const factor = Math.min(k, 6 - k) / 3;
			const p = tan(lat) * tan(epsilon);
			let h = theta + d;
			for (let j = 0; j < 12; j++) {
				const q = p * sin(h);
				const step = (h - theta - d - factor * asin(q)) / (1 - (factor * p * cos(h)) / Math.sqrt(1 - q * q));
				h -= step;
				if (Math.abs(step) < 1e-11) break;
			}
			return meridian(h);
		}
		mc = norm(mc + flip);
		for (let k = 0; k < 6; k++) {
			const i = (9 + k) % 12;
			cusps[i] = norm((k === 0 ? mc : k === 3 ? asc : intermediate(k)) - shift);
			cusps[(i + 6) % 12] = norm(cusps[i] + 180);
		}
	}
	return { asc: norm(asc - shift), mc: norm(mc - shift), vertex: norm(vertex - shift), cusps, systemUsed: used };
}
// Mean lunar elements in the ecliptic of date. Project the mean apogee
// from the inclined lunar plane before taking ecliptic longitude.
function lunar(t, lilith) {
	const node = 125.04455501 + t * (-1934.1361849 + t * (0.0020762 + t * (1 / 467410 - t / 60616000)));
	if (!lilith) return node;
	const apogee = 263.3532465 + t * (4069.0137287 + t * (-0.01032 + t * (-1 / 80053 + t / 18999000)));
	const u = (apogee - node) * rad;
	return node + Math.atan2(Math.sin(u) * Math.cos(5.145396 * rad), Math.cos(u)) / rad;
}
function lahiri(t) {
	return 23.8571 + (t * (5028.796195 + t * (1.1054348 - 0.00007964 * t))) / 3600;
}
export { lunar, lahiri };

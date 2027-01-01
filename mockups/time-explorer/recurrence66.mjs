// Search for tropical returns to the natal Moon. Its motion dominates the
// seven-body absolute error, making lunar crossings useful candidate minima.
// Dates are proleptic Gregorian, with an exclusive upper limit.
export const limits66 = [Date.UTC(100, 0, 1) / 86400000 + 2440587.5, Date.UTC(3000, 0, 1) / 86400000 + 2440587.5];
const period = 27.321582;
const year = 365.2425;
export const delta66 = (a, b) => ((a - b + 540) % 360) - 180;
export function compare66(natal, match, jd) {
	const offsets = match.map((v, i) => delta66(v, natal[i]));
	const mean = offsets.reduce((s, d) => s + Math.abs(d), 0) / 7;
	return { jd, match, offsets, mean };
}

// Seed the crossings with the Moon's mean tropical motion, then solve the
// signed longitude residual. The second and later steps use secant slopes.
export function return66(seed, target, lon) {
	let t = seed,
		rate = 360 / period,
		gap = delta66(lon(seed, 1), target);
	for (let i = 0; i < 8; i++) {
		if (Math.abs(gap) < 1e-6) return t;
		const next = t - gap / rate;
		const slope = delta66(lon(next, 1), target);
		if (Math.abs(slope) < 1e-6) return next;
		rate = (slope - gap) / (next - t);
		t = next;
		gap = slope;
	}
	throw new Error('Lunar crossing did not converge');
}

export function* search66(birth, lon, start = limits66[0], end = limits66[1]) {
	const natal = Array.from({ length: 7 }, (_, i) => lon(birth, i));
	const past = [],
		future = [],
		near = [];
	const steps = Math.ceil(Math.max(birth - start, end - birth) / period) + 1;
	const keep = (list, item) => {
		list.push(item);
		list.sort((a, b) => a.mean - b.mean || a.jd - b.jd);
		if (list.length > 5) list.pop();
	};
	// Keep the near-term ranking separately so a millennium-scale match cannot
	// displace an accessible result. Ignore the first year on either side.
	const limit = (list) => (list.length === 5 ? list[4].mean * 7 : Infinity);
	let tested = 0;
	for (let k = 13; k <= steps; k++) {
		for (const sign of [-1, 1]) {
			const seed = birth + sign * k * period;
			if (seed < start - 5 || seed > end + 5) continue;
			const side = sign === 1 ? future : past;
			const cutoff = Math.max(limit(side), sign === 1 && k * period < 100 * year + 5 ? limit(near) : 0);
			// At a trial date, use the Moon residual as a conservative time
			// allowance (10 degrees/day) for how far other bodies could move.
			const days = Math.abs(delta66(lon(seed, 1), natal[1])) / 10;
			let lower = 0;
			for (const [i, rate] of [
				[0, 1.1],
				[5, 0.35],
				[6, 0.2],
				[4, 1],
				[3, 1.5],
				[2, 2.6]
			]) {
				lower += Math.max(0, Math.abs(delta66(lon(seed, i), natal[i])) - days * rate);
				if (lower > cutoff) break;
			}
			if (lower > cutoff) continue;
			const jd = return66(seed, natal[1], lon);
			if (jd < start || jd >= end || Math.abs(jd - birth) < year) continue;
			const result = compare66(
				natal,
				natal.map((_, i) => lon(jd, i)),
				jd
			);
			tested++;
			keep(side, result);
			if (sign === 1 && jd - birth <= 100 * year) keep(near, result);
		}
		if (k % 12 === 0) yield { progress: k / steps, natal, past: [...past], future: [...future], near: [...near] };
	}
	return { progress: 1, natal, past, future, near, tested };
}

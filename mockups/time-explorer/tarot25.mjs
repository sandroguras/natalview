// tarot25.mjs
const SIGNS = [
	'Aries',
	'Taurus',
	'Gemini',
	'Cancer',
	'Leo',
	'Virgo',
	'Libra',
	'Scorpio',
	'Sagittarius',
	'Capricorn',
	'Aquarius',
	'Pisces'
];
const SUITS = ['Wands', 'Pentacles', 'Swords', 'Cups']; // fire, earth, air, water
const RULERS = ['Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter'];
const SECOND = 1 / 86400;
const MAX_DAYS = 20; // the Sun needs about 10.5 days at most to cross a decan
const MAX_RATE = 2; // degrees per day, well above the Sun's real speed
const PRECISION = 1e-6; // degrees, about 0.1 seconds of solar motion

/** The 36 Book T decans in zodiac order: a inclusive, b exclusive, in degrees. */
export function tarot25() {
	return Array.from({ length: 36 }, (_, i) => {
		const signIndex = Math.floor(i / 3);
		const suit = SUITS[signIndex % 4];
		const rank = 2 + (signIndex % 3) * 3 + (i % 3); // cardinal 2-4, fixed 5-7, mutable 8-10
		return {
			a: i * 10,
			b: i * 10 + 10,
			label: `${rank} of ${suit}`,
			short: `${rank}${suit[0]}`,
			ruler: RULERS[i % 7],
			suit,
			rank,
			sign: SIGNS[signIndex]
		};
	});
}

/** Signed shortest arc from one longitude to another. */
const arc = (from, to) => ((to - from + 540) % 360) - 180;

/** Next (1) or previous (-1) solar decan boundary as {jd, index}, or null. */
export function nextDecan25(jd, longitude, direction = 1) {
	if (!Number.isFinite(jd) || typeof longitude !== 'function') return null;
	if (direction !== 1 && direction !== -1) return null;

	const sample = (time) => {
		try {
			const value = longitude(time);
			return Number.isFinite(value) && value >= 0 && value <= 360 ? value % 360 : null;
		} catch {
			return null;
		}
	};

	// Starting just over a second away skips a boundary we are already standing on.
	const start = jd + direction * (SECOND + 1e-8);
	const first = sample(start);
	if (first === null) return null;
	const step = direction === 1 ? Math.floor(first / 10) + 1 : Math.ceil(first / 10) - 1;
	const distance = Math.abs(step * 10 - first);

	// Daily steps until the boundary is bracketed. Progress is in degrees travelled.
	let lo = { time: start, value: first, progress: 0 };
	let hi = null;
	for (let day = 1; day <= MAX_DAYS; day++) {
		const time = start + direction * day;
		const value = sample(time);
		if (value === null) return null;
		const moved = direction * arc(lo.value, value);
		if (!(moved > 0 && moved < MAX_RATE)) return null;
		const point = { time, value, progress: lo.progress + moved };
		if (point.progress >= distance) {
			hi = point;
			break;
		}
		lo = point;
	}
	if (!hi) return null;

	for (let i = 0; i < 60; i++) {
		const time = lo.time + (hi.time - lo.time) / 2;
		if (time === lo.time || time === hi.time) break;
		const value = sample(time);
		if (value === null) return null;
		const progress = lo.progress + direction * arc(lo.value, value);
		if (progress < lo.progress - 1e-9 || progress > hi.progress + 1e-9) return null;
		if (progress >= distance) hi = { time, value, progress };
		else lo = { time, value, progress };
	}

	// A jump across the boundary leaves a gap that bisection cannot close.
	if (hi.progress - lo.progress > PRECISION) return null;
	// Use the later side of the bracket, where the decan starting here has begun.
	return { jd: direction === 1 ? hi.time : lo.time, index: ((step % 36) + 36) % 36 };
}

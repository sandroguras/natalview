const MINUTE = 1 / 1440;
// Longer than any real retrograde (Pluto: about 160 days). Stops a bad position source from looping forever.
const MAX_RETROGRADE = 400;
// Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon.
const CHALDEAN = [6, 5, 4, 0, 3, 2, 1];

/**
 * Full retrograde intervals of planet i (2 Mercury to 9 Pluto) that intersect [start, end], in Julian days.
 * Stations are accurate to one minute and may lie outside the bounds.
 */
export function retroCycles(start, end, i, position) {
	if (!Number.isInteger(i) || i < 2 || i > 9) throw new RangeError('Planet index must be 2 to 9');
	if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) throw new RangeError('Invalid date range');

	// Well below the shortest retrograde of each planet, so sampling cannot step over one.
	const step = i === 2 ? 1 : i <= 4 ? 2 : 5;
	const isRetro = (jd) => {
		const { speed } = position(jd, i);
		if (!Number.isFinite(speed)) throw new RangeError('Position has no valid speed');
		return speed < 0;
	};
	// Walks out of the retrograde containing jd, then bisects the station.
	const station = (jd, direction) => {
		let inside = jd;
		let outside = jd + direction * step;
		while (isRetro(outside)) {
			if (Math.abs(outside - jd) > MAX_RETROGRADE) throw new RangeError('Retrograde has no station');
			inside = outside;
			outside += direction * step;
		}
		while (Math.abs(outside - inside) > MINUTE) {
			const middle = (inside + outside) / 2;
			if (isRetro(middle)) inside = middle;
			else outside = middle;
		}
		return (inside + outside) / 2;
	};

	const cycles = [];
	let jd = start;
	while (jd <= end) {
		if (isRetro(jd)) {
			const cycle = { start: station(jd, -1), end: station(jd, 1) };
			cycles.push(cycle);
			jd = cycle.end + MINUTE;
		} else if (jd === end) break;
		else jd = Math.min(jd + step, end);
	}
	return cycles;
}

/**
 * Planetary hour at jd, or null without a normal sunrise, sunset, sunrise sequence around it.
 * offsetHours is the local UTC offset at sunrise. It only decides which weekday the planetary day belongs to.
 */
export function planetaryHour(jd, rises, sets, offsetHours = 0) {
	if (!Number.isFinite(jd) || !Number.isFinite(offsetHours)) return null;
	const sunrise = Math.max(...rises.filter((rise) => Number.isFinite(rise) && rise <= jd));
	const nextSunrise = Math.min(...rises.filter((rise) => Number.isFinite(rise) && rise > jd));
	// A longer gap means a sunrise is missing: polar day or night, or incomplete input.
	if (!(nextSunrise - sunrise < 1.5)) return null;
	const between = sets.filter((set) => set > sunrise && set < nextSunrise);
	if (between.length !== 1) return null;

	const sunset = between[0];
	const night = jd >= sunset;
	const from = night ? sunset : sunrise;
	const to = night ? nextSunrise : sunset;
	const boundary = (hour) => from + ((to - from) * hour) / 12;
	let hour = 0;
	while (hour < 11 && jd >= boundary(hour + 1)) hour++;

	const number = hour + (night ? 13 : 1);
	// 0 is Sunday. The second modulo keeps it positive for negative Julian days.
	const weekday = ((Math.floor(sunrise + offsetHours / 24 + 1.5) % 7) + 7) % 7;
	// Sunday's first hour is the Sun (position 3). The sequence runs on unbroken, 24 hours per day.
	const planet = CHALDEAN[(3 + weekday * 24 + number - 1) % 7];
	return { planet, start: boundary(hour), end: boundary(hour + 1), number };
}

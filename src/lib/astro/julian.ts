/** Julian Day for a UT calendar instant (Gregorian calendar, Meeus ch. 7). */
export function julianDayUT(y: number, m: number, d: number, hourDecimal: number): number {
	if (m <= 2) {
		y -= 1;
		m += 12;
	}
	const a = Math.floor(y / 100);
	const b = 2 - a + Math.floor(a / 4);
	return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5 + hourDecimal / 24;
}

// Approximate first dawn and last dusk of a star for an unaided eye.
// Experimental V-band approximation based on B. E. Schaefer’s visibility model.
// Coefficients need independent validation. Sky conditions can move dates by several days.
const RAD = Math.PI / 180;
const SIDEREAL = 360.98564736629;
const STEP = 1 / 288;
const HIDDEN = -99;
const SUN_MAG = -26.74;
const ZERO_MAG = -11.05;
const sin = (d) => Math.sin(d * RAD);
const cos = (d) => Math.cos(d * RAD);
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const fade = (mag) => 10 ** (-0.4 * mag);
const altitudeOf = (hour, dec, lat) =>
	Math.asin(Math.max(-1, Math.min(1, sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(hour)))) / RAD;
const separation = (ra1, dec1, ra2, dec2) =>
	Math.acos(Math.max(-1, Math.min(1, sin(dec1) * sin(dec2) + cos(dec1) * cos(dec2) * cos(ra1 - ra2)))) / RAD;
// Kasten & Young (1989), apparent altitude in degrees. Gas pressure is
// already included in the zenith extinction. As in SPECTRL2, aerosols
// share relative air mass while ozone has its own stratospheric path.
const airMass = (alt) => 1 / (sin(alt) + 0.50572 * (alt + 6.07995) ** -1.6364);
const skyMass = (alt) => 1 / (sin(alt) + 0.025 * Math.exp(-11 * sin(alt)));

/** Zenith extinction in magnitudes, split by layer. */
function extinction([pressure, celsius, humidity, clarity = 0], lat, height, sunRa) {
	const air = pressure > 0 ? pressure / 1013.25 : Math.exp(-height / 8200);
	const wet = Math.max(0.01, Math.min(0.99, humidity / 100));
	const gas = 0.1066 * air + 0.031 * 0.94 * wet * Math.exp(celsius / 15) * Math.exp(-height / 8200);
	const ozone = (0.031 * (3 + 0.4 * (lat * RAD * cos(sunRa) - cos(3 * lat)))) / 3;
	let haze =
		0.1 * Math.exp(-height / 1500) * (1 - 0.32 / Math.log(wet)) ** 1.33 * (1 + 0.33 * Math.sign(lat) * sin(sunRa));
	// A fourth value is a total coefficient below 1, or a visual range in kilometres.
	if (clarity >= 1) haze = Math.max(0, 1.086 * 1.5 * (3.912 / clarity - 0.0116));
	else if (clarity > 0) haze = Math.max(0, clarity - gas - ozone);
	return { gas, ozone, haze, total: gas + ozone + haze };
}
const dimming = (k, alt) =>
	(k.gas + k.haze) * airMass(alt) + k.ozone / Math.sqrt(1 - (cos(alt) / (1 + 20 / 6378)) ** 2);

/** Light scattered from the Sun or Moon above the horizon. */
function scattered(mag, alt, distance, k, veil) {
	const angle = Math.max(0.5, distance);
	const direct = fade(k * skyMass(Math.max(0, alt)));
	const phase = 6.2e7 / angle ** 2 + 10 ** (6.15 - angle / 40) + 10 ** 5.36 * (1.06 + cos(angle) ** 2);
	return fade(mag - ZERO_MAG + 43.27) * veil * (phase * direct + 440000 * (1 - direct));
}

/** Faintest magnitude at the eye against a sky brightness in nanolamberts. */
function threshold(sky, acuity) {
	const [c1, c2] = sky < 1500 ? [10 ** -9.8, 10 ** -1.9] : [10 ** -8.35, 10 ** -5.9];
	return -16.57 - 2.5 * Math.log10(c1 * (1 + Math.sqrt(c2 * sky)) ** 2) + 5 * Math.log10(acuity);
}

function peakOf(f, low, high) {
	const g = (Math.sqrt(5) - 1) / 2;
	for (let i = 0; i < 24; i++) {
		const a = high - g * (high - low),
			b = low + g * (high - low);
		if (f(a) > f(b)) high = b;
		else low = a;
	}
	return (low + high) / 2;
}
function edge(f, hidden, seen) {
	for (let i = 0; i < 24; i++) {
		const mid = (hidden + seen) / 2;
		if (f(mid) > 0) seen = mid;
		else hidden = mid;
	}
	return seen;
}

/**
 * Arguments match heliacal_ut. Returns [start, peak, end] in UT Julian days, or null.
 * Supports fixed stars, event 1 (first dawn) and event 2 (last dusk).
 */
export function heliacal(sw, jd, geo, atmosphere, observer, object, event) {
	if (event !== 1 && event !== 2) return null;
	if (![jd, geo?.[0], geo?.[1], ...(atmosphere ?? [NaN])].every(Number.isFinite) || Math.abs(geo[1]) > 90)
		return null;
	const key = String(object).split('\0')[0].trim();
	const mag = sw.fixstar2_mag(key);
	if (!Number.isFinite(mag) || !sw.fixstar2_ut(key, jd, 2 | 2048)) return null;

	const [lon, lat] = geo;
	const height = Number.isFinite(geo[2]) ? geo[2] : 0;
	const evening = event === 2;
	const acuity = observer?.[1] > 0 ? observer[1] : 1;
	const [pressure, celsius] = atmosphere;
	const bend = ((pressure > 0 ? pressure : 1013.25 * Math.exp(-height / 8200)) / 1010) * (283 / (273 + celsius));
	const firstMidnight = Math.floor(jd + lon / 360 - 0.5) + 0.5 - lon / 360;

	// Margin in magnitudes between the faintest visible star and this one, on one half night.
	function night(index, moonlight) {
		const midnight = firstMidnight + index;
		const low = evening ? midnight - 0.54 : midnight,
			high = evening ? midnight : midnight + 0.54;
		const [ra, dec] = sw.fixstar2_ut(key, midnight, 2 | 2048);
		const a = sw.calc_ut(low, 0, 2 | 2048),
			b = sw.calc_ut(high, 0, 2 | 2048);
		const meridian = sw.sidtime(midnight) * 15 + lon;
		const k = extinction(atmosphere, lat, height, a[0]);
		const hourAngle = (t) => wrap(meridian + SIDEREAL * (t - midnight) - ra);
		const margin = (t) => {
			const local = meridian + SIDEREAL * (t - midnight),
				part = (t - low) / (high - low);
			const sunRa = a[0] + wrap(b[0] - a[0]) * part,
				sunDec = a[1] + (b[1] - a[1]) * part;
			const sun = altitudeOf(local - sunRa, sunDec, lat);
			if (sun > -0.833) return HIDDEN;
			const trueAlt = altitudeOf(local - ra, dec, lat);
			if (trueAlt < -1) return HIDDEN;
			const alt = Math.min(
				90,
				trueAlt + (bend * 1.02) / 60 / Math.tan((trueAlt + 10.3 / (trueAlt + 5.11)) * RAD)
			);
			if (alt <= 0) return HIDDEN;
			const through = fade(k.total * skyMass(alt)),
				veil = 1 - through;
			const apart = Math.max(0.5, separation(ra, dec, sunRa, sunDec));
			const dusk = fade(SUN_MAG - ZERO_MAG + 32.5 - sun - (90 - alt) / (360 * k.total)) * (100 / apart) * veil;
			let sky = 1e-13 * (0.4 + 0.6 / Math.sqrt(1 - 0.96 * cos(alt) ** 2)) * through;
			sky += Math.min(dusk, scattered(SUN_MAG, sun, apart, k.total, veil));
			if (moonlight) {
				const moon = sw.calc_ut(t, 1, 2 | 2048);
				const moonAlt = altitudeOf(local - moon[0], moon[1], lat);
				if (moonAlt > 0) {
					const phase = 180 - separation(moon[0], moon[1], sunRa, sunDec);
					const moonMag = -12.73 + 0.026 * phase + 4e-9 * phase ** 4;
					sky += scattered(moonMag, moonAlt, separation(ra, dec, moon[0], moon[1]), k.total, veil);
				}
			}
			return threshold(sky / 1.11e-15, acuity) - dimming(k, alt) - mag;
		};
		let best = low,
			most = HIDDEN;
		for (let t = low; t <= high; t += STEP) {
			const value = margin(t);
			if (value > most) [best, most] = [t, value];
		}
		if (most === HIDDEN) return null;
		const peak = peakOf(margin, Math.max(low, best - STEP), Math.min(high, best + STEP));
		if (margin(peak) <= 0) return null;
		let before = peak,
			after = peak;
		while (before > low && margin(before) > 0) before = Math.max(low, before - STEP);
		while (after < high && margin(after) > 0) after = Math.min(high, after + STEP);
		const start = margin(before) > 0 ? before : edge(margin, before, peak);
		const end = margin(after) > 0 ? after : edge(margin, after, peak);
		return { window: [start, peak, end], hour: hourAngle(peak) };
	}

	// The season boundary is found without the Moon, so a bright Moon cannot end a season.
	// Moonlight can then delay first dawn, or advance last dusk, by a few nights.
	let previous = night(-9, false);
	for (let i = -8; i <= 377; i++) {
		const current = night(i, false);
		const found = evening ? previous && !current && previous.hour > 0 : current && !previous && current.hour < 0;
		previous = current;
		if (!found) continue;
		for (let shift = 0; shift < 8; shift++) {
			const seen = night(evening ? i - 1 - shift : i + shift, true);
			if (!seen) continue;
			const [start, , end] = seen.window;
			if (start >= jd && end <= jd + 370) return seen.window;
			break;
		}
	}
	return null;
}

// Planet ids: 0 Sun, 1 Moon, 2 Mercury, 3 Venus, 4 Mars, 5 Jupiter, 6 Saturn, 7 Uranus, 8 Neptune, 9 Pluto.
const ORB = 5;
const MAJOR = [0, 60, 90, 120, 180];
const ANGULAR = [1, 4, 7, 10];
/** Traditional ruler of each sign, Aries to Pisces. */
const RULERS = [4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6, 5];

const mod = (x) => ((x % 360) + 360) % 360;
/** Signed difference in [-180, 180). */
const wrap = (x) => mod(x + 180) - 180;
const signOf = (lon) => Math.floor(mod(lon) / 30);

/**
 * Patterns need every constituent aspect within 5°. T-squares inside a grand cross are left out.
 * Dominance: 1 point per major aspect within 5° (to both planets), plus 2 for a planet in house 1, 4, 7 or 10.
 * @param {number[]} lons ten longitudes in planet id order
 * @param {number[] | null} cusps house cusps at indices 1 to 12 (index 0 is ignored), or null
 */
export function analyze7(lons, cusps) {
	if (lons?.length !== 10 || !Array.from(lons).every(Number.isFinite)) {
		throw new TypeError('Expected ten finite longitudes');
	}
	const houses = cusps == null ? [] : Array.from({ length: 12 }, (_, i) => cusps[i + 1]);
	if (!houses.every(Number.isFinite)) throw new TypeError('Expected finite cusps at indices 1 to 12');

	const hits = (a, b, angle) => Math.abs(Math.abs(wrap(lons[a] - lons[b])) - angle) <= ORB;
	const inHouse = (lon, h) => mod(lon - houses[h - 1]) < mod(houses[h % 12] - houses[h - 1]);

	const dominance = lons.map((lon, i) => {
		const aspects = lons.filter((_, j) => j !== i && MAJOR.some((angle) => hits(i, j, angle))).length;
		return aspects + (houses.length && ANGULAR.some((h) => inHouse(lon, h)) ? 2 : 0);
	});

	const trines = [];
	const squares = [];
	const crosses = [];
	const add = (list, name, ...ids) => list.push({ name, indices: ids.sort((a, b) => a - b) });
	for (let i = 0; i < 10; i++) {
		for (let j = i + 1; j < 10; j++) {
			if (hits(i, j, 120)) {
				for (let k = j + 1; k < 10; k++) {
					if (hits(i, k, 120) && hits(j, k, 120)) add(trines, 'Grand trine', i, j, k);
				}
			}
			if (!hits(i, j, 180)) continue;
			const apexes = lons.map((_, k) => k).filter((k) => hits(i, k, 90) && hits(j, k, 90));
			for (const k of apexes) {
				add(squares, 'T-square', i, j, k);
				// i is the lowest id of the cross, so each cross is found once.
				for (const l of apexes) {
					if (i < k && k < l && hits(k, l, 180)) add(crosses, 'Grand cross', i, j, k, l);
				}
			}
		}
	}
	const openSquares = squares.filter((t) => !crosses.some((c) => t.indices.every((i) => c.indices.includes(i))));

	const elements = [0, 0, 0, 0];
	const modalities = [0, 0, 0];
	for (const lon of lons) {
		elements[signOf(lon) % 4]++;
		modalities[signOf(lon) % 3]++;
	}
	return {
		patterns: [...trines, ...openSquares, ...crosses],
		dominance,
		elements,
		modalities,
		rulers: houses.map((lon) => RULERS[signOf(lon)])
	};
}

/** Aspect angles over the full circle, since the Moon can be ahead of or behind the planet. */
const CONTACTS = [0, 60, 90, 120, 180, 240, 270, 300];
const CLASSICAL = [0, 2, 3, 4, 5, 6];
const PRECISION = 1e-7;
/** Smallest step of a modern Julian day stored as a double, about 40 microseconds. */
const TICK = 2 ** -31;
/** Allowance in degrees for floating-point error. The Moon moves further than this in one TICK. */
const ROUNDING = 1e-9;

/** Newton's method. Suits the Moon, whose longitude and elongation from any planet always increase. */
function solve(at, target, jd) {
	for (let i = 0; i < 20; i++) {
		const { lon, speed } = at(jd);
		const off = wrap(lon - target);
		if (Math.abs(off) < PRECISION) return jd;
		jd -= off / speed;
	}
	throw new Error('Moon position did not converge');
}

/**
 * The void period that ends the Moon's current sign. It may start before or after t.
 * @param {number} t UTC Julian day
 * @param {(jd: number, i: number) => { lon: number, speed: number }} position degrees and degrees per day, by planet id
 * @returns {{ start: number, end: number }} last exact aspect (or sign entry if there is none) and next ingress
 */
export function voidMoon7(t, position) {
	const moon = (jd) => position(jd, 1);
	const now = moon(t);
	const sign = signOf(now.lon);
	const entryLon = 30 * sign;
	const exitLon = entryLon + 30;
	let end = solve(moon, exitLon, t + (exitLon - mod(now.lon)) / now.speed);
	let last = moon(end);
	// Return a time already in the next sign, so that a call at `end` moves on.
	while (signOf(last.lon) === sign) {
		end += Math.max(-wrap(last.lon - exitLon) / last.speed, TICK);
		last = moon(end);
	}
	const overshoot = wrap(last.lon - exitLon);
	let start = solve(moon, entryLon, end - 30 / last.speed);

	for (const i of CLASSICAL) {
		const elongation = (jd) => {
			const m = jd === end ? last : moon(jd);
			const p = position(jd, i);
			return { lon: m.lon - p.lon, speed: m.speed - p.speed };
		};
		const { lon: lonAtEnd, speed } = elongation(end);
		// Undo the overshoot to get the elongation at the exact ingress.
		const lon = lonAtEnd - (overshoot * speed) / last.speed;
		// Elongation only grows, so the nearest angle behind it at ingress is the latest contact.
		// A contact exactly at ingress belongs to the next sign.
		const gap = Math.min(...CONTACTS.map((angle) => mod(lon - angle)).filter((x) => x > ROUNDING));
		start = Math.max(start, solve(elongation, lon - gap, end - gap / speed));
	}
	return { start, end };
}

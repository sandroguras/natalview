// distribute83.mjs
const YEAR_DAYS = 365.2422;
const MAX_AGE = 120;
const SIGNS = 12;
const BOUNDS_PER_SIGN = 5;
const EPS = 1e-9;
const RAD = Math.PI / 180;
const KEYS = new Map([
	['ptolemy', 1],
	['naibod', 0.98564736]
]);

const wrap = (degrees) => ((degrees % 360) + 360) % 360;

function requireNumber(value, name) {
	if (typeof value !== 'number' || !Number.isFinite(value)) {
		throw new TypeError(`${name} must be a finite number`);
	}
}

/** Throws unless the table has 12 signs of five [planetId, length] pairs. */
export function validate83(table) {
	if (!Array.isArray(table) || table.length !== SIGNS) {
		throw new TypeError('Bounds table must contain 12 signs');
	}
	for (let sign = 0; sign < SIGNS; sign++) {
		const row = table[sign];
		if (!Array.isArray(row) || row.length !== BOUNDS_PER_SIGN) {
			throw new TypeError(`Sign ${sign} must contain five bounds`);
		}
		const seen = new Set();
		let total = 0;
		for (let index = 0; index < BOUNDS_PER_SIGN; index++) {
			const pair = row[index];
			if (!Array.isArray(pair) || pair.length !== 2) {
				throw new TypeError(`Sign ${sign}, bound ${index} must be a [planetId, length] pair`);
			}
			const [ruler, length] = pair;
			if (!Number.isInteger(ruler) || ruler < 2 || ruler > 6) {
				throw new RangeError(`Sign ${sign}, bound ${index} has an invalid ruler`);
			}
			if (seen.has(ruler)) {
				throw new RangeError(`Sign ${sign} repeats ruler ${ruler}`);
			}
			requireNumber(length, `Sign ${sign}, bound ${index} length`);
			if (length <= 0) {
				throw new RangeError(`Sign ${sign}, bound ${index} length must be positive`);
			}
			seen.add(ruler);
			total += length;
		}
		if (Math.abs(total - 30) > EPS) {
			throw new RangeError(`Sign ${sign} lengths must sum to 30`);
		}
	}
}

function listBounds(table) {
	const bounds = [];
	for (let sign = 0; sign < SIGNS; sign++) {
		let from = 0;
		for (let index = 0; index < BOUNDS_PER_SIGN; index++) {
			const [ruler, length] = table[sign][index];
			const to = index === BOUNDS_PER_SIGN - 1 ? 30 : from + length;
			bounds.push({ sign, ruler, from, to });
			from = to;
		}
	}
	return bounds;
}

/** RAMC at which an ecliptic longitude is on the eastern horizon. */
function risingRamc(lon, lat, obliquity, zodiac) {
	const point = zodiac(lon, obliquity);
	requireNumber(point?.ra, 'zodiac ra');
	requireNumber(point?.dec, 'zodiac dec');
	const cosine = -Math.tan(lat * RAD) * Math.tan(point.dec * RAD);
	if (!(Math.abs(cosine) < 1)) {
		throw new RangeError(`Longitude ${lon} does not rise at this latitude`);
	}
	return wrap(point.ra - Math.acos(cosine) / RAD);
}

/**
 * Distributes the Ascendant through the bounds for ages 0 to 120.
 * from and to are the full bound limits in zodiacal order, in both directions.
 */
export function distribute83({ birth, lat, ramc, obliquity, zodiac, table, key, direction }) {
	requireNumber(birth, 'birth');
	requireNumber(lat, 'lat');
	requireNumber(ramc, 'ramc');
	requireNumber(obliquity, 'obliquity');
	if (Math.abs(lat) > 65) throw new RangeError('lat must be within 65 degrees of the equator');
	if (obliquity < 22 || obliquity > 24) {
		throw new RangeError('obliquity must be from 22 to 24 degrees');
	}
	if (typeof zodiac !== 'function') throw new TypeError('zodiac must be a function');
	if (!KEYS.has(key)) throw new RangeError('key must be ptolemy or naibod');
	if (direction !== 'direct' && direction !== 'converse') {
		throw new RangeError('direction must be direct or converse');
	}
	validate83(table);

	const rate = KEYS.get(key);
	const step = direction === 'direct' ? 1 : -1;
	const limit = MAX_AGE * rate;
	const bounds = listBounds(table);
	const count = bounds.length;
	const natal = wrap(ramc);

	// arcs[i] is the rotation from birth until the start of bounds[i] rises.
	const arcs = bounds.map(({ sign, from }) => {
		const rising = risingRamc(sign * 30 + from, lat, obliquity, zodiac);
		const arc = wrap(step * (rising - natal));
		return arc < EPS || 360 - arc < EPS ? 0 : arc;
	});

	// The full ring must turn exactly once, even if the requested span ends early.
	let turn = 0;
	for (let i = 0; i < count; i++) {
		const delta = wrap(step * (arcs[(i + 1) % count] - arcs[i]));
		if (delta <= EPS) throw new RangeError('Coincident bound cusps');
		turn += delta;
	}
	if (Math.abs(turn - 360) > EPS) throw new RangeError('Bound cusps must rise in zodiacal order');
	let cusp = 0;
	for (let index = 1; index < count; index++) {
		if (arcs[index] < arcs[cusp]) cusp = index;
	}
	const advance = (index) => (index + step + count) % count;
	// Direct motion enters the bound after a cusp, converse the one before it.
	const entered = (index) => (step === 1 ? index : (index - 1 + count) % count);

	let current;
	if (arcs[cusp] === 0) {
		current = entered(cusp);
		cusp = advance(cusp);
	} else {
		current = step === 1 ? (cusp - 1 + count) % count : cusp;
	}

	const periods = [];
	let arcStart = 0;
	let start = birth;
	while (arcStart < limit) {
		const reached = arcs[cusp];
		if (reached <= arcStart) {
			throw new RangeError('Bound cusps must rise in zodiacal order');
		}
		const last = reached >= limit - EPS;
		const arcEnd = last ? limit : reached;
		const end = birth + (last ? MAX_AGE : arcEnd / rate) * YEAR_DAYS;
		periods.push({ start, end, ...bounds[current], arcStart, arcEnd });
		if (last) break;
		current = entered(cusp);
		cusp = advance(cusp);
		arcStart = arcEnd;
		start = end;
	}
	return periods;
}

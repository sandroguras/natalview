// derived21.mjs
// Offline derived chart transforms and comparison data. All angles are degrees.

const HARMONIC_PREFIX = 'Harmonic ';
const MAJOR_ANGLES = [0, 60, 90, 120, 180];
const MAX_ORB = 10;
const PRECISION = 1e9;

export const methods21 = Object.freeze([
	'Draconic',
	'Antiscia',
	'Contra-antiscia',
	...Array.from({ length: 11 }, (_, k) => `${HARMONIC_PREFIX}${k + 2}`)
]);

// Normalize to [0, 360) without ever returning -0 or 360.
function normalize(value) {
	let result = value % 360;
	if (result < 0) result += 360;
	return result === 0 || result >= 360 ? 0 : result;
}

// Round away floating point noise so inclusive limits and ties are stable.
function clean(value) {
	return Math.round(value * PRECISION) / PRECISION + 0;
}

// Signed shortest shift from one longitude to another, in [-180, 180).
function signedShift(from, to) {
	const forward = normalize(to - from);
	const shift = clean(forward >= 180 ? forward - 360 : forward);
	return shift >= 180 ? -180 : shift;
}

function requireFinite(value, label) {
	if (typeof value !== 'number' || !Number.isFinite(value)) {
		throw new TypeError(`${label} must be a finite number`);
	}
}

function transformFor(method, node) {
	if (method === 'Draconic') {
		requireFinite(node, 'node');
		const origin = normalize(node);
		return (lon) => lon - origin;
	}
	if (method === 'Antiscia') return (lon) => 180 - lon;
	if (method === 'Contra-antiscia') return (lon) => -lon;
	const harmonic = Number(method.slice(HARMONIC_PREFIX.length));
	return (lon) => lon * harmonic;
}

export function derive21(method, natal, node) {
	if (!methods21.includes(method)) throw new RangeError('Unknown derived chart method');
	if (!Array.isArray(natal)) throw new TypeError('natal must be an array');
	// An indexed loop also catches holes in sparse arrays.
	for (let i = 0; i < natal.length; i += 1) requireFinite(natal[i], `natal[${i}]`);

	const transform = transformFor(method, node);
	return natal.map((lon) => normalize(transform(normalize(lon))));
}

export function compare21(method, natal, node, orb) {
	requireFinite(orb, 'orb');
	if (orb < 0 || orb > MAX_ORB) throw new RangeError(`orb must be from 0 to ${MAX_ORB}`);

	const derived = derive21(method, natal, node);
	const base = natal.map(normalize);
	const positions = derived.map((lon, i) => ({ lon, offset: signedShift(base[i], lon) }));
	const contacts = [];

	derived.forEach((lon, i) => {
		base.forEach((natalLon, j) => {
			const separation = Math.abs(signedShift(natalLon, lon));
			// Major angles are at least 30 degrees apart, so at most one can match.
			for (const angle of MAJOR_ANGLES) {
				const error = clean(Math.abs(separation - angle));
				if (error <= orb) contacts.push({ i, j, angle, orb: error });
			}
		});
	});

	contacts.sort((a, b) => a.orb - b.orb || a.i - b.i || a.j - b.j);
	return { positions, contacts };
}

// davison29.mjs
const RAD = Math.PI / 180;
const EPS = 1e-9;
const NUMERIC = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

export const REASONS = Object.freeze({
	missing: 'Birth location missing',
	invalid: 'Birth location invalid',
	antipodal: 'Locations are antipodal, midpoint is ambiguous',
	pole: 'Longitude is ambiguous at a pole',
	opposite: 'Longitudes are 180 degrees apart, midpoint is ambiguous'
});

// Normalize degrees to [-180, 180). Values already in range keep full precision.
function wrap(deg) {
	if (deg >= -180 && deg < 180) return deg + 0; // + 0 turns -0 into 0
	return ((((deg + 180) % 360) + 360) % 360) - 180;
}

function isMissing(value) {
	return value == null || (typeof value === 'string' && value.trim() === '');
}

// Returns NaN for anything that is not a plain decimal number within the limit.
function parseCoord(value, limit) {
	let n = NaN;
	if (typeof value === 'number') n = value;
	else if (typeof value === 'string' && NUMERIC.test(value.trim())) n = Number(value);
	return Math.abs(n) <= limit ? n : NaN;
}

function readBirth(person) {
	const birth = person?.birth;
	if (typeof birth !== 'number' || !Number.isFinite(birth)) {
		throw new TypeError('birth must be a finite Julian day number');
	}
	return birth;
}

function greatCircle(p, q) {
	const vector = ({ lat, lng }) => {
		const c = Math.cos(lat * RAD);
		return [c * Math.cos(lng * RAD), c * Math.sin(lng * RAD), Math.sin(lat * RAD)];
	};
	const v = vector(p);
	const w = vector(q);
	const [x, y, z] = v.map((n, i) => n + w[i]);
	const length = Math.hypot(x, y, z);
	if (length < EPS) return { reason: REASONS.antipodal };
	const horizontal = Math.hypot(x, y);
	if (horizontal / length < EPS) return { reason: REASONS.pole };
	const lng = Math.atan2(y, x) / RAD;
	const onDateLine = Math.abs(Math.abs(lng) - 180) < EPS;
	return { lat: Math.atan2(z, horizontal) / RAD + 0, lng: onDateLine ? -180 : wrap(lng) };
}

function meanMidpoint(p, q) {
	// A pole has no meaningful longitude to average.
	if ([p, q].some(({ lat }) => 90 - Math.abs(lat) < EPS)) return { reason: REASONS.pole };
	// Sorting first makes the result identical when the inputs are swapped.
	const west = Math.min(p.lng, q.lng);
	const east = Math.max(p.lng, q.lng);
	const gap = east - west;
	if (Math.abs(gap - 180) < EPS) return { reason: REASONS.opposite };
	const middle = (west + east) / 2;
	return { lat: (p.lat + q.lat) / 2, lng: wrap(gap > 180 ? middle + 180 : middle) };
}

export function davison29(a, b, mode = 'great') {
	if (mode !== 'great' && mode !== 'mean') {
		throw new RangeError('mode must be "great" or "mean"');
	}
	const jd = readBirth(a) / 2 + readBirth(b) / 2;
	const unavailable = (reason) => ({ jd, lat: null, lng: null, reason });

	if ([a.lat, a.lng, b.lat, b.lng].some(isMissing)) return unavailable(REASONS.missing);
	const [p, q] = [a, b].map(({ lat, lng }) => ({
		lat: parseCoord(lat, 90),
		lng: wrap(parseCoord(lng, 180))
	}));
	if ([p.lat, p.lng, q.lat, q.lng].some(Number.isNaN)) return unavailable(REASONS.invalid);

	const result = mode === 'great' ? greatCircle(p, q) : meanMidpoint(p, q);
	if (result.reason) return unavailable(result.reason);
	return { jd, lat: result.lat, lng: result.lng, reason: '' };
}

export function compare29(a, b) {
	for (const list of [a, b]) {
		if (!Array.isArray(list) || list.length !== 10 || !Array.from(list).every(Number.isFinite)) {
			throw new TypeError('compare29 needs two arrays of 10 finite longitudes');
		}
	}
	return a.map((from, i) => wrap((b[i] % 360) - (from % 360)));
}

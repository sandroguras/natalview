// primary82.mjs
const RAD = Math.PI / 180;
const DAYS_PER_YEAR = 365.2422;
const MAX_AGE = 120;
const EPS = 1e-10; // degrees; absorbs floating-point noise only
const RATES = new Map([
	['ptolemy', 1],
	['naibod', 0.98564736]
]);

const norm360 = (x) => ((x % 360) + 360) % 360;

function finite(value, name) {
	if (typeof value !== 'number' || !Number.isFinite(value)) {
		throw new TypeError(`${name} must be a finite number`);
	}
	return value;
}

function within(value, min, max, name) {
	finite(value, name);
	if (value < min || value > max) {
		throw new RangeError(`${name} must be between ${min} and ${max}`);
	}
	return value;
}

function checkBodies(bodies) {
	if (!Array.isArray(bodies)) throw new TypeError('bodies must be an array');
	const seen = new Set();
	return bodies.map((body) => {
		if (body === null || typeof body !== 'object') {
			throw new TypeError('each body must be an object');
		}
		const { id, ra, dec } = body;
		if (!Number.isInteger(id)) throw new TypeError('body id must be an integer');
		within(id, 0, 9, 'body id');
		if (seen.has(id)) throw new RangeError(`duplicate body id ${id}`);
		seen.add(id);
		return { id, ra: norm360(finite(ra, 'ra')), dec: within(dec, -90, 90, 'dec') };
	});
}

/**
 * Mundane primary directions of natal bodies to the angles, using fixed equatorial positions.
 * Increasing RAMC is direct. Ties in jd keep body input order, then MC, IC, AC, DC.
 */
export function primary82(input) {
	if (input === null || typeof input !== 'object') {
		throw new TypeError('input must be an object');
	}
	const { birth, lat, ramc, bodies, key } = input;
	finite(birth, 'birth');
	within(lat, -90, 90, 'lat');
	const start = norm360(finite(ramc, 'ramc'));
	const rate = RATES.get(key);
	if (rate === undefined) throw new RangeError('key must be "ptolemy" or "naibod"');
	const checked = checkBodies(bodies);

	const maxArc = MAX_AGE * rate;
	const events = [];
	const polar = [];

	const add = (id, angle, direction, rawArc) => {
		if (rawArc > maxArc + EPS) return;
		const arc = Math.min(rawArc, maxArc);
		const age = Math.min(arc / rate, MAX_AGE);
		events.push({ id, angle, direction, arc, age, jd: birth + age * DAYS_PER_YEAR });
	};

	for (const { id, ra, dec } of checked) {
		const targets = [
			['MC', ra],
			['IC', ra + 180]
		];

		// Equivalent to |tan(lat) * tan(dec)| >= 1, but stable at the tangent and the poles.
		if (Math.abs(lat) + Math.abs(dec) >= 90 - EPS) {
			polar.push(id);
		} else {
			const cosH = -Math.tan(lat * RAD) * Math.tan(dec * RAD);
			const semiArc = Math.acos(Math.max(-1, Math.min(1, cosH))) / RAD;
			targets.push(['AC', ra - semiArc], ['DC', ra + semiArc]);
		}

		for (const [angle, target] of targets) {
			const forward = norm360(target - start);
			if (forward <= EPS || forward >= 360 - EPS) {
				add(id, angle, 'direct', 0);
			} else {
				add(id, angle, 'direct', forward);
				add(id, angle, 'converse', 360 - forward);
			}
		}
	}

	events.sort((a, b) => a.jd - b.jd);
	return { events, polar };
}

/** Equatorial position in degrees of an ecliptic longitude at zero ecliptic latitude. */
export function zodiac82(lon, obliquity) {
	const l = norm360(finite(lon, 'lon')) * RAD;
	const e = within(obliquity, 0, 90, 'obliquity') * RAD;
	const sinDec = Math.max(-1, Math.min(1, Math.sin(e) * Math.sin(l)));
	return {
		ra: norm360(Math.atan2(Math.sin(l) * Math.cos(e), Math.cos(l)) / RAD),
		dec: Math.asin(sinDec) / RAD
	};
}

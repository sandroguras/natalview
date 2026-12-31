// Swiss sefstars.txt uses zero-based column 13 for visual magnitude.
const NAME = 0;
const DESIGNATION = 1;
const MAGNITUDE = 13;

const MIN_MAG = -2;
const MAX_MAG = 15;
const MAX_ORB = 10;
const DEFAULT_ORB = 1;

const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9*+._-]{0,23}$/;
const DECIMAL = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

const squash = (value) =>
	String(value ?? '')
		.trim()
		.replace(/\s+/g, ' ');
const fold = (value) => squash(value).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const wrap = (degrees) => ((degrees % 360) + 360) % 360;
// Removes floating point noise so inclusive boundaries and ties are reliable.
const tidy = (degrees) => Math.round(degrees * 1e9) / 1e9;

function parseMagnitude(field) {
	const text = squash(field);
	// Number("") is 0, so a missing magnitude must be rejected before conversion.
	if (!DECIMAL.test(text)) return null;
	const mag = Number(text);
	return mag >= MIN_MAG && mag <= MAX_MAG ? mag : null;
}

/** Parses sefstars.txt. The first valid row for a designation sets name and mag. */
export function catalog23(text) {
	const stars = new Map();
	for (const raw of String(text ?? '')
		.replace(/^\uFEFF/, '')
		.split(/\r\n?|\n/)) {
		const line = raw.trim();
		if (!line || line.startsWith('#')) continue;

		const columns = line.split(',');
		const name = squash(columns[NAME]);
		const id = squash(columns[DESIGNATION]);
		const mag = parseMagnitude(columns[MAGNITUDE]);
		if (!name || !SAFE_ID.test(id) || mag === null) continue;

		const star = stars.get(id);
		if (!star) {
			stars.set(id, { id, name, aliases: [], mag });
		} else if (![star.name, ...star.aliases].some((n) => fold(n) === fold(name))) {
			star.aliases.push(name);
		}
	}
	return [...stars.values()];
}

function nearest(lon, points) {
	let index = -1;
	let gap = Infinity;
	points.forEach((point, i) => {
		if (!Number.isFinite(point)) return;
		const arc = wrap(lon - point);
		const distance = tidy(Math.min(arc, 360 - arc));
		// Strict comparison: the earliest point wins a tie.
		if (distance < gap) {
			gap = distance;
			index = i;
		}
	});
	return { index, gap };
}

function boundOrb(orb) {
	const value = Number(orb);
	if (Number.isNaN(value)) return DEFAULT_ORB;
	return tidy(Math.min(MAX_ORB, Math.max(0, value)));
}

const byIdentity = (a, b) => compare(fold(a.name), fold(b.name)) || compare(a.id, b.id);
const SORTS = new Map([
	['closest', (a, b) => compare(a.gap, b.gap) || compare(a.mag, b.mag)],
	['magnitude', (a, b) => compare(a.mag, b.mag) || compare(a.gap, b.gap)],
	['longitude', (a, b) => compare(wrap(a.lon), wrap(b.lon)) || compare(a.mag, b.mag)]
]);

/**
 * Adds { index, gap, hit } to each star. Without a usable point, index is -1 and
 * gap is Infinity. Stars without a finite longitude are omitted.
 */
export function rank23(stars, points, { query = '', orb = DEFAULT_ORB, sort = 'closest', contactsOnly = false } = {}) {
	const limit = boundOrb(orb);
	const needle = fold(query);
	const order = SORTS.get(sort) ?? SORTS.get('closest');

	return stars
		.filter((star) => Number.isFinite(star.lon))
		.filter((star) => [star.name, star.id, ...(star.aliases ?? [])].some((n) => fold(n).includes(needle)))
		.map((star) => {
			const { index, gap } = nearest(star.lon, points);
			return { ...star, aliases: [...(star.aliases ?? [])], index, gap, hit: gap <= limit };
		})
		.filter((star) => !contactsOnly || star.hit)
		.sort((a, b) => order(a, b) || byIdentity(a, b));
}

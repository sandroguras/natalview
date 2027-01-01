// study84.mjs
const ASPECTS = [0, 60, 90, 120, 180];
const RADII = [30, 60, 120];
const FIRST_ID = 4;
const CONTROLS = 99;
const SLICE_MS = 10;
const DAY_MS = 86400000;
const EPOCH_NOON = 2440588; // Julian day of 1970-01-01 12:00 UTC
const MAX_DAY = 1e7; // well inside the range of Date

function requireThat(ok, message) {
	if (!ok) throw new RangeError(`study84: ${message}`);
}

function yearOf(noon) {
	return new Date((noon - EPOCH_NOON) * DAY_MS).getUTCFullYear();
}

function firstNoonOf(year) {
	const date = new Date(0);
	date.setUTCFullYear(year, 0, 1);
	return date.getTime() / DAY_MS + EPOCH_NOON;
}

// mulberry32: a small, reproducible generator returning values in [0, 1)
function generator(seed) {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let value = Math.imul(state ^ (state >>> 15), state | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

// Copies the result, so an adapter may safely reuse its output buffer.
function readDegrees(value, length, name) {
	const degrees = value == null ? [] : Array.from(value);
	requireThat(
		degrees.length === length && degrees.every(Number.isFinite),
		`${name} must return ${length} finite degrees`
	);
	return degrees;
}

// Exact ties keep the lowest planet id, then AC before MC, then the smaller angle.
function closestContact(planets, axes) {
	let orb = Infinity;
	let planet = 0;
	let axis = 0;
	let angle = 0;
	for (let p = 0; p < planets.length; p++) {
		for (let a = 0; a < 2; a++) {
			let separation = Math.abs(planets[p] - axes[a]) % 360;
			if (separation > 180) separation = 360 - separation;
			for (let k = 0; k < ASPECTS.length; k++) {
				const distance = Math.abs(separation - ASPECTS[k]);
				if (distance < orb) {
					orb = distance;
					planet = p;
					axis = a;
					angle = ASPECTS[k];
				}
			}
		}
	}
	return { id: planet + FIRST_ID, axis, angle, orb };
}

function validate({ birth, events, radius, seed, sky, angles, cancelled, progress }) {
	requireThat(Number.isFinite(birth) && Math.abs(birth) <= MAX_DAY, 'birth must be a valid Julian day');
	requireThat(Array.isArray(events) && events.length >= 3 && events.length <= 12, 'events must contain 3 to 12 days');
	const days = [...events];
	requireThat(
		days.every((day) => Number.isInteger(day) && day > birth && day <= MAX_DAY),
		'events must be UTC noon Julian days after birth'
	);
	requireThat(new Set(days).size === days.length, 'events must be distinct');
	requireThat(RADII.includes(radius), 'radius must be 30, 60 or 120');
	requireThat(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'seed must be an unsigned 32-bit integer');
	for (const [name, callback] of Object.entries({ sky, angles, cancelled, progress })) {
		requireThat(typeof callback === 'function', `${name} must be a function`);
	}
	return days.sort((a, b) => a - b);
}

export async function study84({
	birth,
	events,
	radius,
	seed,
	sky,
	angles,
	cancelled = () => false,
	progress = () => {}
}) {
	const days = validate({ birth, events, radius, seed, sky, angles, cancelled, progress });
	const count = radius * 2 + 1;
	const total = 2 * count + (CONTROLS + 1) * days.length;
	let done = 0;
	let percent = 0;
	let sliceStart = performance.now();

	const checkCancelled = () => {
		if (cancelled()) throw new DOMException('The birth time study was cancelled', 'AbortError');
	};
	const step = async () => {
		checkCancelled();
		const next = Math.floor((100 * ++done) / total);
		if (next > percent && next < 100) {
			percent = next;
			progress(percent / 100);
		}
		if (performance.now() - sliceStart >= SLICE_MS) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			sliceStart = performance.now();
			checkCancelled();
		}
	};

	checkCancelled();
	progress(0);

	const axes = [];
	for (let i = 0; i < count; i++) {
		axes.push(readDegrees(angles(birth + (i - radius) / 1440), 2, 'angles'));
		await step();
	}

	// Each day's score at every offset is computed once and shared by all sets.
	const profiles = new Map();
	const profileOf = (day) => {
		let profile = profiles.get(day);
		if (!profile) {
			const planets = readDegrees(sky(day), 6, 'sky');
			const scores = new Float64Array(count);
			for (let i = 0; i < count; i++) {
				scores[i] = Math.max(0, 1 - closestContact(planets, axes[i]).orb / 2);
			}
			profile = { planets, scores };
			profiles.set(day, profile);
		}
		return profile;
	};
	const scoreAt = (set, i) => {
		let sum = 0;
		for (let e = 0; e < set.length; e++) sum += set[e].scores[i];
		return (100 * sum) / set.length;
	};

	const observed = [];
	for (const day of days) {
		observed.push(profileOf(day));
		await step();
	}
	const rows = [];
	for (let i = 0; i < count; i++) {
		const contacts = observed.map(({ planets }) => closestContact(planets, axes[i]));
		rows.push({ offset: i - radius, score: scoreAt(observed, i), contacts });
		await step();
	}
	rows.sort((a, b) => b.score - a.score || Math.abs(a.offset) - Math.abs(b.offset) || a.offset - b.offset);

	const random = generator(seed);
	const ranges = days.map((day) => {
		const year = yearOf(day);
		const first = Math.max(firstNoonOf(year), Math.floor(birth) + 1);
		return { first, size: firstNoonOf(year + 1) - first };
	});
	const baseline = [];
	for (let c = 0; c < CONTROLS; c++) {
		// Chronological summing gives identical sets identical floating-point scores.
		// Match the distinct-day constraint even when multiple events share a year.
		const sample = [];
		for (const { first, size } of ranges) {
			const used = sample.filter((day) => day >= first && day < first + size);
			let day = first + Math.floor(random() * (size - used.length));
			for (const previous of used) if (previous <= day) day++;
			sample.push(day);
			sample.sort((a, b) => a - b);
		}
		const control = [];
		for (const day of sample) {
			control.push(profileOf(day));
			await step();
		}
		let best = 0;
		for (let i = 0; i < count; i++) best = Math.max(best, scoreAt(control, i));
		baseline.push(best);
	}

	const best = rows[0].score;
	const exceed = baseline.filter((score) => score >= best).length;
	const inconclusive = exceed >= 5 || best < 50 || days.length < 5;
	checkCancelled();
	progress(1);
	return { rows, baseline, exceed, inconclusive };
}

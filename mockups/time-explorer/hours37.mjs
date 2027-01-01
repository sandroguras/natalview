// hours37.mjs
// Local wall-clock ticks for the V37 timeline. Times are Julian days (UT).
// A repeated autumn hour gives two ticks with the same HH:mm label but different time and x.
const DAY = 86400000;
const MINUTE = 60000;
const UNIX_EPOCH_JD = 2440587.5;
const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440]; // minutes, all divide a day
const MAJOR_PX = 80;
const LABEL_PX = 44; // closest two labels may get when a clock change squeezes them
const MINOR_PX = 12;
const EPSILON_PX = 1e-6;
const MAX_CACHED_DAYS = 400;
const zones = new Map();

function zoneCache(zone) {
	let cache = zones.get(zone);
	if (!cache) {
		const format = new Intl.DateTimeFormat('en-US', {
			timeZone: zone,
			calendar: 'gregory',
			numberingSystem: 'latn',
			hourCycle: 'h23',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		});
		cache = { format, days: new Map() };
		zones.set(zone, cache);
	}
	return cache;
}

// Local minus UTC in ms. Keeps seconds, which historical local mean times need.
function offsetAt(format, ms) {
	const part = {};
	for (const { type, value } of format.formatToParts(ms)) part[type] = Number(value);
	let days = part.day - new Date(ms).getUTCDate();
	if (Math.abs(days) > 1) days = -Math.sign(days); // month boundary
	const local = (part.hour * 3600 + part.minute * 60 + part.second) * 1000;
	return days * DAY + local - (ms - Math.floor(ms / DAY) * DAY);
}

// One UTC day as [start, end, offset] pieces, split at any clock change.
function dayPieces(cache, day) {
	const cached = cache.days.get(day);
	if (cached) return cached;
	const pieces = [];
	let start = day * DAY;
	let probe = start;
	let offset = offsetAt(cache.format, start);
	for (let quarter = 1; quarter <= 4; quarter++) {
		const next = day * DAY + (quarter * DAY) / 4;
		const nextOffset = offsetAt(cache.format, next);
		if (nextOffset !== offset) {
			let low = probe / 1000;
			let high = next / 1000;
			while (high - low > 1) {
				const middle = Math.floor((low + high) / 2);
				if (offsetAt(cache.format, middle * 1000) === offset) low = middle;
				else high = middle;
			}
			pieces.push([start, high * 1000, offset]);
			start = high * 1000;
			offset = nextOffset;
		}
		probe = next;
	}
	if (start < probe) pieces.push([start, probe, offset]);
	if (cache.days.size >= MAX_CACHED_DAYS) cache.days.clear();
	cache.days.set(day, pieces);
	return pieces;
}

function clockLabel(wall) {
	const minutes = Math.round((wall - Math.floor(wall / DAY) * DAY) / MINUTE);
	return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function hours37(center, span, width, zone) {
	if (![center, span, width].every(Number.isFinite) || span <= 0 || width <= 0) return [];
	const startJd = center - span / 2;
	const endJd = center + span / 2;
	const pxPerMs = width / (span * DAY);
	const fits = (step, px) => step * MINUTE * pxPerMs >= px - EPSILON_PX;
	const majorMinutes = STEPS.find((step) => fits(step, MAJOR_PX)) ?? 1440;
	const minorMinutes = STEPS.find((step) => majorMinutes % step === 0 && fits(step, MINOR_PX)) ?? majorMinutes;
	const major = majorMinutes * MINUTE;
	const minor = minorMinutes * MINUTE;
	// Look past both edges so a tick keeps its label and place while the window pans.
	const from = (startJd - UNIX_EPOCH_JD) * DAY - 2 * major;
	const to = (endJd - UNIX_EPOCH_JD) * DAY + minor;
	const cache = zoneCache(zone);
	const kept = [];
	let lastLabel = -Infinity;
	for (let day = Math.floor(from / DAY); day <= Math.floor(to / DAY); day++) {
		for (const [start, end, offset] of dayPieces(cache, day)) {
			let wall = Math.ceil((Math.max(start, from) + offset) / minor) * minor;
			for (; wall - offset < end && wall - offset <= to; wall += minor) {
				const ms = wall - offset;
				const labelled = wall % major === 0 && (ms - lastLabel) * pxPerMs >= LABEL_PX - EPSILON_PX;
				const previous = kept.at(-1);
				if (previous && (ms - previous.ms) * pxPerMs < MINOR_PX - EPSILON_PX) {
					if (!labelled || previous.label) continue;
					kept.pop(); // a labelled tick wins over a crowded minor one
				}
				if (labelled) lastLabel = ms;
				kept.push({ ms, label: labelled ? clockLabel(wall) : '' });
			}
		}
	}
	const ticks = [];
	for (const { ms, label } of kept) {
		const time = ms / DAY + UNIX_EPOCH_JD;
		if (time < startJd || time > endJd) continue;
		ticks.push({ time, x: Math.min(1, Math.max(0, (time - startJd) / span)), label });
	}
	return ticks;
}

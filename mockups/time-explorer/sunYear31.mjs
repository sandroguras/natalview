// sunYear31.mjs
const DAY = 864e5,
	HOUR = 36e5,
	MINUTE_JD = 1 / 1440,
	EPOCH = 2440587.5;
const HORIZON = -0.833; // solar centre altitude at rise/set: refraction + semidiameter
const toJd = (ms) => ms / DAY + EPOCH;
const toMs = (jd) => (jd - EPOCH) * DAY;

// UTC offset periods [{ from, off }] in ms: sampled daily, each change bisected to the second.
function offsetPeriods(zone, begin, end) {
	const format = new Intl.DateTimeFormat('en-US', {
		timeZone: zone,
		calendar: 'gregory',
		numberingSystem: 'latn',
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric'
	});
	const offset = (ms) => {
		const p = {};
		for (const { type, value } of format.formatToParts(ms)) p[type] = Number(value);
		return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms;
	};
	const periods = [{ from: -Infinity, off: offset(begin) }];
	for (let t = begin + DAY; t <= end; t += DAY) {
		const before = periods.at(-1).off;
		const after = offset(t);
		if (after === before) continue;
		let lo = t - DAY,
			hi = t;
		while (hi - lo > 1000) {
			const mid = Math.floor((lo + hi) / 2000) * 1000;
			if (offset(mid) === before) lo = mid;
			else hi = mid;
		}
		periods.push({ from: hi, off: after });
	}
	return periods;
}

// One call per event. A null only rules out the coming day, because Swiss searches a short window.
function collect(next, flag, begin, end) {
	const events = [];
	let t = begin - MINUTE_JD;
	while (t < end) {
		const jd = next(t, flag);
		if (!Number.isFinite(jd) || jd <= t) {
			t += 1;
			continue;
		}
		if (jd >= begin && jd < end) events.push({ jd, flag, ms: toMs(jd) });
		t = jd + MINUTE_JD;
	}
	return events;
}

/**
 * Sunlight for each local day of a Gregorian year. Returns [] for a missing place or invalid input.
 * If a day has several events, rise is the first rise and set is the last set; bands cover them all.
 * Bands use clock time, so daylight (elapsed hours) can differ from their total on DST days.
 * A date the zone skipped entirely is omitted.
 */
export function sunYear31(year, lat, lng, zone, next, altitude) {
	if (!Number.isInteger(year) || year < 1000 || year > 9999) return [];
	if (!Number.isFinite(lat) || Math.abs(lat) > 90) return [];
	if (!Number.isFinite(lng) || Math.abs(lng) > 180) return [];
	if (typeof zone !== 'string' || !zone) return [];
	if (typeof next !== 'function' || typeof altitude !== 'function') return [];

	const first = Date.UTC(year, 0, 1);
	const last = Date.UTC(year + 1, 0, 1);
	let periods;
	try {
		periods = offsetPeriods(zone, first - 2 * DAY, last + 2 * DAY);
	} catch (error) {
		if (error instanceof RangeError) return []; // unknown time zone
		throw error;
	}

	// First instant at which the local clock reaches a wall time (stored as if it were UTC).
	const instant = (wall) => {
		for (let i = 0; i < periods.length; i++) {
			const t = Math.max(periods[i].from, wall - periods[i].off);
			if (t < (periods[i + 1]?.from ?? Infinity)) return t;
		}
		return wall - periods.at(-1).off;
	};
	// Clock hour of t; `ending` reads the clock just before a change that falls exactly at t.
	const clock = (t, wall, ending = false) => {
		let off = periods[0].off;
		for (const p of periods) if (ending ? p.from < t : p.from <= t) off = p.off;
		return Math.min(24, Math.max(0, (t + off - wall) / HOUR));
	};

	const begin = toJd(instant(first));
	const finish = toJd(instant(last));
	const events = [...collect(next, 1, begin, finish), ...collect(next, 2, begin, finish)].sort((a, b) => a.ms - b.ms);
	const days = [];
	let index = 0;

	for (let wall = first; wall < last; wall += DAY) {
		const start = instant(wall);
		const end = instant(wall + DAY);
		if (end <= start) continue;
		const noon = toJd(instant(wall + DAY / 2));
		const today = [];
		while (index < events.length && events[index].ms < end) today.push(events[index++]);

		// Averaging points 12 hours apart separates polar day from polar night reliably.
		let up = today.length ? today[0].flag === 2 : (altitude(noon) + altitude(noon - 0.5)) / 2 > HORIZON;
		let from = start;
		const spans = [];
		for (const { flag, ms } of today) {
			if (flag === 1 && !up) from = ms;
			if (flag === 2 && up) spans.push([from, ms]);
			up = flag === 1;
		}
		if (up) spans.push([from, end]);

		let daylight = 0;
		const bands = [];
		for (const [a, b] of spans) {
			daylight += (b - a) / HOUR;
			let lo = clock(a, wall);
			let hi = clock(b, wall, true);
			for (const { from: change } of periods) {
				if (change <= a || change >= b) continue;
				lo = Math.min(lo, clock(change, wall));
				hi = Math.max(hi, clock(change, wall, true));
			}
			const previous = bands.at(-1);
			if (previous && lo <= previous[1]) {
				previous[0] = Math.min(previous[0], lo);
				previous[1] = Math.max(previous[1], hi);
			} else if (hi > lo) bands.push([lo, hi]);
		}

		const rise = today.find((e) => e.flag === 1);
		const set = today.findLast((e) => e.flag === 2);
		days.push({
			date: new Date(wall).toISOString().slice(0, 10),
			noon,
			rise: rise?.jd ?? null,
			set: set?.jd ?? null,
			riseHour: rise ? clock(rise.ms, wall) : null,
			setHour: set ? clock(set.ms, wall) : null,
			daylight,
			bands
		});
	}
	return days;
}

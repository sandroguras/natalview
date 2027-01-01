// UTC calendar boundaries, independent of the computer's local time zone.
const epoch = 2440587.5,
	ms = 86400000;
export function month49(jd, offset = 0) {
	const instant = new Date(Math.round((jd - epoch) * ms));
	const y = instant.getUTCFullYear(),
		m = instant.getUTCMonth() + offset;
	const start = Date.UTC(y, m, 1) / ms + epoch;
	const end = Date.UTC(y, m + 1, 1) / ms + epoch;
	const fraction =
		(instant.getTime() - Date.UTC(instant.getUTCFullYear(), instant.getUTCMonth(), instant.getUTCDate())) / ms;
	return { start, end, days: end - start, target: Math.min(start + instant.getUTCDate() - 1, end - 1) + fraction };
}
export function sample49({ start, end, days }, position, phases) {
	const events = phases(start, end, position)
		.filter((e) => e.angle % 180 === 0 && e.jd < end)
		.map((e) => ({ jd: e.jd, body: 1, type: e.angle ? 'Full moon' : 'New moon' }));
	const ingresses = [];
	const rows = Array.from({ length: 10 }, (_, i) => {
		const row = [];
		for (let k = 0; k <= 4 * days; k++) {
			const jd = start + k / 4,
				point = position(jd, i),
				prev = row.at(-1);
			row.push(point);
			if (!prev) continue;
			// All bodies move much less than a sign in a six-hour interval.
			const sign = (p) => Math.floor(p.lon / 30);
			function refine(a, b, after) {
				for (let n = 0; n < 20; n++) {
					const t = (a + b) / 2;
					if (after(position(t, i))) b = t;
					else a = t;
				}
				return b;
			}
			function crossing(a, b, from, to) {
				if (sign(from) === sign(to)) return;
				const time = refine(a, b, (p) => sign(p) === sign(to));
				if (time < end) ingresses.push({ jd: time, body: i, sign: sign(to) });
			}
			const backward = (p) => p.speed < 0;
			if (i >= 2 && backward(prev) !== backward(point)) {
				const retro = backward(point);
				const time = refine(jd - 0.25, jd, (p) => backward(p) === retro);
				if (time < end) events.push({ jd: time, body: i, type: retro ? 'retrograde' : 'direct' });
				// The body may briefly cross a boundary and return between samples.
				const turn = position(time, i);
				crossing(jd - 0.25, time, prev, turn);
				crossing(time, jd, turn, point);
			} else crossing(jd - 0.25, jd, prev, point);
		}
		return row;
	});
	const byTime = (a, b) => a.jd - b.jd;
	return {
		days,
		start,
		end,
		rows,
		tracks: rows.map((r) => r.map((p) => p.lon)),
		events: events.sort(byTime),
		ingresses: ingresses.sort(byTime)
	};
}

// Half-open intervals keep a transit at the anniversary in just one year.
export function pulses59(start, end, lons, position, search, angles, moon) {
	const movers = [0, 2, 3, 4, 5, 6, 7, 8, 9];
	if (moon) movers.push(1);
	return search(start, end, lons, position, movers, angles)
		.filter((q) => q.jd >= start && q.jd < end)
		.map((q) => ({ ...q, day: q.jd - start }));
}
export function rhythm59(events, days, target = -1) {
	const list = events.filter((q) => target < 0 || q.target === target);
	const totals = Array(10).fill(0),
		counts = Array(days).fill(0);
	for (const q of list) {
		totals[q.target]++;
		counts[Math.floor(q.day)]++;
	}
	let peak = 0,
		week = 0,
		rolling = 0,
		run = 0,
		quiet = 0,
		gap = 0;
	for (let i = 0; i < days; i++) {
		rolling += counts[i] - (counts[i - 7] ?? 0);
		if (i >= 6 && rolling > peak) {
			week = i - 6;
			peak = rolling;
		}
		run = counts[i] ? 0 : run + 1;
		if (run > gap) {
			quiet = i - run + 1;
			gap = run;
		}
	}
	return { events: list, counts, totals, week, peak, quiet, gap };
}
// Navigate by row so simultaneous exact hits can be inspected separately.
export function index59(events, day, step = 0, index = -1) {
	const n = events.length;
	if (!n) return -1;
	if (step && index >= 0 && index < n) return (index + step + n) % n;
	if (step < 0) {
		const i = events.findLastIndex((q) => q.day < day);
		return i < 0 ? n - 1 : i;
	}
	const i = events.findIndex((q) => (step ? q.day > day : q.day >= day));
	if (step) return i < 0 ? 0 : i;
	if (i <= 0) return i < 0 ? n - 1 : 0;
	return day - events[i - 1].day <= events[i].day - day ? i - 1 : i;
}

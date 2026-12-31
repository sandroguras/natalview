// Each yield is one global event. The workspace consumes the iterator in short batches.
export function* roads54(sw, start, end, [lng, lat], next, distance) {
	for (const lunar of [false, true]) {
		let local = null;
		for (let t = start - 0.001; t < end;) {
			const event = next(sw, t, lunar);
			if (!event || event.jd <= t || event.jd > end) break;
			t = event.jd + 1;
			if (event.jd < start) continue;
			if (!local || local.tret[0] < event.jd - 0.6) {
				const fn = lunar ? 'lun_eclipse_when_loc' : 'sol_eclipse_when_loc';
				local = sw[fn](event.jd - 1, 2, [lng, lat, 0], false);
			}
			const visible = local && Math.abs(local.tret[0] - event.jd) < 0.6;
			const localPeak = visible ? local.tret[0] : null;
			const coverage = visible && !lunar ? local.attr[2] : null;
			const path = event.central
				? track54(sw, event.central, lng, lat, distance)
				: { track: [], nearest: null, km: null };
			yield { ...event, ...path, localPeak, coverage };
		}
	}
}
export function track54(sw, [start, end], lng, lat, distance) {
	// More samples at sunrise and sunset, where the axis moves fastest.
	const samples = [];
	function sample(t) {
		const q = sw.sol_eclipse_where(t, 2);
		if (!q || !(q.retFlag & 1)) return null;
		const [x, y] = q.geopos;
		return { point: [x, y], km: distance(x, y, lng, lat), t };
	}
	for (let i = 0; i <= 48; i++) {
		const q = sample(start + (end - start) * (0.5 - 0.5 * Math.cos((i * Math.PI) / 48)));
		if (q) samples.push(q);
	}
	const track = samples.map((q) => q.point);
	if (!track.length) return { track, nearest: null, km: null };
	let best = samples.reduce((a, b) => (a.km < b.km ? a : b));
	const i = samples.indexOf(best);
	let a = samples[i - 1]?.t ?? start,
		b = samples[i + 1]?.t ?? end;
	// Refine the closest approach without interpolating across longitude seams.
	for (let j = 0; j < 22; j++) {
		const left = sample(a + (b - a) / 3),
			right = sample(b - (b - a) / 3);
		if (left && left.km < best.km) best = left;
		if (right && right.km < best.km) best = right;
		if (!left || (right && right.km < left.km)) a += (b - a) / 3;
		else b -= (b - a) / 3;
	}
	return { track, nearest: best.point, km: best.km };
}
export function personal54(events, points, orb) {
	return events
		.map((q) => {
			const hits = points
				.map((p) => ({ ...p, orb: Math.abs(((q.lon - p.lon + 540) % 360) - 180) }))
				.filter((p) => p.orb <= orb)
				.sort((a, b) => a.orb - b.orb);
			return { ...q, contact: hits.length > 0, hits };
		})
		.sort((a, b) => a.jd - b.jd);
}
export function filter54(events, kind, visible, contacts) {
	return events.filter(
		(q) =>
			(kind === 'All' || (kind === 'Central' ? q.km !== null : (kind === 'Lunar') === q.lunar)) &&
			(!visible || q.localPeak !== null) &&
			(!contacts || q.contact)
	);
}

export function observer81(lat, lng) {
	if ([lat, lng].some((v) => !['string', 'number'].includes(typeof v) || !String(v).trim() || !Number.isFinite(+v)))
		return null;
	return Math.abs(+lat) <= 90 && Math.abs(+lng) <= 180 ? [+lng, +lat, 0] : null;
}

export function constraint81(conditions, geo) {
	const local = conditions.filter((c) => c.kind === 'horizon' || c.kind === 'house');
	if (local.length && !geo) return 'Add coordinates to the pane chart for local conditions.';
	if (local.some((c) => c.kind === 'house') && Math.abs(geo[1]) > 60)
		return 'Whole-sign searches support latitudes up to 60° north or south. Horizon searches remain available.';
	return '';
}

export function sampler81(sw, geo, conditions) {
	const houses = conditions.some((c) => c.kind === 'house');
	const horizon = conditions.some((c) => c.kind === 'horizon');
	let last, asc;
	return (t, id) => {
		const body = sw.calc_ut(t, id, houses ? 258 : 2);
		const lon = body[0];
		const alt = horizon ? sw.azalt(t, 0, geo, 0, 15, body).trueAltitude : 0;
		if (houses && last !== t) {
			asc = sw.houses_ex(t, 2, geo[1], geo[0], 'E').ascmc[0];
			last = t;
		}
		const house = houses ? 1 + ((Math.floor(lon / 30) - Math.floor(asc / 30) + 12) % 12) : 1;
		return { alt, house, asc: asc ?? 0, lon, speed: body[3] };
	};
}
export async function search81({
	sw,
	geo,
	start,
	end,
	conditions,
	position,
	cancelled,
	progress,
	election,
	localSearch
}) {
	const issue = constraint81(conditions, geo);
	if (issue) throw new RangeError(issue);
	const local = [],
		global = [];
	for (const c of conditions) (c.kind === 'horizon' || c.kind === 'house' ? local : global).push(c);
	const share = local.length ? (global.length ? 0.25 : 0) : 1;
	const windows = global.length
		? await election({ start, end, conditions: global, position, cancelled, progress: (f) => progress(f * share) })
		: [{ start, end }];
	if (!local.length || !windows.length) return windows;
	return localSearch({
		windows,
		conditions: local,
		sample: sampler81(sw, geo, local),
		cancelled,
		progress: (f) => progress(share + (1 - share) * f)
	});
}

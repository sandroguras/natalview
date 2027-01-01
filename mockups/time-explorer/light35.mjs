// Great-circle distance on a spherical Earth to the nearest point on
// the terminator, where the centre of the Sun has zero geometric altitude.
export function light35({ alt, az }) {
	if (!Number.isFinite(alt) || Math.abs(alt) > 90 || !Number.isFinite(az)) return null;
	const rad = Math.PI / 180;
	const bearing = (az + 180) % 360;
	const stage =
		alt >= 0
			? 'Daylight'
			: alt >= -6
				? 'Civil twilight'
				: alt >= -12
					? 'Nautical twilight'
					: alt >= -18
						? 'Astronomical twilight'
						: 'Night';
	return {
		stage,
		km: 6371 * rad * Math.abs(alt),
		shadow: alt > 0 && alt < 90 ? 1 / Math.tan(alt * rad) : null,
		direction: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(bearing / 45) % 8]
	};
}

// Standard apparent upper-limb events from Swiss. Keep these separate
// from the centre-based geometric crossings used for the body count.
export function solarEvents35(t, next) {
	const events = [];
	for (const flag of [1, 2]) {
		let from = t - 1.2;
		for (let i = 0; i < 5 && from < t + 1.2; i++) {
			const at = next(from, flag);
			if (!Number.isFinite(at) || at <= from) {
				from += 1;
				continue;
			}
			if (at > t + 1.2) break;
			events.push({ at, flag });
			from = at + 1 / 1440;
		}
	}
	events.sort((a, b) => a.at - b.at);
	return { previous: events.findLast((e) => e.at <= t), next: events.find((e) => e.at > t) };
}

// Find the next change in geometric visibility. A tangent to the horizon
// does not count as a crossing. Sample over 26 hours for the moving Moon.
export function crossing35(t, altitude) {
	const initial = altitude(t);
	if (!Number.isFinite(initial)) return null;
	const above = initial >= 0;
	const side = above ? 1 : -1;
	let left = t,
		previous = Infinity,
		current = Math.abs(initial);
	for (let i = 1; i <= 156; i++) {
		let right = t + i / 144;
		const value = altitude(right);
		if (!Number.isFinite(value)) return null;
		// A short excursion near culmination can fall between two samples.
		// Minimise the signed height around a local minimum before rejecting it.
		let limit = right;
		if (side * value >= 0 && current < 1 && current <= previous && current < side * value) {
			let a = Math.max(t, left - 1 / 144),
				b = right;
			for (let step = 0; step < 27; step++) {
				const u = a + (b - a) / 3,
					v = b - (b - a) / 3;
				if (side * altitude(u) < side * altitude(v)) b = v;
				else a = u;
			}
			const extreme = (a + b) / 2;
			if (side * altitude(extreme) < -1e-8) {
				left = Math.max(t, left - 1 / 144);
				limit = extreme;
			}
		}
		if (limit !== right || side * value < 0) {
			right = limit;
			for (let step = 0; step < 23; step++) {
				const mid = (left + right) / 2;
				const v = altitude(mid);
				if (!Number.isFinite(v)) return null;
				if (v >= 0 === above) left = mid;
				else right = mid;
			}
			return { at: right, rise: !above };
		}
		previous = current;
		current = value * side;
		left = right;
	}
	return null;
}

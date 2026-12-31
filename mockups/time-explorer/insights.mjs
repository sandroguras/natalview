// A pass can contain more than one exact hit during a reversal.
export function pass12(exact, deviation, limit, step = 1) {
	function edge(dir) {
		let inside = exact;
		for (let k = 1; k <= 800; k++) {
			let outside = exact + dir * k * step;
			if (deviation(outside) > limit) {
				for (let n = 0; n < 22; n++) {
					const mid = (inside + outside) / 2;
					if (deviation(mid) <= limit) inside = mid;
					else outside = mid;
				}
				return inside;
			}
			inside = outside;
		}
		return null;
	}
	return [edge(-1), edge(1)];
}

export function rank12(rows, limits) {
	return rows
		.filter((e) => !(e.natal && e.planet === 12 && e.target === 11))
		.map((e) => {
			const reasons = [];
			const tight = 1 - e.orb / Math.max(0.001, limits[e.angle] ?? 3);
			if (e.orb < 1) reasons.push('within one degree');
			const angles = e.extended || e.natal ? [14, 15] : [7, 8];
			if ([0, 1, ...angles].includes(e.target) || (e.natal && [0, 1, 14, 15].includes(e.planet)))
				reasons.push('involves a luminary or chart angle');
			if (!e.natal && e.planet >= 5 && e.planet <= 9) reasons.push('slow-moving transit');
			if (!e.natal && e.status === 'Applying') reasons.push('approaching exact');
			return { ...e, reasons, score: tight + 0.18 * reasons.length };
		})
		.sort((a, b) => b.score - a.score || a.orb - b.orb);
}

export function local12(engine, peak, lon, lat) {
	if (lon === '' || lat === '' || !Number.isFinite(+lon) || !Number.isFinite(+lat)) return null;
	const e = engine.sol_eclipse_when_loc(peak - 1, 2, [+lon, +lat, 0], false);
	if (!e) return null;
	if (Math.abs(e.tret[0] - peak) > 0.6) return { visible: false };
	return {
		visible: true,
		peak: e.tret[0],
		coverage: e.attr[2],
		type: e.retFlag & 4 ? 'Total' : e.retFlag & 8 ? 'Annular' : 'Partial'
	};
}

// Sample the visible penumbra along great circles from a known central point.
// Longitude is east-positive. The boundary is illustrative at this resolution.
export function footprint12(engine, [t, lon, lat]) {
	const rad = Math.PI / 180,
		phi = lat * rad;
	return Array.from({ length: 49 }, (_, j) => {
		const bearing = (j * Math.PI) / 24;
		function point(d) {
			const y = Math.asin(Math.sin(phi) * Math.cos(d) + Math.cos(phi) * Math.sin(d) * Math.cos(bearing));
			const dx = Math.atan2(
				Math.sin(bearing) * Math.sin(d) * Math.cos(phi),
				Math.cos(d) - Math.sin(phi) * Math.sin(y)
			);
			return [((lon + dx / rad + 540) % 360) - 180, y / rad];
		}
		let low = 0,
			high = Math.PI / 2;
		for (let k = 0; k < 9; k++) {
			const mid = (low + high) / 2;
			const v = engine.sol_eclipse_how(t, 2, [...point(mid), 0]);
			if (v?.retFlag > 0 && v.attr[6] >= 0) low = mid;
			else high = mid;
		}
		return point(low);
	});
}

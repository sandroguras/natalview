// Swiss returns a continuous sector number from 1 to 37. The dial groups
// three adjacent Swiss sectors into one twelfth of a body's daily motion.
export function phase34(sw, t, body, geo) {
	if (
		!Number.isFinite(t) ||
		!Number.isInteger(body) ||
		body < 0 ||
		body > 9 ||
		!Array.isArray(geo) ||
		geo.length !== 3 ||
		!geo.every(Number.isFinite) ||
		Math.abs(geo[1]) >= 90 ||
		Math.abs(geo[0]) > 180
	)
		return null;
	// Geometric sectors require both a rising and a setting point. At polar
	// latitudes Swiss can return a substitute sector for a circumpolar body.
	if (Math.abs(geo[1]) > 50) {
		const dec = sw.calc_ut(t, body, 2 | 2048)[1];
		if (!Number.isFinite(dec) || Math.abs(geo[1]) + Math.abs(dec) >= 90) return null;
	}
	const raw = sw.gauquelin_sector(t, body, '', 2, 0, geo, 0, 15);
	return raw >= 1 && raw <= 37 ? ((raw - 1) / 3) % 12 : null;
}

// Return the enclosing half-open interval. Search outward from the actual
// instant so the two arcs may be unequal and the Moon can change declination.
export function interval34(t, phase) {
	const value = phase(t);
	if (!Number.isFinite(value)) return null;
	const index = Math.floor(value);
	function edge(direction) {
		let inside = t;
		for (let step = 1; step <= 72; step++) {
			let outside = t + (direction * step) / 144;
			const v = phase(outside);
			if (!Number.isFinite(v)) return null;
			if (Math.floor(v) === index) {
				inside = outside;
				continue;
			}

			for (let n = 0; n < 24; n++) {
				const m = (inside + outside) / 2;
				const mid = phase(m);
				if (!Number.isFinite(mid)) return null;
				if (Math.floor(mid) === index) inside = m;
				else outside = m;
			}
			// Short arcs near the polar circle can cross multiple sectors within
			// one sample. Check the neighbour only after isolating the first edge.
			if (Math.floor(phase(outside) ?? NaN) !== (index + direction + 12) % 12) return null;
			return direction < 0 ? inside : outside;
		}
		return null;
	}
	return { index, start: edge(-1), end: edge(1) };
}

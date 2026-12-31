// One complete Aries-to-Aries rotation containing the requested instant.
// Only use below the polar circles where the Ascendant advances continuously.
export function rising32(t, latitude, ascendant) {
	if (!Number.isFinite(t) || !Number.isFinite(latitude) || Math.abs(latitude) >= 66.5) return null;
	const cuts = [];
	// Near the polar circle several signs can rise in a single hour.
	const rate = Math.abs(latitude) > 65 ? 288 : 24;
	const start = t - 1 - 1 / rate;
	let previous = ascendant(start);
	if (!Number.isFinite(previous)) return null;
	for (let step = 1; step <= 2 * rate + 2; step++) {
		const end = t + (step - rate - 1) / rate;
		const next = ascendant(end);
		const distance = (next - previous + 360) % 360;
		if (!Number.isFinite(distance) || distance >= 180) return null;
		for (let n = Math.floor(previous / 30) + 1; n * 30 <= next + (next < previous ? 360 : 0); n++) {
			const index = n % 12;
			if (index && !cuts.length) continue;
			let l = t + (step - rate - 2) / rate,
				r = end;
			for (let k = 0; k < 26; k++) {
				const mid = (r + l) / 2;
				const angle = ascendant(mid);
				if (!Number.isFinite(angle)) return null;
				if ((angle - index * 30 + 540) % 360 < 180) l = mid;
				else r = mid;
			}
			if (!index && r <= t) cuts.length = 0;
			if (cuts.length % 12 !== index) return null;
			cuts.push({ index, at: r });
			if (cuts.length === 13) {
				if (!(cuts[0].at <= t && t < r)) return null;
				return cuts.slice(0, 12).map(({ index, at }) => ({
					index,
					at,
					end: cuts[index + 1].at,
					minutes: (cuts[index + 1].at - at) * 1440
				}));
			}
		}
		previous = next;
	}
	return null;
}

export function timeLabel32(minutes) {
	const total = Math.round(minutes);
	return Math.floor(total / 60) + 'h ' + String(total % 60).padStart(2, '0') + 'm';
}

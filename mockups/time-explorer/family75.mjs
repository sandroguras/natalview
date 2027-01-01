const roles75 = ['You', 'Parent', 'Partner', 'Child'];
const gap75 = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

// Keep chart references local to the workspace. An unavailable or repeated
// chart must never produce a spurious match with itself.
export function family75(sw, charts, base, slots = []) {
	const used = new Set();
	return roles75.map((role, i) => {
		const slot = i ? slots[i - 1] : base;
		const chart = Number.isInteger(slot) ? charts[slot] : null;
		if (!chart || !Number.isFinite(chart.birth) || used.has(slot))
			return { role, letter: '', year: null, lons: null };
		used.add(slot);
		return {
			role,
			slot,
			letter: chart.letter,
			year: new Date((chart.birth - 2440587.5) * 86400000).getUTCFullYear(),
			lons: Array.from({ length: 10 }, (_, j) => sw.calc_ut(chart.birth, j, 2)[0])
		};
	});
}

export function patterns75(people, orb, mode, focus, colors) {
	const links = [];
	const present = people.map((p, i) => (p.lons ? i : -1)).filter((i) => i >= 0);
	const aspects = [0, 60, 90, 120, 180];
	const repeats = [];
	const sign = (x) => Math.floor(x / 30);
	for (let i = 0; i < 10; i++) {
		if (focus >= 0 && focus !== i) continue;
		for (let s = 0; s < 12; s++) {
			const members = present.filter((a) => sign(people[a].lons[i]) === s);
			if (members.length >= 2) repeats.push({ i, sign: s, members });
		}
	}
	repeats.sort((a, b) => b.members.length - a.members.length || a.i - b.i);
	for (const a of present)
		for (const b of present) {
			if (b <= a) continue;
			for (let i = 0; i < 10; i++)
				for (let j = 0; j < 10; j++) {
					if (focus >= 0 && i !== focus && j !== focus) continue;
					if (mode === 'same' && i !== j) continue;
					const x = people[a].lons[i],
						y = people[b].lons[j],
						d = gap75(x, y);
					if (mode === 'same') {
						if (sign(x) === sign(y)) links.push({ a, b, i, j, angle: null, delta: d, color: colors[i] });
						continue;
					}
					for (const angle of aspects) {
						const delta = Math.abs(d - angle);
						if (delta > orb) continue;
						links.push({
							a,
							b,
							i,
							j,
							angle,
							delta,
							color: colors[angle === 0 ? 0 : angle === 60 || angle === 120 ? 8 : 4]
						});
					}
				}
		}
	links.sort((a, b) => a.delta - b.delta || a.i - b.i || a.j - b.j);
	return { links, repeats };
}

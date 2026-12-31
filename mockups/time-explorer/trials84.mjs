export function inputs84(values, birth, hi) {
	if (values.length < 3 || values.length > 12) throw new RangeError('Choose 3 to 12 event dates.');
	const events = values.map((day) => {
		const ms = Date.parse(day + 'T12:00:00Z');
		if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== day)
			throw new RangeError('Enter a valid date for each event.');
		const t = 2440587.5 + ms / 86400000;
		if (t <= birth || t > hi) throw new RangeError('Choose event dates after birth and within the timeline.');
		return t;
	});
	if (new Set(events).size !== events.length) throw new RangeError('Use a different date for each event.');
	return events.sort((a, b) => a - b);
}
export function adapters84(sw, lat, lng) {
	return {
		sky(t) {
			return Array.from({ length: 6 }, (_, i) => sw.calc_ut(t, i + 4, 2)[0]);
		},
		angles(t) {
			return Array.from(sw.houses_ex(t, 2, lat, lng, 'E').ascmc.slice(0, 2));
		}
	};
}
export function summary84(result, radius, seed) {
	const { rows, baseline, exceed, inconclusive } = result;
	const median = [...baseline].sort((a, b) => a - b)[Math.floor(baseline.length / 2)];
	return [
		['Exploratory comparison', inconclusive ? 'Inconclusive' : 'Above comparison threshold'],
		['Search radius (min)', radius],
		['Seed', seed],
		['Random sets matching or exceeding best', exceed],
		['Control sets', baseline.length],
		['Median control score', median.toFixed(2)],
		['Offset (min)', 'Score / 100'],
		...rows.map((r) => [r.offset, r.score.toFixed(2)])
	];
}
export function curve84(rows) {
	const ordered = rows.slice().sort((a, b) => a.offset - b.offset);
	const path = ordered
		.map(
			({ score }, i) =>
				(i ? 'L' : 'M') + ((400 * i) / (ordered.length - 1)).toFixed(2) + ' ' + (100 - score).toFixed(2)
		)
		.join(' ');
	return (
		'<svg aria-hidden="true" viewBox="0 0 400 100" preserveAspectRatio="none"><path d="M0 25H400 M0 50H400 M0 75H400 M200 0V100" stroke="var(--line)"/><path d="' +
		path +
		' L400 100H0Z" fill="currentColor" opacity=".12"/><path d="' +
		path +
		'" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>'
	);
}

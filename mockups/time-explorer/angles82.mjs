export function frame82(sw, birth, lat, lng, zodiac) {
	if (
		[lat, lng].some((v) => !['number', 'string'].includes(typeof v) || !String(v).trim() || !Number.isFinite(+v)) ||
		Math.abs(+lat) > 90 ||
		Math.abs(+lng) > 180
	)
		return null;
	const ramc = (((sw.sidtime(birth) * 15 + Number(lng)) % 360) + 360) % 360;
	const obliquity = sw.calc_ut(birth, -1, 2)[0];
	const bodies = Array.from({ length: 10 }, (_, id) => {
		if (zodiac) return { id, ...zodiac(sw.calc_ut(birth, id, 2)[0], obliquity) };
		const [ra, dec] = sw.calc_ut(birth, id, 2050);
		return { id, ra, dec };
	});
	return { birth, lat: +lat, ramc, bodies };
}

export function arc82(value) {
	const m = Math.round(value * 60);
	return Math.floor(m / 60) + '°' + String(m % 60).padStart(2, '0') + '′';
}

export function dial82(e) {
	const dir = e.direction === 'direct' ? 1 : -1;
	const point = (angle, r) => {
		const t = (angle * Math.PI) / 180;
		return [80 + r * Math.sin(t), 80 - r * Math.cos(t)].map((x) => x.toFixed(3)).join(' ');
	};
	const ticks = Array.from(
		{ length: 36 },
		(_, i) => 'M' + point(10 * i, i % 3 ? 61 : 56) + 'L' + point(10 * i, 65)
	).join('');
	return (
		'<svg viewBox="0 0 160 160" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="80" cy="80" r="69" opacity=".32"/><path d="' +
		ticks +
		'" opacity=".6"/><path d="M80 11V80L' +
		point(dir * e.arc, 69) +
		'" opacity=".36"/><path d="M80 26 A54 54 0 0 ' +
		(dir > 0 ? 1 : 0) +
		' ' +
		point(dir * e.arc, 54) +
		'" stroke-width="5" stroke-linecap="round"/></g><circle cx="80" cy="26" r="3" fill="currentColor"/><g transform="rotate(' +
		dir * e.arc +
		' 80 80)"><circle cx="80" cy="26" r="5" fill="currentColor"/></g><circle cx="80" cy="80" r="34" fill="var(--bg2)"/><text x="80" y="85" text-anchor="middle" fill="currentColor">' +
		arc82(e.arc) +
		'</text></svg>'
	);
}

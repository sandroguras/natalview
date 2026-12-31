export function tropical80(sw, t, id) {
	const v = sw.calc_ut(t, id, 258);
	return { lon: v[0], speed: v[3] };
}
export function describe80(c, names, signs) {
	if (c.kind === 'phase') return c.waxing ? 'Waxing Moon' : 'Waning Moon';
	const body = names[c.body];
	if (c.kind === 'horizon') return body + (c.above ? ' above horizon' : ' below horizon');
	if (c.kind === 'house') return body + ' in whole-sign house ' + c.house;
	if (c.kind === 'motion') return body + (c.retro ? ' retrograde' : ' direct');
	if (c.kind === 'aspect') return body + ' ' + c.angle + '° ' + names[c.other] + ' ±' + c.orb + '°';
	return body + ' in ' + signs[c.sign];
}
export function interval80({ start, end }) {
	const stamp = (t) =>
		new Date(Math.round((t - 2440587.5) * 86400) * 1000).toISOString().slice(0, 19).replace('T', ' ');
	const seconds = Math.round((end - start) * 86400);
	const duration =
		seconds < 60
			? seconds + 's'
			: seconds < 3600
				? Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's'
				: Math.floor(seconds / 3600) + 'h ' + Math.floor((seconds % 3600) / 60) + 'm';
	return [stamp(start), stamp(end), duration];
}

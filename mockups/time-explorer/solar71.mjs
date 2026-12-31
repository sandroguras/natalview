const day71 = 86400000;
export const first71 = Date.UTC(1874, 4, 1) / day71;
export const last71 = Date.UTC(2026, 9, 31) / day71;
export const midnight71 = Date.UTC(1982, 0, 1) / day71;
export const iso71 = (d) => new Date(d * day71).toISOString().slice(0, 10);
export function reportDay71(day, opening) {
	return day >= midnight71 && !opening ? day + 1 : day;
}

export function archive71(bytes) {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const offsets = new Uint32Array(last71 - first71 + 1);
	let pos = 0;
	for (let i = 0; i < offsets.length; i++) {
		offsets[i] = pos;
		const count = view.getUint8(pos);
		pos += 1 + (count === 255 ? 0 : 13 * count);
	}
	if (pos !== bytes.length) throw new Error('Incorrect solar record length');
	function scan(day, visit) {
		if (!Number.isInteger(day) || day < first71 || day > last71) return 'Outside archive';
		const start = offsets[day - first71],
			n = view.getUint8(start);
		if (n === 255) return 'Missing report';
		for (let i = 0; i < n; i++) visit(start + 1 + i * 13);
		return n ? 'Reported' : 'No groups recorded';
	}
	function read(day) {
		const groups = [];
		const state = scan(day, (i) => {
			const code = view.getUint32(i, true);
			const id = String(code & 0xffffff) + (code >>> 24 ? String.fromCharCode(code >>> 24) : '');
			const area = view.getUint16(i + 4, true),
				r = view.getUint16(i + 6, true) / 1000;
			const angle = (view.getUint16(i + 8, true) * Math.PI) / 1800;
			const count = view.getUint8(i + 12);
			groups.push({
				id,
				area,
				x: -r * Math.sin(angle),
				y: -r * Math.cos(angle),
				lat: view.getInt16(i + 10, true) / 10,
				count: count === 255 ? null : count
			});
		});
		groups.sort((a, b) => b.area - a.area);
		const total = groups.reduce((s, g) => s + (g.count ?? 0), 0);
		const title = groups.length
			? (day >= midnight71 ? total + ' spot' + (total === 1 ? '' : 's') + ' in ' : '') +
				groups.length +
				' group' +
				(groups.length === 1 ? '' : 's')
			: state;
		const cells = [
			['UTC report', 'Group', 'Spots', 'Area (millionths)', 'Latitude °', 'East-west x', 'North-south y']
		];
		for (const g of groups)
			cells.push([
				iso71(day),
				g.id,
				String(g.count ?? ''),
				String(g.area),
				g.lat.toFixed(1),
				g.x.toFixed(4),
				g.y.toFixed(4)
			]);
		if (!groups.length) cells.push([iso71(day), state, '', '', '', '', '']);
		return { state, groups, title, cells };
	}
	function wings(day) {
		const history = [];
		const span = Math.floor(11 * 365.2425);
		for (let d = Math.max(first71, day - span); d <= Math.min(last71, day + span); d++) {
			if (d === day) continue;
			scan(d, (i) =>
				history.push({
					dt: (d - day) / 365.2425,
					day: d,
					lat: view.getInt16(i + 10, true) / 10,
					area: view.getUint16(i + 4, true)
				})
			);
		}
		return history;
	}
	return { read, wings };
}

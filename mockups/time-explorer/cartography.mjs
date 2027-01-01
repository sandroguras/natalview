export function map16(p, c, w, h, colors, { core, land, sw, moment, selected, hover7, glyph, names, chartData, dark }) {
	const ink = dark ? '#f6f0e6' : '#242335',
		gold = dark ? '#edc487' : '#8a551d',
		blue = dark ? '#8fd7f1' : '#26638a',
		chip = dark ? '#101527' : '#fffaf0';
	const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
	const wrap = (v) => ((((v + 180) % 360) + 360) % 360) - 180;
	const focus = hover7 >= 0 ? hover7 : selected,
		active = focus >= 0 && focus < names.length ? focus : -1;

	// Core adapter: the only place that depends on lines.ts.
	const gst = sw.sidtime(moment) * 15;
	const bodies = core.MAP_PLANETS.map((planet, i) => {
		const [ra, dec] = sw.calc_ut(moment, i, 2050);
		return { planet, ra, dec };
	});
	const home =
		(chartData?.lat ?? '') !== '' &&
		(chartData?.lng ?? '') !== '' &&
		Number.isFinite(+chartData.lat) &&
		Number.isFinite(+chartData.lng);
	const built = core.buildLines({ planets: bodies, gst }, { latMin: -89.99, latMax: 89.99, step: 1 });
	if (!Array.isArray(built)) throw new TypeError('map16: buildLines did not return an array, check lines.ts');
	const lines = built.map((line) => {
		const i = core.MAP_PLANETS.indexOf(line.planet);
		if (i < 0 || !line.kind || !Array.isArray(line.runs))
			throw new TypeError('map16: unexpected line structure, check lines.ts');
		const km = home ? core.lineDistance({ lat: +chartData.lat, lon: +chartData.lng }, line).km : null;
		if (home && !Number.isFinite(km)) throw new TypeError('map16: lineDistance is not a number, check lines.ts');
		return {
			i,
			angle: line.kind.toUpperCase(),
			points: line.runs.flatMap((run) => [null, ...run.map(({ lon, lat }) => [lon, lat])]),
			km
		};
	});
	const distance = (km) => Math.round(km).toLocaleString('en') + ' km';
	const label = (l) => names[l.i] + ' ' + l.angle + (home ? ' · ' + distance(l.km) + ' from chart' : '');

	// View. As on the eclipse globe, a yaw of 32 is level, so both hemispheres are within reach of the 0–85 range.
	const pad = 12,
		top = 34,
		foot = 50,
		mw = Math.max(1, w - pad * 2),
		mh = Math.max(1, h - top - foot),
		s = Math.min(mw / 360, mh / 180) * Math.max(0.25, p.zoom ?? 1),
		fw = Math.min(mw, 360 * s),
		fh = Math.min(mh, 180 * s),
		x0 = w / 2 - fw / 2,
		y0 = top + (mh - fh) / 2,
		cx = w / 2,
		cy = y0 + fh / 2;
	const center = wrap(-(p.roll ?? 0)),
		limit = Math.max(0, 90 - fh / s / 2),
		level = clamp(((p.yaw ?? 32) - 32) * 2, -limit, limit);
	const place = (offset, lat) => [cx + offset * s, cy - (lat - level) * s];
	const inside = ([a, b], mx = 0, my = mx) => a >= x0 + mx && a <= x0 + fw - mx && b >= y0 + my && b <= y0 + fh - my;

	/** Copies of a pixel path shifted by whole worlds, keeping those that reach the frame. */
	function copies(path) {
		const xs = path.map((q) => q[0]),
			lo = Math.min(...xs),
			hi = Math.max(...xs);
		return [-2, -1, 0, 1, 2]
			.map((k) => k * 360 * s)
			.filter((d) => hi + d >= x0 && lo + d <= x0 + fw)
			.map((d) => path.map(([a, b]) => [a + d, b]));
	}
	/** Follows a line across the date line without a jump, and splits it at missing points. */
	function trace(points) {
		const runs = [[]];
		let last = null;
		for (const point of points) {
			const [lon, lat] = point ?? [];
			if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
				runs.push([]);
				last = null;
				continue;
			}
			last = last === null ? wrap(lon - center) : last + wrap(lon - center - last);
			runs.at(-1).push(place(last, lat));
		}
		return runs.filter((run) => run.length > 1).flatMap(copies);
	}
	/** Evenly spaced points on the visible part of the paths. */
	const sample = (paths) =>
		paths.flatMap((path) =>
			path.slice(1).flatMap((b, j) => {
				const a = path[j],
					n = clamp(Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10), 1, 240);
				return Array.from({ length: n }, (_, k) => [
					a[0] + ((b[0] - a[0]) * k) / n,
					a[1] + ((b[1] - a[1]) * k) / n
				]).filter((q) => inside(q));
			})
		);
	function stroke(path, color, width, alpha = 1, dash = []) {
		c.beginPath();
		path.forEach(([a, b], j) => (j ? c.lineTo(a, b) : c.moveTo(a, b)));
		c.globalAlpha = alpha;
		c.strokeStyle = color;
		c.lineWidth = width;
		c.setLineDash(dash);
		c.stroke();
		c.setLineDash([]);
		c.globalAlpha = 1;
	}
	function text(value, a, b, color, size, align = 'center', font = 'Instrument, Arial') {
		c.fillStyle = color;
		c.font = size + 'px ' + font;
		c.textAlign = align;
		c.textBaseline = 'middle';
		c.fillText(value, a, b);
	}
	function pill(a, b, width, height, color, on) {
		c.beginPath();
		c.roundRect(a - width / 2, b - height / 2, width, height, height / 2);
		c.fillStyle = chip;
		c.fill();
		c.strokeStyle = color;
		c.lineWidth = on ? 1.8 : 0.8;
		c.stroke();
	}

	c.save();
	// Ocean, graticule and land.
	c.save();
	c.beginPath();
	c.rect(x0, y0, fw, fh);
	c.clip();
	const ocean = c.createLinearGradient(0, y0, 0, y0 + fh);
	ocean.addColorStop(0, dark ? '#18223d' : '#f7f1e5');
	ocean.addColorStop(1, dark ? '#0d1328' : '#ebe3d3');
	c.fillStyle = ocean;
	c.fillRect(x0, y0, fw, fh);
	for (const polygon of land) {
		if (polygon.length < 3) continue;
		for (const path of copies(polygon.map(([lon, lat]) => place(lon - center, lat)))) {
			c.beginPath();
			path.forEach(([a, b], j) => (j ? c.lineTo(a, b) : c.moveTo(a, b)));
			c.closePath();
			c.globalAlpha = dark ? 0.2 : 0.24;
			c.fillStyle = blue;
			c.fill();
			c.globalAlpha = 0.5;
			c.strokeStyle = blue;
			c.lineWidth = 0.6;
			c.stroke();
			c.globalAlpha = 1;
		}
	}
	for (let lon = -180; lon < 180; lon += 30)
		for (const path of copies([place(lon - center, -90), place(lon - center, 90)])) stroke(path, ink, 0.5, 0.14);
	for (let lat = -60; lat <= 60; lat += 30) {
		const y = place(0, lat)[1];
		stroke(
			[
				[x0, y],
				[x0 + fw, y]
			],
			lat ? ink : gold,
			lat ? 0.5 : 0.9,
			lat ? 0.14 : 0.4
		);
	}

	// Planetary lines, with the highlighted planet on top. Width marks lines within 500 km of the chart.
	for (const l of lines) {
		l.paths = trace(l.points);
		l.dots = sample(l.paths);
	}
	const ordered = [...lines].sort((a, b) => (b.i === active) - (a.i === active));
	for (const l of [...ordered].reverse()) {
		const on = l.i === active,
			dash = l.angle === 'IC' || l.angle === 'DSC' ? [6, 4] : [];
		for (const path of l.paths) {
			if (on) stroke(path, colors[l.i], 8, 0.2);
			stroke(path, colors[l.i], on ? 2.6 : home && l.km <= 500 ? 2 : 1.2, on ? 1 : active < 0 ? 0.8 : 0.28, dash);
		}
	}
	c.restore();
	stroke(
		[
			[x0, y0],
			[x0 + fw, y0],
			[x0 + fw, y0 + fh],
			[x0, y0 + fh],
			[x0, y0]
		],
		gold,
		1,
		0.55
	);

	// Glyph labels on the lines. Selected labels are placed first and always kept.
	const wide = w >= 640,
		used = [],
		labelHits = [],
		lineHits = [];
	for (const l of ordered) {
		const on = l.i === active,
			full = wide || on,
			width = full ? 48 : 22,
			goal = y0 + fh * ({ MC: 0.08, IC: 0.92, ASC: 0.34 }[l.angle] ?? 0.66);
		const spots = l.dots
			.filter((q) => inside(q, width / 2 + 2, 12))
			.sort((a, b) => Math.abs(a[1] - goal) - Math.abs(b[1] - goal));
		const free = ([a, b]) =>
			used.every((u) => Math.abs(u[0] - a) > (u[2] + width) / 2 + 2 || Math.abs(u[1] - b) > 22);
		const spot = spots.find(free) ?? (on ? spots[0] : null);
		if (spot) {
			const [a, b] = spot;
			used.push([a, b, width]);
			c.globalAlpha = on || active < 0 ? 1 : 0.6;
			pill(a, b, width, 20, colors[l.i], on);
			text(glyph[l.i], full ? a - 12 : a, b, colors[l.i], 15);
			if (full) text(l.angle, a + 9, b, ink, 10);
			c.globalAlpha = 1;
			labelHits.push({ x: a, y: b, r: full ? 20 : 13, i: l.i, text: label(l) });
		}
		let last = null;
		for (const q of l.dots) {
			if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 16) continue;
			last = q;
			lineHits.push({ x: q[0], y: q[1], r: 9, i: l.i, text: label(l) });
		}
	}

	// Chart location.
	if (home) {
		const [a, b] = place(wrap(+chartData.lng - center), +chartData.lat);
		if (inside([a, b])) {
			for (const [r, color] of [
				[7, chip],
				[4, gold]
			]) {
				c.beginPath();
				c.arc(a, b, r, 0, Math.PI * 2);
				c.fillStyle = color;
				c.fill();
			}
			c.beginPath();
			c.arc(a, b, 10, 0, Math.PI * 2);
			c.strokeStyle = gold;
			c.lineWidth = 1.4;
			c.stroke();
			const ly = b - 21 < y0 + 8 ? b + 21 : b - 21,
				lx = clamp(a, x0 + 24, Math.max(x0 + 24, x0 + fw - 24));
			pill(lx, ly, 44, 17, gold, false);
			text('Chart', lx, ly, ink, 11);
		}
	}

	// Heading and planet legend.
	text('Planetary lines', pad, 17, gold, 19, 'left', 'Cormorant, Georgia');
	if (w >= 440) text('Solid MC, ASC  ·  Dashed IC, DSC', w - pad, 17, ink, 11, 'right');
	const cell = mw / names.length,
		named = cell >= 74,
		ly = h - foot / 2;
	const legendHits = names.map((name, i) => {
		const x = pad + cell * (i + 0.5),
			on = i === active;
		if (on) pill(x, ly, cell - 4, 32, colors[i], true);
		text(glyph[i], named ? x - 24 : x, ly, colors[i], on ? 21 : 18);
		if (named) text(name, x - 11, ly, ink, 11, 'left');
		return { x, y: ly, r: clamp(cell / 2, 8, 24), i, text: name + ' lines' };
	});
	c.restore();

	// Hit testing takes the first match: legend, then labels, then lines.
	p.hits = [...legendHits, ...labelHits, ...lineHits];
	const nearest = (list) => list.reduce((best, l) => (!best || l.km < best.km ? l : best), null);
	const rows = bodies.map(({ ra, dec }, i) => {
		const near = home ? nearest(lines.filter((l) => l.i === i)) : null;
		const position = names[i] + ' · RA ' + ra.toFixed(1) + '° · Dec ' + dec.toFixed(1) + '°';
		return { i, text: near ? label(near) : position, km: near?.km ?? Infinity };
	});
	if (home) rows.sort((a, b) => (a.km === b.km ? a.i - b.i : a.km - b.km));
	p.list = rows.map(({ i, text }) => ({ i, text }));
	const main = active < 0 ? null : p.list.find((e) => e.i === active);
	p.detail = main
		? main.text
		: home && p.list.length
			? 'Nearest line · ' + p.list[0].text
			: 'Select a planet to follow its lines · add chart coordinates for distances';
}

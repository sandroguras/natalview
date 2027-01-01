// Swiss heliocentric rectangular coordinates and velocities in AU and days.
const mu = 0.01720209895 ** 2;
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const length = (a) => Math.sqrt(dot(a, a));
// Osculating two-body reference ellipse at the display epoch, sampled in its orbital plane.
export function ellipse38(state) {
	const r = Array.from(state.slice(0, 3)),
		v = state.slice(3, 6);
	const radius = length(r),
		x = r.map((k) => k / radius),
		radial = dot(v, x);
	const tangent = x.map((k, i) => v[i] - radial * k),
		speed = length(tangent),
		y = tangent.map((k) => k / speed);
	const p = (radius * speed) ** 2 / mu,
		ex = p / radius - 1,
		ey = (-radius * speed * radial) / mu;
	return Array.from({ length: 181 }, (_, i) => {
		const c = Math.cos((i * Math.PI) / 90),
			s = Math.sin((i * Math.PI) / 90);
		const dist = p / (1 + ex * c + ey * s);
		return [0, 1].map((j) => dist * (x[j] * c + y[j] * s));
	});
}
export function scene38(sw, t, i) {
	const state = (jd, k) => sw.calc_ut(jd, k, 2 | 8 | 16 | 256 | 4096);
	const at = (jd) => ({
		jd,
		earth: Array.from(state(jd, 14).slice(0, 2)),
		planet: Array.from(state(jd, i).slice(0, 2)),
		speed: sw.calc_ut(jd, i, 258)[3]
	});
	const step = [0, 0, 1, 2, 3, 5, 6, 7, 7, 7][i];
	const fans = Array.from({ length: 25 }, (_, k) => at(t + (k - 12) * step));
	return { ...fans[12], fans, earthPath: ellipse38(state(t, 14)), planetPath: ellipse38(state(t, i)) };
}
export function stations38(t, i, position, cycles) {
	const span = i === 4 ? 900 : i === 3 ? 660 : i === 2 ? 170 : 485;
	const turns = cycles(t - span, t + span, i, position).flatMap(({ start, end }) => [
		{ jd: start, retro: true },
		{ jd: end, retro: false }
	]);
	// A jump goes one minute past the turn. Exclude that turn until the clock moves away.
	const margin = 2 / 1440;
	return [
		turns.findLast((q) => q.jd < t - margin),
		turns.find((q) => q.jd > t + margin),
		turns.find((q) => Math.abs(q.jd - t) <= margin)
	];
}
export function graph38(canvas, s) {
	const { start, end, t, tracks, events, targets, glyphs, colors, id, dark, signs } = s;
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		ratio = globalThis.devicePixelRatio || 1;
	if (!w || !h) return () => null;
	canvas.width = Math.round(w * ratio);
	canvas.height = Math.round(h * ratio);
	const c = canvas.getContext('2d');
	c.scale(ratio, ratio);
	const ink = dark ? '#dedbf0' : '#443928',
		gold = dark ? '#efc786' : '#82440d';
	const width = w - 48,
		height = h - 45;
	const X = (jd) => 26 + (width * (jd - start)) / (end - start),
		Y = (lon) => h - 26 - (height * lon) / 360;
	const line = (x, y, a, b) => {
		c.beginPath();
		c.moveTo(x, y);
		c.lineTo(a, b);
		c.stroke();
	};
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	c.font = '14px "Apple Symbols",serif';
	c.strokeStyle = c.fillStyle = ink;
	for (let i = 0; i <= 12; i++) {
		c.globalAlpha = 0.13;
		line(26, Y(i * 30), w - 22, Y(i * 30));
		c.globalAlpha = 0.85;
		if (i < 12) c.fillText(signs[i], 12, Y(i * 30 + 15));
	}
	c.font = '11px Plex,monospace';
	const count = Math.max(2, Math.floor(width / 87));
	for (let k = 0; k <= count; k++) {
		const jd = start + ((end - start) * k) / count;
		c.globalAlpha = 0.13;
		line(X(jd), 19, X(jd), h - 26);
		c.globalAlpha = 0.95;
		c.fillText(s.label(jd), X(jd), h - 11);
	}
	c.save();
	c.beginPath();
	c.rect(26, 18, width, height + 2);
	c.clip();
	c.setLineDash([3, 5]);
	c.globalAlpha = 0.24;
	for (const lon of targets) line(26, Y(lon), w - 22, Y(lon));
	c.setLineDash([]);
	const hits = [];
	for (const i of [...tracks.keys()].filter((i) => i !== id).concat(id)) {
		const track = tracks.get(i),
			hot = i === id;
		c.globalAlpha = hot ? 1 : 0.37;
		c.lineWidth = hot ? 2.4 : 1.3;
		c.strokeStyle = colors[i];
		c.shadowColor = colors[i];
		c.shadowBlur = hot ? 6 : 0;
		c.beginPath();
		let prev;
		for (const { jd, lon } of track) {
			if (!prev || Math.abs(lon - prev.lon) > 180) c.moveTo(X(jd), Y(lon));
			else c.lineTo(X(jd), Y(lon));
			prev = { jd, lon };
			hits.push({ i, jd, x: X(jd), y: Y(lon) });
		}
		c.stroke();
	}
	c.restore();
	c.globalAlpha = 1;
	c.strokeStyle = gold;
	c.lineWidth = 1.4;
	line(X(t), 10, X(t), h - 26);
	for (const e of events) {
		const x = X(e.jd),
			y = Y(targets[e.target]);
		c.fillStyle = gold;
		c.beginPath();
		c.arc(x, y, 4, 0, 2 * Math.PI);
		c.fill();
		hits.push({ x, y, i: id, jd: e.jd, event: e });
	}
	c.font = '18px "Apple Symbols",serif';
	c.fillStyle = colors[id];
	c.fillText(glyphs[id], X(t), Y(s.lon) - 10);
	return (x, y) => {
		let best = 13,
			found = null;
		for (const q of hits) {
			const dist = Math.hypot(q.x - x, q.y - y);
			if (q.event && dist < 8) return q;
			if (dist < best) {
				best = dist;
				found = q;
			}
		}
		return found;
	};
}

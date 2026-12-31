const month41 = 29.530588853,
	epoch41 = 2451550.26,
	rad41 = Math.PI / 180;
// Mean lunations beginning a quarter-cycle before new Moon. Both eclipses of a
// lunation land in one cell even when maximum precedes the exact syzygy.
export function phase41(t) {
	return (t - epoch41) / month41 + 0.25;
}
export function next41(sw, jd, lunar) {
	const data = lunar ? sw.lun_eclipse_when(jd, 2, 0, 0) : sw.sol_eclipse_when_glob(jd, 2, 0, 0);
	if (!data) return null;
	const { retFlag, tret } = data,
		t = tret[0];
	const kind =
		retFlag & 4
			? 'Total'
			: retFlag & 32
				? 'Hybrid'
				: retFlag & 8
					? 'Annular'
					: retFlag & 16
						? 'Partial'
						: 'Penumbral';
	let attr;
	if (lunar) {
		const [ra, dec] = sw.calc_ut(t, 1, 2050);
		const lng = ((ra - sw.sidtime(t) * 15 + 540) % 360) - 180;
		attr = sw.lun_eclipse_how(t, 2, [lng, dec, 0])?.attr;
	} else attr = sw.sol_eclipse_where(t, 2)?.attr;
	return {
		jd: t,
		lunar,
		kind,
		central: !lunar && retFlag & 1 && tret[6] < tret[7] ? [tret[6], tret[7]] : null,
		series: attr?.[9],
		member: attr?.[10],
		lon: sw.calc_ut(t, lunar ? 1 : 0, 2)[0]
	};
}
export function catalog41(sw, t, lo, hi) {
	const base = Math.floor(phase41(t)) - 111;
	const start = epoch41 + (base - 0.25) * month41,
		end = start + 223 * month41;
	const events = [];
	for (const lunar of [true, false]) {
		let from = Math.max(lo, start) - 0.01;
		while (from < end && from <= hi) {
			const event = next41(sw, from, lunar);
			if (!event || event.jd >= end || event.jd > hi || event.jd <= from) break;
			const slot = Math.floor(phase41(event.jd)) - base;
			if (event.jd >= lo && slot >= 0 && slot < 223) events.push({ ...event, slot });
			from = event.jd + 1;
		}
	}
	return { start, end, base, events: events.sort((a, b) => a.jd - b.jd) };
}
export function recurrence41(sw, event, dir, lo, hi) {
	if (!event || !(event.series > 0)) return null;
	const target = event.jd + dir * 223 * month41;
	if (target < lo - 3 || target > hi + 3) return null;
	const next = next41(sw, target - 3, event.lunar);
	return next &&
		next.jd >= lo &&
		next.jd <= hi &&
		Math.abs(next.jd - target) < 3 &&
		next.series === event.series &&
		next.member === event.member + dir
		? next
		: null;
}
export function season41(canvas, { dark, roll, tilt, sun, moon, node, signs, events, selected, hover }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		dpr = globalThis.devicePixelRatio || 1;
	if (!w || !h) return () => -1;
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	const c = canvas.getContext('2d');
	c.scale(dpr, dpr);
	const ink = dark ? '#e6e6ff' : '#263256',
		gold = dark ? '#ffcf7e' : '#946114',
		rose = dark ? '#ff7595' : '#b62a55',
		sky = dark ? '#0b1023' : '#fffaf2';
	const cx = w / 2,
		cy = h / 2,
		s = Math.sin(tilt * rad41),
		v = Math.cos(tilt * rad41);
	const r = Math.min(w * 0.464, (h * 0.45) / Math.max(0.58, s));
	const point = (lon, radius = 1, z = 0) => {
		const a = (lon + roll) * rad41;
		return [cx + r * radius * Math.cos(a), cy - r * (radius * s * Math.sin(a) + z * v)];
	};
	const glow = c.createRadialGradient(cx, cy, 0, cx, cy, r * 1.35);
	glow.addColorStop(0, dark ? '#202955' : '#e9def0');
	glow.addColorStop(1, sky);
	c.fillStyle = glow;
	c.fillRect(0, 0, w, h);
	function stroke(color, alpha, width = 1) {
		c.strokeStyle = color;
		c.globalAlpha = alpha;
		c.lineWidth = width;
		c.stroke();
	}
	function line(a, b, color, alpha, width = 1) {
		c.beginPath();
		c.moveTo(...a);
		c.lineTo(...b);
		stroke(color, alpha, width);
	}
	function disc([x, y], size, color, blur = 0) {
		c.globalAlpha = 1;
		c.fillStyle = color;
		c.shadowColor = color;
		c.shadowBlur = blur;
		c.beginPath();
		c.arc(x, y, size, 0, 2 * Math.PI);
		c.fill();
		c.shadowBlur = 0;
	}
	function label(msg, [x, y], color, size) {
		c.globalAlpha = 1;
		c.font = size + 'px "Apple Symbols",serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillStyle = color;
		c.fillText(msg, x, y);
	}
	for (let i = 0; i < 89; i++) {
		c.globalAlpha = 0.25;
		c.fillStyle = ink;
		c.fillRect(w * ((i * 0.618) % 1), h * ((i * i * 0.0333) % 1), 1, 1);
	}
	for (const a of [node, node + 180]) {
		c.beginPath();
		c.moveTo(cx, cy);
		for (let j = -17; j <= 17; j++) c.lineTo(...point(a + j, 0.89));
		c.closePath();
		c.globalAlpha = 0.21;
		c.fillStyle = rose;
		c.fill();
		line([cx, cy], point(a, 1.02), rose, 0.86, 1.8);
	}
	for (const radius of [1, 0.89, 0.7]) {
		c.beginPath();
		c.ellipse(cx, cy, r * radius, r * radius * s, 0, 0, Math.PI * 2);
		stroke(radius === 0.7 ? gold : ink, 0.7, 1.1);
	}
	for (let i = 0; i < 360; i += 5) line(point(i, 0.89), point(i, i % 30 === 0 ? 1 : 0.91), ink, 0.45);
	for (let k = 0; k < 12; k++)
		label(signs[k], point(k * 30 + 15, 0.947), ink, Math.max(10, Math.min(19, r * s * 0.15)));
	// Exaggerate the inclination of the lunar orbit so the two intersections are legible.
	const orbit = (a) => point(a, 0.7, 0.22 * Math.sin((a - node) * rad41));
	c.beginPath();
	for (let i = 0; i <= 360; i++) c.lineTo(...orbit(i));
	stroke(ink, 0.9, 1.6);
	const home = [cx, cy];
	disc(home, 6, '#658bd8', 12);
	for (const [end, color, mark] of [
		[point(sun, 0.7), gold, '☉'],
		[orbit(moon), ink, '☾']
	]) {
		line(home, end, color, 0.9);
		disc(end, 7, color, 16);
		label(mark, end, sky, 14);
	}
	const marks = events.map((q, i) => {
		const pos = point(q.lon, q.lunar ? 0.81 : 0.58);
		const active = i === hover || i === selected;
		const color = q.lunar ? rose : gold;
		if (active) disc(pos, 9, ink, 8);
		disc(pos, active ? 7 : 5, sky);
		disc(pos, active ? 5 : 3.5, color, 9);
		return pos;
	});
	return (x, y) => {
		let best = 15,
			id = -1;
		marks.forEach(([a, b], i) => {
			const distance = Math.hypot(a - x, b - y);
			if (distance < best) {
				best = distance;
				id = i;
			}
		});
		return id;
	};
}

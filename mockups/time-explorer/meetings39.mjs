// Geocentric conjunctions. Use the existing transit solver on the relative longitude
// and relative velocity so that reversals and repeated passes remain distinct.
export function meetings39(t, lo, hi, position, findEvents, planetaryEvents) {
	const relative = (jd) => {
		const a = position(jd, 5),
			b = position(jd, 6);
		return { lon: a.lon - b.lon, speed: a.speed - b.speed };
	};
	const start = Math.max(lo, t - 14800),
		end = Math.min(hi, t + 14800);
	const peaks = planetaryEvents?.meetings(start, end);
	const events = peaks
		? peaks.map((jd) => ({ jd, lon: position(jd, 5).lon }))
		: findEvents(start, end, Array(7).fill(0), relative, [5], [0], 12)
				.filter((e) => e.target === 0)
				.map(({ jd }) => ({ jd, lon: position(jd, 5).lon }));
	const groups = [];
	for (const event of events) {
		let group = groups.at(-1);
		if (!group || event.jd - group.at(-1).jd > 365) {
			group = [];
			groups.push(group);
		}
		group.push(event);
	}
	return { groups, start, end };
}
export function paths39(group, position, lo, hi) {
	const center = (group[0].jd + group.at(-1).jd) / 2;
	const start = Math.max(lo, center - 183),
		end = Math.min(hi, center + 183);
	const base = group[0].lon;
	const rows = Array.from({ length: 241 }, (_, i) => {
		const jd = start + ((end - start) * i) / 240;
		const pair = [5, 6].map((k) => base + ((position(jd, k).lon - base + 540) % 360) - 180);
		return { jd, pair };
	});
	return { rows, start, end, group };
}
// Heliocentric ecliptic positions. The Sun is the origin, Earth is omitted.
export function solar39(sw, jd) {
	return Array.from({ length: 7 }, (_, index) => {
		const [lon, lat, distance] = sw.calc_ut(jd, index + 2, 26);
		return { lon, lat, distance };
	});
}
// An arc containing all seven must contain the four slow planets too. At a
// 15-day half step allow 4 degrees for both ends of the slow arc to move.
// Yield after each block so the browser can paint and cancel between blocks.
export function* narrow39(start, end, read, arc) {
	let best = { jd: start, span: Infinity };
	const spanAt = (t) => arc([2, 3, 4, 5, 6, 7, 8].map((i) => ({ lon: read(t, i) }))).span;
	const probe = (t) => {
		const span = spanAt(t);
		if (span < best.span) best = { jd: t, span };
		return span;
	};
	probe(start);
	probe(end);
	for (let a = start; a < end; a += 30) {
		const b = Math.min(end, a + 30),
			mid = (a + b) / 2;
		const slow = arc([5, 6, 7, 8].map((i) => ({ lon: read(mid, i) }))).span;
		if (slow < best.span + 4) {
			for (let k = a; k < b; k += 2) {
				const until = Math.min(k + 2, b);
				if (probe((k + until) / 2) > best.span + 10) continue;
				for (let t = k; t < until; t += 0.25) probe(t);
			}
		}
		yield (b - start) / (end - start);
	}
	let step = 0.125;
	while (step > 1 / 86400) {
		const t = best.jd;
		probe(Math.max(start, t - step));
		probe(Math.min(end, t + step));
		step /= 2;
	}
	return best;
}
export function plot39(canvas, { paths, t, dark, colors, signs, roll, tilt, label, hover }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		dpr = globalThis.devicePixelRatio || 1;
	if (!w || !h) return () => -1;
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	const c = canvas.getContext('2d');
	c.scale(dpr, dpr);
	const { rows, group, start, end } = paths,
		values = rows.flatMap((r) => r.pair);
	const low = Math.floor((Math.min(...values) - 2) / 5) * 5,
		high = Math.ceil((Math.max(...values) + 2) / 5) * 5;
	const ink = dark ? '#e6e3fb' : '#3b3354',
		gold = dark ? '#f5c981' : '#86501b',
		pink = dark ? '#ff849b' : '#b02b4b';
	const skew = Math.sin(((roll + 20) * Math.PI) / 180) * Math.min(26, w * 0.09);
	const point = (lon, jd) => {
		const u = (lon - low) / (high - low),
			v = (jd - start) / (end - start);
		return [56 + (w - 89) * u + skew * (v - 0.5), h - 39 - (h - 78) * v + (u - 0.5) * (tilt - 45) * 0.44];
	};
	function line(a, b, color, alpha, width = 1) {
		c.beginPath();
		c.moveTo(...a);
		c.lineTo(...b);
		c.globalAlpha = alpha;
		c.strokeStyle = color;
		c.lineWidth = width;
		c.stroke();
	}
	function text(msg, [x, y], color, align = 'center', size = 11) {
		c.textAlign = align;
		c.textBaseline = 'middle';
		c.globalAlpha = 1;
		c.fillStyle = color;
		c.font = size + 'px Plex,monospace';
		c.fillText(msg, x, y);
	}
	const bg = c.createRadialGradient(w * 0.55, h * 0.46, 1, w * 0.55, h * 0.46, w * 0.65);
	bg.addColorStop(0, dark ? '#202646' : '#f3e9da');
	bg.addColorStop(1, dark ? '#090e1e' : '#fffaf2');
	c.fillStyle = bg;
	c.fillRect(0, 0, w, h);
	const count = Math.max(1, Math.min(12, Math.floor((h - 78) / 28)));
	for (let i = 0; i <= count; i++) {
		const jd = start + ((end - start) * i) / count,
			a = point(low, jd);
		line(a, point(high, jd), ink, 0.13);
		text(label(jd), [a[0] - 5, a[1]], ink, 'right', 10);
	}
	const step = [5, 10, 15, 30].find((n) => ((w - 89) * n) / (high - low) > 31) ?? 60;
	for (let x = Math.ceil(low / step) * step; x <= high; x += step) {
		const a = point(x, start);
		line(a, point(x, end), ink, x % 30 === 0 ? 0.55 : 0.13);
		text((((x % 360) + 360) % 360) + '°', [a[0], a[1] + 16], ink, 'center', 10);
	}
	for (let x = Math.floor(low / 30) * 30; x < high; x += 30) {
		const left = Math.max(x, low),
			right = Math.min(x + 30, high);
		if (((right - left) * (w - 89)) / (high - low) < 18) continue;
		const a = point((left + right) / 2, end);
		text(signs[(x / 30 + 12) % 12], [a[0], a[1] - 18], gold, 'center', 18);
	}
	rows.forEach(({ pair, jd }, i) => {
		if (i % 4 === 0) line(point(pair[0], jd), point(pair[1], jd), ink, 0.09);
		if (!i) return;
		for (const k of [0, 1]) {
			const prev = rows[i - 1],
				a = point(prev.pair[k], prev.jd),
				b = point(pair[k], jd);
			line(a, b, colors[k + 5], 0.12, 7);
			line(a, b, colors[k + 5], 1, 2);
		}
	});
	const cursor = rows[hover]?.jd ?? t;
	// Follow both paths through the year. Outside that window show the nearer end.
	const at = Math.min(end, Math.max(start, cursor));
	if (at === cursor) line(point(low, at), point(high, at), gold, 0.85, 1.5);
	const fraction = ((at - start) / (end - start)) * (rows.length - 1);
	const j = Math.min(rows.length - 2, Math.floor(fraction));
	for (const k of [0, 1]) {
		const lon = rows[j].pair[k] + (fraction - j) * (rows[j + 1].pair[k] - rows[j].pair[k]);
		const [x, y] = point(lon, at),
			r = Math.min(11, w * 0.021);
		c.save();
		c.translate(x, y);
		c.rotate(-0.28);
		c.globalAlpha = 1;
		const sphere = c.createRadialGradient(-r * 0.38, -r * 0.4, 0, 0, 0, r);
		sphere.addColorStop(0, '#fffbef');
		sphere.addColorStop(0.55, colors[k + 5]);
		sphere.addColorStop(1, '#272033');
		c.fillStyle = sphere;
		c.shadowBlur = 11;
		c.shadowColor = colors[k + 5];
		c.beginPath();
		c.arc(0, 0, r, 0, Math.PI * 2);
		c.fill();
		c.shadowBlur = 0;
		if (k === 1) {
			c.strokeStyle = gold;
			c.lineWidth = 1.6;
			c.beginPath();
			c.ellipse(0, 0, r * 1.9, r * 0.46, 0, -0.32, Math.PI + 0.32);
			c.stroke();
		} else {
			for (const offset of [-0.42, 0.05, 0.42])
				line([-r * 0.88, r * offset], [r * 0.88, r * offset], ink, 0.6, 1);
		}
		c.restore();
	}
	for (const event of group) {
		const [x, y] = point(group[0].lon + ((event.lon - group[0].lon + 540) % 360) - 180, event.jd);
		c.globalAlpha = 1;
		c.strokeStyle = pink;
		c.lineWidth = 2;
		c.beginPath();
		c.arc(x, y, 11, 0, 2 * Math.PI);
		c.stroke();
		text(label(event.jd), [x + (x > w * 0.55 ? -13 : 13), y], pink, x > w * 0.55 ? 'right' : 'left');
	}
	return (x, y) => {
		let best = 17,
			index = -1;
		rows.forEach((row, i) =>
			row.pair.forEach((lon) => {
				const [u, v] = point(lon, row.jd),
					d = Math.hypot(u - x, v - y);
				if (d < best) {
					index = i;
					best = d;
				}
			})
		);
		return index;
	};
}

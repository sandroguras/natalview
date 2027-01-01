// Interpolate on a sphere. The Davison helper validates the two endpoints
// and identifies an ambiguous midpoint before the globe is drawn.
export function route46(a, b) {
	const rad = Math.PI / 180;
	const vector = (p) => [
		Math.cos(p.lat * rad) * Math.cos(p.lng * rad),
		Math.cos(p.lat * rad) * Math.sin(p.lng * rad),
		Math.sin(p.lat * rad)
	];
	const u = vector(a),
		v = vector(b);
	const angle = 2 * Math.asin(Math.min(1, Math.hypot(...u.map((q, i) => q - v[i])) / 2));
	if (Math.PI - angle < 1e-7) return null;
	const path = Array.from({ length: 101 }, (_, i) => {
		const t = i / 100;
		const weight = (x) => (angle < 1e-8 ? x : Math.sin(angle * x) / Math.sin(angle));
		const [x, y, z] = u.map((q, j) => weight(1 - t) * q + weight(t) * v[j]);
		return {
			lat: Math.atan2(z, Math.hypot(x, y)) / rad,
			lng: Math.atan2(y, x) / rad,
			jd: a.birth + (b.birth - a.birth) * t
		};
	});
	return { path, km: 6371 * angle };
}

export function timeline46(births, through, solarReturn, lo, hi) {
	const events = [];
	births.forEach((birth, slot) => {
		for (let age = 0; birth + age * 365.2422 <= through + 366; age++) {
			const jd = age ? solarReturn(birth, birth + age * 365.2422 + 10) : birth;
			if (jd > hi) break;
			if (jd >= lo) events.push({ jd, age, slot });
			if (jd > through) break;
		}
	});
	return events.sort((a, b) => a.jd - b.jd || a.slot - b.slot);
}

export function counterpart46(events, current, births, solarReturn, lo, hi) {
	if (!current) return null;
	const { age } = current,
		slot = 1 - current.slot;
	const match = events.find((q) => q.slot === slot && q.age === age);
	if (match) return match;
	const birth = births[slot];
	if (birth + age * 365.2422 > hi + 10) return null;
	const jd = age ? solarReturn(birth, birth + age * 365.2422 + 10) : birth;
	return jd < lo || jd > hi ? null : { jd, age, slot };
}

export function pair46(canvas, { events, at, roll, tilt, labels, dark, hover }) {
	if (!events.length) return () => -1;
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		dpr = Math.min(3, globalThis.devicePixelRatio || 1);
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	const ctx = canvas.getContext('2d');
	ctx.scale(dpr, dpr);
	const colors = dark ? ['#ff97af', '#80deee'] : ['#a52a52', '#036d84'];
	const ink = dark ? '#e0e6ff' : '#2d2940',
		gold = dark ? '#ffcf7b' : '#94601d';
	const size = Math.min(w, h),
		r = size * 0.42,
		cx = w / 2,
		cy = h / 2;
	const first = events[0].jd,
		last = events.at(-1).jd,
		span = Math.max(365.25, last - first);
	const turns = Math.min(7, Math.max(1, span / (365.25 * 12)));
	const a = (roll * Math.PI) / 180,
		b = Math.sin((tilt * Math.PI) / 180);
	const project = (jd, slot) => {
		const t = (jd - first) / span;
		const angle = a + 2 * Math.PI * turns * t + slot * 0.58;
		const radius = r * (0.17 + 0.83 * t);
		return [cx + radius * Math.cos(angle), cy - radius * Math.sin(angle) * b - r * (t - 0.5) * (1 - b) * 0.95];
	};
	function line(points, color, width, alpha) {
		ctx.strokeStyle = color;
		ctx.globalAlpha = alpha;
		ctx.lineWidth = width;
		ctx.beginPath();
		points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	function dot([x, y], radius, c) {
		ctx.fillStyle = c;
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.fill();
	}
	const positions = events.map((e) => project(e.jd, e.slot));
	const indices = [[], []];
	events.forEach((q, i) => indices[q.slot].push(i));
	// Join equal solar ages, preserving each chart’s own return instant.
	const peers = new Map(indices[0].map((i) => [events[i].age, i]));
	for (const i of indices[1]) {
		const j = peers.get(events[i].age);
		if (j == null) continue;
		const highlight =
			hover >= 0
				? i === hover || j === hover
				: Math.min(Math.abs(events[i].jd - at), Math.abs(events[j].jd - at)) < 1 / 86400;
		line(
			[positions[j], positions[i]],
			highlight ? gold : ink,
			highlight ? 1.8 : 0.75,
			highlight ? 1 : Math.min(0.27, 20 / events.length)
		);
	}
	for (const [slot, ids] of indices.entries()) {
		if (!ids.length) continue;
		const start = events[ids[0]].jd,
			end = events[ids.at(-1)].jd;
		const path = Array.from({ length: 501 }, (_, i) => project(start + ((end - start) * i) / 500, slot));
		line(path, colors[slot], 6, 0.1);
		line(path, colors[slot], 1.65, 0.86);
		for (const i of ids) {
			const q = events[i];
			const big = !q.age || i === hover;
			if (big) {
				ctx.shadowColor = colors[slot];
				ctx.shadowBlur = 12;
			}
			dot(positions[i], big ? 5 : q.age % 5 === 0 ? 3.8 : 2.4, i === hover ? gold : colors[slot]);
			ctx.shadowBlur = 0;
		}
		if (at >= start && at <= end) {
			const p = project(at, slot);
			dot(p, 6, gold);
			dot(p, 3, colors[slot]);
		}
		ctx.fillStyle = colors[slot];
		ctx.textAlign = slot ? 'right' : 'left';
		ctx.font = 'bold 13px sans-serif';
		ctx.fillText(
			labels[slot] + ' · ' + (at < start ? 'Before birth' : ((at - start) / 365.2422).toFixed(1) + ' yr'),
			slot ? w - 7 : 7,
			18
		);
	}
	ctx.textAlign = 'center';
	ctx.fillStyle = ink;
	ctx.font = '12px sans-serif';
	ctx.fillText('Solar returns · ' + events.filter((q) => q.age > 0 && q.jd <= at).length + ' reached', cx, h - 8);
	return (x, y) => {
		let best = 12,
			index = -1;
		positions.forEach(([u, v], i) => {
			const d = Math.hypot(x - u, y - v);
			if (d < best) {
				best = d;
				index = i;
			}
		});
		return index;
	};
}

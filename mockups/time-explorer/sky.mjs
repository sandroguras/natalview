export function sky16(p, c, w, h, points, colors, { dark, glyph, names, selected, hover7, rad, clamp }) {
	const ink = dark ? '#f6f0e6' : '#242335',
		gold = dark ? '#edc487' : '#8a551d',
		blue = dark ? '#8fd7f1' : '#26638a',
		panel = dark ? '#101527' : '#fffaf0',
		ground = dark ? '#0b1020' : '#dccdb2';
	const finite = (v, d) => (Number.isFinite(v) ? v : d),
		norm = (a) => ((a % 360) + 360) % 360,
		wrap = (a) => norm(a + 180) - 180,
		count = (n, fn) => Array.from({ length: n }, (_, j) => fn(j));
	const roll = finite(p.roll, 0),
		yaw = finite(p.yaw, 32),
		zoom = Math.max(0.1, finite(p.zoom, 1)),
		tiny = Math.min(w, h) < 210,
		pad = tiny ? 6 : 14,
		compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
		dir = (az) => compass[Math.round(norm(az) / 45) % 8];
	const valid = (i) => i >= 0 && i < 10,
		focus = valid(hover7) ? hover7 : valid(selected) ? selected : -1;
	const bodies = points
		.filter((b) => Number.isFinite(b.alt) && Number.isFinite(b.az))
		.map(({ i, alt, az }) => {
			const angle = (Math.round(norm(az) * 10) / 10) % 360;
			const text = `${names[i]} · altitude ${alt.toFixed(1)}° · azimuth ${angle.toFixed(1)}° ${dir(az)}`;
			return { i, alt, az, text: text + (alt < 0 ? ' · below horizon' : '') };
		})
		.sort((a, b) => a.i - b.i);
	const above = bodies.filter((b) => b.alt >= 0);
	p.hits = [];
	p.list = bodies.map(({ i, text }) => ({ i, text }));
	p.detail =
		bodies.find((b) => b.i === focus)?.text ??
		`${above.length} above horizon${above.length ? ' · ' + above.map((b) => names[b.i]).join(', ') : ''}`;
	if (!(w > 40 && h > 40)) return;

	const used = [];
	function path(pts, col, width = 1, fill = false, dash = []) {
		if (pts.length < 2) return;
		c.beginPath();
		pts.forEach((q, j) => (j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
		if (fill) {
			c.closePath();
			c.fillStyle = col;
			c.fill();
			return;
		}
		c.strokeStyle = col;
		c.lineWidth = width;
		c.setLineDash(dash);
		c.stroke();
		c.setLineDash([]);
	}
	function disc(x, y, r, col, stroke) {
		c.beginPath();
		c.arc(x, y, r, 0, Math.PI * 2);
		c.fillStyle = col;
		c.fill();
		if (!stroke) return;
		c.strokeStyle = stroke;
		c.lineWidth = 1;
		c.stroke();
	}
	function text(value, x, y, col = ink, size = 12, weight = '') {
		c.font = weight + size + 'px Instrument, Arial';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillStyle = col;
		c.fillText(value, x, y);
	}
	const tag = (value, q, col, size) => {
		text(value, q[0], q[1], col, size);
		used.push(q);
	};
	const inside = (q, m = 0) => q[0] >= m && q[0] <= w - m && q[1] >= m && q[1] <= h - m;
	// Each body gets a shaded marker and a glyph badge in the clearest nearby spot.
	function body(b) {
		const q = b.q;
		if (!inside(q)) return;
		const active = b.i === focus,
			col = colors[b.i],
			size = (tiny ? 3.2 : 4.8) + (active ? 2 : 0),
			badge = (tiny ? 8 : 10.5) + (active ? 2 : 0);
		let best = null,
			room = -1;
		for (let j = 0; j < 48 && room < badge * 2; j++) {
			const a = (j % 12) * 30 * rad,
				d = badge + size + 4 + Math.floor(j / 12) * 11,
				spot = [q[0] + d * Math.sin(a), q[1] - d * Math.cos(a)];
			if (!inside(spot, badge + 1)) continue;
			const free = Math.min(99, ...used.map((u) => (u === q ? 99 : Math.hypot(u[0] - spot[0], u[1] - spot[1]))));
			if (free > room) [best, room] = [spot, free];
		}
		c.globalAlpha = (b.dim ? 0.62 : 1) * (focus >= 0 && !active ? 0.72 : 1);
		if (active) disc(q[0], q[1], size + 5, col + '38', col);
		disc(q[0], q[1], size, col);
		disc(q[0] + size * 0.12, q[1] + size * 0.12, size * 0.85, '#080c1c40');
		disc(q[0] - size * 0.14, q[1] - size * 0.14, size * 0.72, col);
		disc(q[0] - size * 0.32, q[1] - size * 0.32, size * 0.24, '#ffffffb0');
		p.hits.unshift({ x: q[0], y: q[1], r: size + 6, i: b.i, text: b.text });
		if (best) {
			used.push(best);
			path([q, best], col + '80');
			disc(best[0], best[1], badge, panel, col + (active ? 'ff' : '66'));
			text(glyph[b.i], best[0], best[1], col, (tiny ? 12 : 16) + (active ? 3 : 0), 'bold ');
			p.hits.unshift({ x: best[0], y: best[1], r: badge + 2, i: b.i, text: b.text });
		}
		c.globalAlpha = 1;
	}

	// Dome: orthographic. Sphere: perspective from four radii. Roll turns azimuth and yaw raises the camera.
	function spatial(full) {
		const el = clamp(yaw, full ? 8 : 18, 80) * rad,
			se = Math.sin(el),
			ce = Math.cos(el),
			D = 4,
			limb = full ? 1 / D : 0,
			base = 1.24 * se + 0.06 * ce;
		const R =
			Math.max(
				8,
				full ? (Math.min(w, h) / 2 - pad) / 1.18 : Math.min((w / 2 - pad) / 1.24, (h - 2 * pad) / (1 + base))
			) * zoom;
		const cx = w / 2,
			cy = h / 2 + (full ? 0 : (R * (1 - base)) / 2);
		const at = (az, rho, up = 0) => {
			const a = (az + roll) * rad,
				far = rho * Math.cos(a),
				z = up * se - far * ce,
				s = full ? Math.sqrt(D * D - 1) / (D - z) : 1;
			return [cx + R * rho * Math.sin(a) * s, cy - R * (far * se + up * ce) * s, z];
		};
		const on = (az, alt) => at(az, Math.cos(alt * rad), Math.sin(alt * rad)),
			loop = (rho, up = 0) => count(121, (j) => at(j * 3, rho, up));
		function half(pts, front, col, width) {
			let run = [];
			for (const q of pts) {
				run.push(q);
				if (q[2] > limb === front) continue;
				path(run, col, width);
				run = [];
			}
			path(run, col, width);
		}
		function grid(front) {
			const strong = front ? '70' : '30';
			for (const alt of full ? [-60, -30, 30, 60] : [30, 60])
				half(
					count(121, (j) => on(j * 3, alt)),
					front,
					(alt < 0 ? blue : gold) + strong,
					0.8
				);
			for (let az = 0; az < 360; az += tiny ? 90 : 30) {
				half(
					count(31, (j) => on(az, j * 3)),
					front,
					gold + strong,
					az % 90 ? 0.6 : 1
				);
				if (full)
					half(
						count(31, (j) => on(az, -j * 3)),
						front,
						blue + strong,
						az % 90 ? 0.6 : 1
					);
			}
		}
		function rose(k) {
			for (let az = 0; az < 360; az += tiny ? 30 : 10)
				path([at(az, 1), at(az, az % 90 ? 1.035 : 1.07)], gold + 'aa', az % 90 ? 0.7 : 1.4);
			for (let j = 0; j < 8; j += tiny || R < 130 ? 2 : 1)
				tag(compass[j], at(j * 45, k), j % 2 ? ink + 'aa' : gold, j % 2 ? 10 : tiny ? 11 : 14);
		}
		const shown = (full ? bodies : above).map((b) => {
			const q = on(b.az, b.alt);
			return { ...b, q, dim: q[2] <= limb && full };
		});
		shown.sort((a, b) => a.q[2] - b.q[2]);
		used.push(...shown.map((b) => b.q));
		if (full) {
			disc(cx, cy, R, dark ? '#141d3acc' : '#dfe9f0cc', blue + '99');
			grid(false);
			// Meridian arcs show each altitude, including the hemisphere below the horizon.
			const draw = (b) => {
				const arc = count(13, (j) => on(b.az, (b.alt * j) / 12));
				path(arc, colors[b.i] + (b.dim ? '55' : 'aa'), 1.2, false, b.alt < 0 ? [3, 3] : []);
				body(b);
			};
			rose(1.14);
			shown.filter((b) => b.dim && b.alt < 0).forEach(draw);
			path(loop(1), (dark ? '#27365f' : '#ead9b5') + '99', 1, true);
			path([on(0, -90), on(0, 90)], gold + '55', 1, false, [2, 4]);
			shown.filter((b) => b.dim && b.alt >= 0).forEach(draw);
			for (const [r, shift] of [
				[0.9, 0.07],
				[0.74, 0.18],
				[0.55, 0.28],
				[0.33, 0.38],
				[0.14, 0.46]
			])
				disc(cx - R * shift, cy - R * shift, R * r, dark ? '#a9cfff0d' : '#ffffff30');
			grid(true);
			path(loop(1), gold, 1.6);
			shown.filter((b) => !b.dim).forEach(draw);
			return;
		}
		path(loop(1.24, -0.06), ground, 1, true);
		path(loop(1.24, -0.06), gold + '66');
		path(loop(1.24), dark ? '#1d2440' : '#f3e8d3', 1, true);
		path(loop(1.24), gold + 'bb');
		path(loop(1), dark ? '#151b32' : '#e6d8bd', 1, true);
		path(loop(0.5), gold + '28');
		rose(1.15);
		grid(false);
		const shell = [
			...count(61, (j) => [cx + R * Math.cos(j * 3 * rad), cy - R * Math.sin(j * 3 * rad)]),
			...count(61, (j) => [cx - R * Math.cos(j * 3 * rad), cy + R * se * Math.sin(j * 3 * rad)])
		];
		const glass = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R * se);
		glass.addColorStop(0, dark ? '#8fd7f13c' : '#ffffff8c');
		glass.addColorStop(1, dark ? '#38508a20' : '#8fb8cc38');
		path(shell, glass, 1, true);
		path(shell.slice(0, 61), blue + 'aa', 1.3);
		grid(true);
		path(loop(1), gold, 1.6);
		if (!tiny) for (const alt of [30, 60]) tag(alt + '°', on(270 - roll, alt), ink + 'aa', 10);
		for (const b of shown) {
			const foot = at(b.az, Math.cos(b.alt * rad));
			disc(foot[0], foot[1], 2.4, colors[b.i] + '88');
			path([foot, b.q], colors[b.i] + '99', 1.1, false, [3, 3]);
		}
		shown.forEach(body);
	}

	// Equirectangular panorama. Roll changes the facing direction. Yaw pans altitude once zoomed in.
	function horizon() {
		const [left, right, top, bottom] = tiny ? [8, 8, 8, 20] : [38, 14, 16, 34];
		const shrink = Math.min(1, zoom),
			z = Math.max(1, zoom),
			bw = (w - left - right) * shrink,
			bh = (h - top - bottom) * shrink,
			bx = left + (w - left - right - bw) / 2,
			by = top + (h - top - bottom - bh) / 2;
		const face = norm(180 - roll),
			reach = 90 - 90 / z,
			mid = clamp((yaw - 32) * 1.7, -reach, reach),
			kx = (bw * z) / 360,
			X = (az) => bx + bw / 2 + wrap(az - face) * kx,
			Y = (alt) => by + bh / 2 - ((alt - mid) * bh * z) / 180,
			hy = clamp(Y(0), by, by + bh);
		const sky = c.createLinearGradient(0, by, 0, Math.max(by + 1, hy));
		sky.addColorStop(0, dark ? '#10183a' : '#c9deea');
		sky.addColorStop(1, dark ? '#3a3b5e' : '#fff0d2');
		c.fillStyle = sky;
		c.fillRect(bx, by, bw, hy - by);
		c.fillStyle = ground;
		c.fillRect(bx, hy, bw, by + bh - hy);
		for (let alt = -90; alt <= 90; alt += z >= 2 ? 15 : 30) {
			const y = Y(alt);
			if (y < by - 0.5 || y > by + bh + 0.5) continue;
			path(
				[
					[bx, y],
					[bx + bw, y]
				],
				alt ? ink + '24' : gold,
				alt ? 0.8 : 2
			);
			if (!tiny) tag((alt > 0 ? '+' : '') + alt + '°', [bx - 19, y], alt ? ink + 'bb' : gold, 10);
		}
		for (let az = 0; az < 360; az += 5)
			for (const x of [X(az), X(az) + 360 * kx]) {
				if (x < bx - 0.5 || x > bx + bw + 0.5) continue;
				const major = az % 45 === 0;
				if (major)
					path(
						[
							[x, by],
							[x, by + bh]
						],
						ink + '20',
						0.8
					);
				if (major || az % 10 === 0)
					path(
						[
							[x, by + bh],
							[x, by + bh - (major ? 9 : 4)]
						],
						gold + 'bb',
						major ? 1.4 : 0.8
					);
				if (!major || (az % 90 && bw * z < 300)) continue;
				tag(compass[az / 45], [x, by + bh + 10], az % 90 ? ink + 'bb' : gold, az % 90 ? 10 : 13);
				if (!tiny && bw * z > 440) text(az + '°', x, by + bh + 24, ink + '99', 9);
			}
		path(
			[
				[bx, by],
				[bx + bw, by],
				[bx + bw, by + bh],
				[bx, by + bh],
				[bx, by]
			],
			gold + '88'
		);
		path(
			[
				[bx + bw / 2 - 5, by],
				[bx + bw / 2 + 5, by],
				[bx + bw / 2, by + 7]
			],
			gold,
			1,
			true
		);
		const shown = bodies
			.map((b) => ({ ...b, q: [X(b.az), Y(b.alt)], dim: b.alt < 0 }))
			.filter(({ q }) => q[0] >= bx - 1 && q[0] <= bx + bw + 1 && q[1] >= by - 1 && q[1] <= by + bh + 1);
		used.push(...shown.map((b) => b.q));
		for (const b of shown) path([[b.q[0], hy], b.q], colors[b.i] + '77', 1, false, b.dim ? [3, 3] : []);
		shown.sort((a, b) => (a.i === focus) - (b.i === focus)).forEach(body);
		p.detail += ` · facing ${dir(face)} ${Math.round(face) % 360}°`;
	}

	// Plan view: only azimuth is measured, so yaw has no effect. Radius just separates close bodies.
	function local() {
		const R = Math.max(12, Math.min(w, h) / 2 - pad) * zoom,
			at = (az, k) => [w / 2 + R * k * Math.sin((az + roll) * rad), h / 2 - R * k * Math.cos((az + roll) * rad)];
		disc(w / 2, h / 2, R, dark ? '#1d2440' : '#f3e8d3', gold);
		disc(w / 2, h / 2, R * 0.84, dark ? '#10172c' : '#fffaf0', gold + '88');
		for (const k of [0.28, 0.56])
			path(
				count(121, (j) => at(j * 3, k)),
				gold + '24'
			);
		path(
			count(16, (j) => at(j * 22.5, j % 2 ? 0.07 : j % 4 ? 0.17 : 0.27)),
			gold + '35',
			1,
			true
		);
		for (let az = 0; az < 360; az += tiny ? 15 : 5)
			path([at(az, 0.84), at(az, az % 45 ? (az % 15 ? 0.855 : 0.87) : 0.885)], gold + 'bb', az % 45 ? 0.7 : 1.4);
		for (let j = 0; j < 8; j += tiny ? 2 : 1)
			tag(compass[j], at(j * 45, 0.935), j % 2 ? ink + 'bb' : gold, j % 2 ? 10 : tiny ? 11 : 15);
		let previous = -99,
			level = 0;
		const shown = [...bodies]
			.sort((a, b) => norm(a.az) - norm(b.az))
			.map((b) => {
				level = norm(b.az) - previous < 15 ? (level + 1) % 4 : 0;
				previous = norm(b.az);
				return { ...b, q: at(b.az, 0.74 - level * 0.13), dim: b.alt < 0 };
			});
		used.push(...shown.map((b) => b.q));
		for (const b of shown) {
			const active = b.i === focus;
			path([at(b.az, 0), at(b.az + 180, 0.84)], colors[b.i] + (active ? '88' : '2c'), 0.8);
			path(
				[at(b.az, 0), at(b.az, 0.84)],
				colors[b.i] + (active ? 'ff' : 'aa'),
				active ? 2.6 : 1.4,
				false,
				b.dim ? [4, 4] : []
			);
		}
		disc(w / 2, h / 2, tiny ? 3 : 5, gold, panel);
		shown.sort((a, b) => (a.i === focus) - (b.i === focus)).forEach(body);
		p.detail += ' · dashed rays are below the horizon';
	}

	c.save();
	c.shadowBlur = 0;
	c.lineJoin = c.lineCap = 'round';
	if (p.kind === 'Horizon') horizon();
	else if (p.kind === 'Local Space') local();
	else spatial(p.kind === 'Sky Sphere');
	c.restore();
}

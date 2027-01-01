// The offline builder embeds these renderers in the explorer's module scope.
// Reuse the dashboard's current ephemeris, palette, hit testing and pane clock.
export const instruments11 = [
	'3D Chart',
	'Life Tunnel',
	'Aspect Loom',
	'90° Dial',
	'Double Helix',
	'Year Ring',
	'Birthday Stairs',
	'Retrograde Loop',
	'Solar System',
	'Eclipse Path'
];
export const guide11 = [
	'Planets stand above the zodiac ring. Height magnifies ecliptic latitude. Drag sideways to rotate or vertically to tilt.',
	'Look through a century of outer-planet motion. Each ring marks a decade after birth. Select a marker to visit that age.',
	'Rows track moving planets against natal Sun through Saturn for a year. Select a natal point to isolate it. Each thread peaks at an exact aspect. Switch between raised ribbons and timeline rows in the inspector. The timeline spans the configured orb around each pass. Select an intersection for its UTC time.',
	'The four quadrants fold onto 90°. Close points can mark conjunctions, squares or oppositions. Select a glyph to compare it with the other positions.',
	'The two strands trace the same planet at equal ages for two charts. Crossbars connect equal ages. Select a decade marker to visit that age in the first chart.',
	'Gold tracks the selected day. Distance from the center shows zodiac longitude. Pick a planet in the legend or preview a lunar phase or outer-planet contact.',
	'Each step represents a solar return at the original solar longitude. The glyph follows the Moon at each return. Select a step to visit that year.',
	'The apparent path in ecliptic longitude and latitude reverses between the two stations. Select a station or a point on the arc.',
	'Heliocentric positions use a compressed distance scale. The orbital guides show the current distance of each planet, not a forecast of its path.',
	'Drag the globe to rotate. Gold marks the central line. The shaded outline estimates the penumbra at the displayed UTC time. Local visibility uses the chart location.'
];
export function scene11(
	p,
	c,
	w,
	h,
	sky,
	colors,
	{
		pass12,
		footprint12,
		clip13,
		split13,
		distance13,
		hover7,
		pinned,
		local12,
		chartData,
		orbs,
		houses,
		birth,
		clamp,
		dark,
		date,
		dayMs,
		degrees,
		describe,
		difference,
		epoch,
		findEvents,
		fmt,
		foldDial,
		glyph,
		hitAngle,
		iso,
		land11,
		letter10,
		lunarNames,
		md,
		methodVersion,
		moment,
		names,
		natal,
		phases,
		position,
		projected11,
		rad,
		retroCycles,
		return9,
		selected,
		sign,
		solarTrack,
		stamp,
		sw,
		unwrapTrack,
		yearReturns,
		zodiac
	}
) {
	const m = p.mode - 19,
		x = w / 2,
		y = h / 2,
		r =
			(m === 0 || m === 8
				? Math.min(w * 0.394, (h * 0.39) / Math.max(0.57, Math.sin(p.yaw * rad)))
				: m === 5
					? Math.min(
							w * 0.394,
							(Math.max(1, h - 30) * 0.41) / Math.max(0.62, Math.sin(clamp(p.yaw, 25, 85) * rad))
						)
					: Math.min(w * 0.415, h * 0.397)) * p.zoom;
	const ink = dark ? '#f6f0e6' : '#242335',
		gold = dark ? '#edc487' : '#8a551d',
		blue = dark ? '#8fd7f1' : '#26638a',
		muted = ink + '42',
		rose = dark ? '#ef9fbc' : '#ad3860';
	const cartesian = [2, 4, 6, 7].includes(m);
	const panX = p.flat12 ? (p.panX || 0) * w : 0,
		panY = p.flat12 ? (p.panY || 0) * h : 0;
	if (panX || panY) c.translate(panX, panY);
	if (cartesian) {
		c.translate(x, y);
		c.scale(p.zoom, p.zoom);
		c.translate(-x, -y);
	}
	const count = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
	const polar = (a, k = 1, tilt = 1) => [x + r * k * Math.cos(a * rad), y + r * k * tilt * Math.sin(a * rad)];
	function line(pts, color, width = 1, glow = 0, fill = false) {
		if (!pts.length) return;
		c.beginPath();
		for (const [a, b] of pts) c.lineTo(a, b);
		c.shadowColor = color;
		c.shadowBlur = glow;
		c.strokeStyle = c.fillStyle = color;
		c.lineWidth = width;
		if (fill) c.fill();
		else c.stroke();
		c.shadowBlur = 0;
	}
	const ring = (k, col = muted, tilt = 1) =>
		line(
			count(181, (j) => polar(j * 2, k, tilt)),
			col
		);
	function text(pt, value, col = ink, size = 12) {
		c.fillStyle = col;
		c.font = size + 'px Instrument, Arial';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillText(value, pt[0], pt[1]);
	}
	p.list = [];
	p.hits = [];
	const mark = (pt, item, r = 12) =>
		p.hits.unshift({
			...item,
			x: panX + (cartesian ? x + (pt[0] - x) * p.zoom : pt[0]),
			y: panY + (cartesian ? y + (pt[1] - y) * p.zoom : pt[1]),
			r
		});
	function dot(pt, col, size = 4, item) {
		c.beginPath();
		c.arc(...pt, size, 0, Math.PI * 2);
		c.shadowBlur = 9;
		c.shadowColor = col;
		c.fillStyle = col;
		c.fill();
		c.shadowBlur = 0;
		if (item) mark(pt, item, size + 7);
	}
	const dated = (pt, t, label, col = gold, size = 4, contact) => {
		const item = { text: label + ' · ' + stamp(t), t, contact };
		dot(pt, col, size, item);
		p.list.push(item);
	};
	const focus =
		m === 2 && pinned && pinned.target < 10 ? pinned.target : selected >= 0 && selected < 10 ? selected : -1;
	const emphasis = hover7 >= 0 && hover7 < 10 ? hover7 : (pinned?.planet ?? focus);
	const emphasized = (e) =>
		hover7 >= 0
			? e.planet === hover7
			: pinned &&
				!pinned.natal &&
				e.planet === pinned.planet &&
				e.angle === pinned.angle &&
				e.target === pinned.target;
	const used = [];
	function body(pt, i, label = glyph[i], col = colors[i]) {
		const active = i === emphasis;
		dot(pt, col, active ? 7 : 4);
		const q =
			count(36, (k) => [
				pt[0] + (16 + Math.floor(k / 12) * 13) * Math.sin((k * Math.PI) / 6),
				pt[1] - (16 + Math.floor(k / 12) * 13) * Math.cos((k * Math.PI) / 6)
			]).find(
				([a, b]) =>
					a > 12 &&
					a < w - 12 &&
					b > 12 &&
					b < h - 12 &&
					used.every((u) => Math.hypot(u[0] - a, u[1] - b) > 21)
			) || pt;
		used.push(q);
		line([pt, q], col + '80');
		c.fillStyle = dark ? '#101527ed' : '#fffaf0ed';
		c.beginPath();
		c.arc(...q, 10, 0, Math.PI * 2);
		c.fill();
		text(q, label, col, active ? 22 : 17);
		const event = { i, text: names[i] + ' · ' + degrees(sky[i].lon % 30) + ' ' + zodiac(sky[i].lon) };
		mark(pt, event);
		mark(q, event);
		p.list.push(event);
	}
	const memo = (key, fn) => {
		key = p.mode + '/' + key;
		if (p.instrument11?.key !== key) p.instrument11 = { key, data: fn() };
		return p.instrument11.data;
	};
	const year = date(moment).getUTCFullYear(),
		jan = Date.UTC(year, 0, 1) / dayMs + epoch,
		dec = Date.UTC(year + 1, 0, 1) / dayMs + epoch;
	const aTime = (t) => ((t - jan) * 360) / (dec - jan) - 90 + p.roll;
	const shade = (col, k) =>
		'#' +
		[1, 3, 5]
			.map((j) =>
				clamp(Math.round(parseInt(col.slice(j, j + 2), 16) * k), 0, 255)
					.toString(16)
					.padStart(2, '0')
			)
			.join('');
	const disc = (q, s, col, shift = 0) => {
		c.beginPath();
		c.arc(q[0] - shift, q[1] - shift, s, 0, Math.PI * 2);
		c.fillStyle = col;
		c.fill();
	};
	const sphere = (q, s, col) => {
		disc(q, s, shade(col, 0.45));
		disc(q, s * 0.84, shade(col, 0.75), s * 0.13);
		disc(q, s * 0.6, col, s * 0.24);
		disc(q, s * 0.22, '#ffffffb0', s * 0.36);
	};
	const axis = (a, k, z = 0) => {
		const [u, v] = projected11(k, a + p.roll, z, clamp(p.yaw, 8, 85));
		return [x + r * u, y + r * v];
	};
	if (m === 0) {
		const tilt12 = clamp(p.yaw, 8, 85),
			lane = (i) => 0.42 + (0.5 * i) / Math.max(1, sky.length - 1),
			flat = p.tech === 'Composite' || p.tech === 'Solar arc';
		const heights = sky.map(
			(_, i) => 0.17 + Math.asinh((flat ? 0 : sw.calc_ut(p.skyAt11 ?? moment, i, 2)[1]) * 0.25) * 0.18
		);
		// Fit the whole model at zoom 1. Cancelling the roll keeps its size steady while it rotates.
		const bounds = [
			[1.2, 0],
			[1.2, -0.12],
			[0.92, Math.max(...heights)],
			[0.92, Math.min(...heights)]
		].flatMap(([k, z]) => count(36, (j) => axis(j * 10 - p.roll, k, z)));
		const xs = bounds.map((q) => q[0]),
			ys = bounds.map((q) => q[1]),
			left = Math.min(...xs),
			right = Math.max(...xs),
			top = Math.min(...ys),
			bottom = Math.max(...ys);
		const fit = Math.min(1, ((w - 44) * p.zoom) / (right - left), ((h - 52) * p.zoom) / (bottom - top)),
			midY = (top + bottom) / 2;
		const place = (a, k, z = 0) => {
			const q = axis(a, k, z);
			return [x + (q[0] - x) * fit, y + (q[1] - midY) * fit];
		};
		const loop = (k, z = 0) => count(121, (j) => place(j * 3, k, z));
		const disc = (px, py, size, col) => {
			c.beginPath();
			c.arc(px, py, size, 0, Math.PI * 2);
			c.fillStyle = col;
			c.fill();
		};

		const layers = dark
			? ['#0b1020', '#141a30', '#1d2440', '#161c33']
			: ['#cdbb9c', '#dccdb2', '#eadfca', '#f8f1e4'];
		layers.forEach((col, j) => {
			const edge = loop(1.2, -0.12 + j * 0.04);
			line(edge, col, 1, 0, true);
			line(edge, gold + (j === 3 ? 'cc' : '55'));
		});
		const named = r * fit >= 150 && tilt12 >= 20;
		for (let j = 0; j < 12; j++) {
			const a = 180 - j * 30;
			const sector = [...count(11, (k) => place(a - k * 3, 1.2)), ...count(11, (k) => place(a - 30 + k * 3, 1))];
			line(sector, (j % 2 ? blue : gold) + '24', 1, 0, true);
			line([place(a, 0.34), place(a, 1.2)], muted);
			const pt = place(a - 15, 1.1);
			used.push(pt);
			if (named) used.push([pt[0] - 22, pt[1]], [pt[0] + 22, pt[1]]);
			text(pt, named ? zodiac(j * 30 + 15) : sign[j], gold, named ? 12 : 16);
		}
		line(loop(1), gold + 'aa', 1.3);
		line(loop(0.34), muted);
		if (houses && !flat && tilt12 > 25 && r * fit > 145) {
			for (let j = 1; j <= 12; j++) {
				const l = houses.cusps[j],
					mid = l + ((houses.cusps[(j % 12) + 1] - l + 360) % 360) / 2;
				line([place(180 - l, 0.1), place(180 - l, 0.34)], gold + '77');
				text(place(180 - mid, 0.24), j, gold, 10);
			}
			for (let j = 0; j < 2; j++) text(place(180 - houses.ascmc[j], 0.36), j ? 'MC' : 'AC', ink, 11);
		}
		sky.forEach((_, i) => line(loop(lane(i)), colors[i] + (i === focus ? 'cc' : '48'), i === focus ? 1.8 : 0.8));

		const feet = sky.map((v, i) => place(180 - v.lon, lane(i))),
			pts = sky.map((v, i) => place(180 - v.lon, lane(i), heights[i]));
		pts.forEach((pt, i) => {
			disc(...feet[i], 3.5, dark ? '#00000088' : '#24233544');
			line([feet[i], pt], colors[i] + 'a8', 1.3);
			for (let j = 0; j < i; j++) {
				const a = hitAngle(Math.abs(difference(sky[i].lon, sky[j].lon)));
				if (a !== undefined && (focus < 0 || [i, j].includes(focus)))
					line([pt, pts[j]], ([90, 180].includes(a) ? rose : blue) + 'af', 1.2, 3);
			}
		});
		used.push(...pts);
		// Paint from back to front. Solid circles keep their shading in the SVG export.
		const order = pts.map((_, i) => i).sort((a, b) => feet[a][1] - feet[b][1]);
		for (const i of order) {
			const pt = pts[i],
				size = i === focus ? 10 : i < 2 ? 8.5 : 7;
			body(pt, i);
			if (used.at(-1) === pt) continue; // No free label spot: keep the glyph readable.
			disc(...pt, size, colors[i]);
			disc(...pt, size, '#080c1c70');
			disc(pt[0] - size * 0.15, pt[1] - size * 0.15, size * 0.76, colors[i]);
			disc(pt[0] - size * 0.25, pt[1] - size * 0.25, size * 0.46, '#ffffff38');
			disc(pt[0] - size * 0.32, pt[1] - size * 0.32, size * 0.18, '#ffffffb0');
		}
		p.list.sort((a, b) => a.i - b.i);
		p.detail = 'Ecliptic latitude · ' + (flat ? 'longitude projection' : stamp(moment));
	} else if (m === 1) {
		const age = (moment - birth) / 365.25;
		const point = (i, t) => {
			const k = 1 / (1 + t / 36),
				a = 180 - position(birth + t * 365.25, i).lon + p.roll;
			return polar(a, k);
		};
		for (let i = 0; i <= 100; i += 10) {
			const k = 1 / (1 + i / 36);
			ring(k, muted);
			const a = -90 + i * 2.2 + p.roll;
			dated(polar(a, k), birth + i * 365.25, 'Age ' + i, gold, 3);
			if (i % 20 === 0) text(polar(a, k + 0.072), i, gold, 11);
		}
		for (let i = 5; i < 10; i++) {
			const pts = memo('life/' + birth, () =>
				count(5, (j) => count(901, (k) => position(birth + (k * 365.25) / 9, j + 5).lon))
			)[i - 5].map((lon, k) => polar(180 - lon + p.roll, 1 / (1 + k / 324)));
			line(pts, colors[i] + (focus === i || focus < 0 ? 'cf' : '44'), focus === i ? 2.4 : 1.15, 4);
			if (age >= 0 && age <= 100) body(point(i, age), i);
		}
		text([x, y], age >= 0 && age <= 100 ? age.toFixed(1) : '0–100', ink, 15);
		p.detail = 'Birth to age 100 · select a decade';
	} else if (m === 2 || m === 5) {
		const target = focus < 0 ? 0 : focus;
		const hits = memo([year, birth, methodVersion, m, focus, JSON.stringify(orbs), natal.join(',')].join('/'), () =>
			findEvents(
				jan,
				dec,
				Array.from({ length: 7 }, (_, i) => (m === 2 && focus >= 0 ? natal[target] : natal[i])),
				position,
				[5, 6, 7, 8, 9],
				[0, 60, 90, 120, 180]
			)
				.filter((e) => m !== 2 || focus < 0 || !e.target)
				.map((e) => {
					if (m !== 2) return e;
					const j = focus < 0 ? e.target : target;
					const [start, end] = pass12(
						e.jd,
						(t) => Math.abs(Math.abs(difference(position(t, e.planet).lon, natal[j])) - e.angle),
						orbs[e.angle]
					);
					return { ...e, target: j, extended: true, start, end };
				})
		);
		if (m === 2 && !p.flat12) {
			// Loom. Azimuth follows p.roll, elevation follows p.yaw, plus a slight fixed camera roll.
			const elev = clamp(p.yaw, 14, 80) * rad,
				se = Math.sin(elev),
				ce = Math.cos(elev),
				cl = Math.cos(-0.05),
				sl = Math.sin(-0.05),
				size = Math.min(w * 0.38, (h * 0.82) / (2.4 * se + 0.95 * ce)),
				base = h * 0.54 + size * 0.47 * ce;
			const world = (lon, k, z = 0) => {
				const a = (180 - lon + p.roll) * rad;
				return [k * Math.cos(a), k * Math.sin(a), z];
			};
			// Returns screen x, screen y and depth. Larger depth is nearer.
			const view = ([u, v, z]) => {
				const s = v * se - z * ce;
				return [x + size * (u * cl - s * sl), base + size * (u * sl + s * cl), v * ce + z * se];
			};
			const at = (lon, k, z) => view(world(lon, k, z)),
				flat = (q) => [q[0], q[1]],
				tier = (i) => 0.35 + 0.13 * (i - 5);
			const paint = [],
				push = (d, draw) => paint.push({ d, draw });

			const layers = dark ? ['#0b1020', '#141a30', '#1a2039'] : ['#cdbb9c', '#dccdb2', '#f4ecdd'];
			layers.forEach((col, j) => {
				const edge = count(121, (k) => at(k * 3, 1.18, (j - 2) * 0.04));
				line(edge, col, 1, 0, true);
				line(edge, gold + (j === 2 ? 'aa' : '55'));
			});
			for (let j = 0; j < 12; j++) {
				line(
					[...count(11, (k) => at(j * 30 + k * 3, 1.18)), ...count(11, (k) => at(j * 30 + 30 - k * 3, 1))],
					(j % 2 ? blue : gold) + '24',
					1,
					0,
					true
				);
				line([at(j * 30, 0.73), at(j * 30, 1.18)], muted);
			}
			for (const k of [0.73, 1])
				line(
					count(121, (j) => at(j * 3, k)),
					k === 1 ? gold : muted
				);
			for (let j = 0; j < 12; j++) text(at(15 + 30 * j, 1.09), sign[j], gold, 14);
			for (let j = 0; j < 5; j++)
				text(
					[x + (j - 2) * w * 0.16, h * 0.07],
					glyph[j + 5] + ' ' + (w > 420 ? names[j + 5] : ''),
					colors[j + 5],
					12
				);

			// Each planet's path for the year, on its own level.
			const loomKey = [year, methodVersion].join('/');
			if (p.loom13?.key !== loomKey)
				p.loom13 = {
					key: loomKey,
					data: count(5, (j) => count(25, (k) => position(jan + ((dec - jan) * k) / 24, j + 5).lon))
				};
			p.loom13.data.forEach((track, j) => {
				const pts = track.map((lon) => at(lon, 1, tier(j + 5)));
				for (let k = 1; k < pts.length; k++)
					push((pts[k - 1][2] + pts[k][2]) / 2, () => line([pts[k - 1], pts[k]], colors[j + 5] + '90', 1.6));
			});

			for (const e of hits) {
				const col = colors[e.planet],
					active = emphasized(e),
					f = (e.jd - jan) / (dec - jan),
					top = tier(e.planet),
					a = world(natal[e.target], 0.73),
					b = world(position(e.jd, e.planet).lon, 1, top),
					dx = b[0] - a[0],
					dy = b[1] - a[1],
					len = Math.hypot(dx, dy) || 1,
					nx = -dy / len,
					ny = dx / len,
					half = active ? 0.032 : 0.016;
				// The date bows the ribbon sideways, so repeated passes stay apart.
				const point = (t) => {
					const bow = 4 * t * (1 - t) * (f - 0.5) * 0.34;
					return [a[0] + dx * t + nx * bow, a[1] + dy * t + ny * bow, top * t + 0.12 * Math.sin(Math.PI * t)];
				};
				const edges = count(19, (k) => {
					const t = k / 18,
						q = point(t),
						cw = Math.cos((t * Math.PI) / 2),
						sn = Math.sin((t * Math.PI) / 2),
						side = [nx * cw * half, ny * cw * half, sn * half],
						normal = [dy * sn - top * ny * cw, top * nx * cw - dx * sn, len * cw];
					const lit =
						Math.abs(normal[0] * -0.45 + normal[1] * 0.35 + normal[2] * 0.82) /
						(Math.hypot(...normal) || 1);
					return [view(q.map((n, j) => n - side[j])), view(q.map((n, j) => n + side[j])), 0.5 + 0.62 * lit];
				});
				const extend = (from, to) => [to[0] + (to[0] - from[0]) * 0.15, to[1] + (to[1] - from[1]) * 0.15];
				for (let k = 0; k < 18; k++) {
					const [a0, a1, light] = edges[k],
						[b0, b1] = edges[k + 1];
					push((a0[2] + a1[2] + b0[2] + b1[2]) / 4, () => {
						line([a0, a1, extend(a1, b1), extend(a0, b0)], shade(col, light), 1, 0, true);
						if (active) {
							line([a0, b0], gold, 1.4, 6);
							line([a1, b1], gold, 1.4, 6);
						}
					});
				}
				const end = view(b),
					mid = view(point(0.5));
				push(end[2] + 0.01, () => dot(flat(end), col, 2));
				push(mid[2] + 0.04, () => {
					dated(flat(mid), e.jd, describe(e), col, active ? 6 : 4, e);
					const item = p.list.at(-1);
					for (let n = 3; n < 39; n += 3) mark(view(point(n / 40)), item, 6);
				});
			}

			for (let i = 5; i < 10; i++) {
				const lon = position(moment, i).lon,
					top = at(lon, 1, tier(i)),
					foot = at(lon, 1),
					s = Math.max(5, size * 0.045);
				push((top[2] + foot[2]) / 2, () => {
					disc(foot, 3, dark ? '#00000088' : '#24233544');
					line([foot, top], colors[i] + 'a0', 1.2);
				});
				push(top[2] + 0.05, () => {
					sphere(top, s, colors[i]);
					text([top[0], top[1] - s - 9], glyph[i], colors[i], 15);
					mark(top, { t: moment, text: names[i] + ' · ' + degrees(lon % 30) + ' ' + zodiac(lon) }, s + 3);
				});
			}
			paint.sort((a, b) => a.d - b.d).forEach((q) => q.draw());
			for (const j of focus < 0 ? count(7, (n) => n) : [target]) {
				const pt = at(natal[j], 0.64);
				disc(pt, 9, dark ? '#101527d0' : '#fffaf0d0');
				line([pt, at(natal[j], 0.73)], ink + '80');
				text(pt, glyph[j], ink, 15);
			}
			p.detail = year + ' · ' + hits.length + ' contacts · natal glyph to transit · select a ribbon';
		} else if (m === 2) {
			const px = (t) => w * 0.105 + ((t - jan) / (dec - jan)) * w * 0.83,
				py = (i) => h * (0.18 + 0.163 * (i - 5));
			for (let i = 0; i < 12; i++) {
				const t = Date.UTC(year, i, 1) / dayMs + epoch;
				line(
					[
						[px(t), h * 0.1],
						[px(t), h * 0.92]
					],
					muted
				);
				if (w > 440 || i % 2 === 0) text([px(t), h * 0.06], fmt(t, { month: 'short' }), gold, 11);
			}
			for (let i = 5; i < 10; i++) {
				const cy = py(i);
				text([w * 0.055, cy], glyph[i], colors[i], 20);
				line(
					[
						[px(jan), cy],
						[px(dec), cy]
					],
					muted
				);
				for (const e of hits.filter((e) => e.planet === i)) {
					const a = px(e.jd),
						height = h * (0.037 + 0.005 * (focus < 0 ? e.target : 4));
					for (const dir of [-1, 1])
						line(
							count(41, (k) => [
								px(
									clamp(
										k < 20
											? e.jd - ((e.jd - (e.start ?? jan)) * (20 - k)) / 20
											: e.jd + (((e.end ?? dec) - e.jd) * (k - 20)) / 20,
										jan,
										dec
									)
								),
								cy + dir * height * Math.sin((k * Math.PI) / 40) ** 2
							]),
							colors[i] + 'af',
							1.4,
							3
						);
					dated(
						[a, cy],
						e.jd,
						describe(e) + (e.start && e.end ? ' · ' + (e.end - e.start).toFixed(1) + ' days in orb' : ''),
						colors[i],
						4,
						e
					);
				}
			}
			line(
				[
					[px(moment), h * 0.1],
					[px(moment), h * 0.92]
				],
				gold,
				1.7,
				6
			);
			p.detail =
				year +
				' · ' +
				hits.length +
				' exact contacts · ' +
				(focus < 0 ? 'natal Sun through Saturn' : 'natal ' + names[target]);
		} else {
			// Year ring. aTime already includes p.roll as the azimuth. Elevation follows p.yaw.
			const elev = clamp(p.yaw, 25, 85) * rad,
				se = Math.sin(elev),
				ce = Math.cos(elev),
				cl = Math.cos(-0.04),
				sl = Math.sin(-0.04),
				base = y + r * 0.1 * ce;
			// Returns screen x, screen y and depth. Larger depth is nearer.
			const at = (a, k, z = 0) => {
				const u = k * Math.cos(a * rad),
					v = k * Math.sin(a * rad),
					s = v * se - z * ce;
				return [x + r * (u * cl - s * sl), base + r * (u * sl + s * cl), v * ce + z * se];
			};
			const flat = (q) => [q[0], q[1]],
				loop = (k, z = 0) => count(121, (j) => at(j * 3, k, z));
			const paint = [],
				push = (d, draw) => paint.push({ d, draw });
			const planets = [0, 2, 3, 4, 5, 6, 7, 8, 9],
				radius = (lon) => 0.3 + (0.6 * lon) / 360,
				tier = (n) => 0.03 + 0.028 * n,
				place = (t, lon, z = 0) => at(aTime(t), radius(lon), z),
				chosen = planets.includes(emphasis) ? emphasis : -1;

			const layers = dark ? ['#0b1020', '#141a30', '#1a2039'] : ['#cdbb9c', '#dccdb2', '#f4ecdd'];
			layers.forEach((col, j) => {
				const edge = loop(1, (j - 2) * 0.03);
				line(edge, col, 1, 0, true);
				line(edge, gold + (j === 2 ? 'bb' : '55'));
			});
			line(loop(0.93), muted);
			for (let j = 0; j < 12; j++) {
				const t = Date.UTC(year, j, 1) / dayMs + epoch,
					a = aTime(t),
					pt = at(a + 15, 1.1);
				line([at(a, 0.27), at(a, 1)], muted);
				text(pt, fmt(t, { month: 'short' }), gold, r < 135 ? 10 : 12);
				mark(pt, { t, text: iso(t) });
			}
			const key = [year, methodVersion].join('/');
			if (p.trajectories12?.key !== key)
				p.trajectories12 = {
					key,
					data: planets.map((i) => {
						const runs = [[]];
						let last;
						for (let k = 0; k <= 183; k++) {
							const t = jan + ((dec - jan) * k) / 183,
								lon = position(t, i).lon;
							if (last && Math.abs(lon - last[1]) > 180) {
								// Split at 0° Aries, in either direction, at the interpolated crossing.
								const forward = lon < last[1],
									edge = forward ? 360 : 0,
									part = (edge - last[1]) / (lon + (forward ? 360 : -360) - last[1]),
									cross = last[0] + (t - last[0]) * part;
								runs.at(-1).push([cross, edge]);
								runs.push([[cross, 360 - edge]]);
							}
							last = [t, lon];
							runs.at(-1).push(last);
						}
						return runs;
					})
				};
			for (let j = 0; j <= 4; j++) {
				line(loop(radius(j * 90)), muted);
				if (j < 4) text(at(aTime(jan), radius(j * 90 + 8)), sign[j * 3], gold, 11);
			}

			// Miniature natal wheel in the hub.
			line(loop(0.25), dark ? '#0f1528' : '#fffaf0', 1, 0, true);
			line(loop(0.25), gold + 'cc', 1.2);
			line(loop(0.2), muted);
			for (let j = 0; j < 12; j++) {
				const a = 180 - j * 30 + p.roll;
				line([at(a, 0.2), at(a, 0.25)], gold + '99');
				if (r > 170) text(at(a - 15, 0.225), sign[j], gold, 9);
			}
			const seeds = natal.slice(0, 10).map((lon) => at(180 - lon + p.roll, 0.17));
			seeds.forEach((pt, i) => {
				for (let j = 0; j < i; j++) {
					const a = hitAngle(Math.abs(difference(natal[i], natal[j])));
					if (a !== undefined) line([pt, seeds[j]], ([90, 180].includes(a) ? rose : blue) + '70', 0.7);
				}
			});
			seeds.forEach((pt, i) => sphere(pt, clamp(r * 0.014, 2, 4), colors[i]));

			// The selected day stands as a thin gate across the ring.
			const day = aTime(moment);
			line([at(day, 0.25), at(day, 1)], gold, 1.8, 6);
			push(at(day, 0.63, 0.13)[2], () => {
				const gate = [at(day, 0.27), at(day, 1), at(day, 1, 0.27), at(day, 0.27, 0.27)];
				line(gate, gold + '1c', 1, 0, true);
				line([...gate, gate[0]], gold + '70', 0.8);
			});

			planets.forEach((i, n) => {
				const active = chosen < 0 || chosen === i,
					low = tier(n),
					high = low + (chosen === i ? 0.05 : 0.026);
				for (const run of p.trajectories12.data[n])
					for (let k = 0; k < run.length - 1; k += 2) {
						const [t0, l0] = run[k],
							[t1, l1] = run[Math.min(k + 2, run.length - 1)],
							a = place(t0, l0, low),
							b = place(t1, l1, low),
							u = place(t0, l0, high),
							v = place(t1, l1, high);
						// A strip facing the light from the upper left is brighter.
						const dx = v[0] - u[0],
							dy = v[1] - u[1],
							lit = Math.abs(dx * 0.8 - dy * 0.6) / (Math.hypot(dx, dy) || 1);
						push((a[2] + v[2]) / 2, () => {
							if (active) line([a, b, v, u], shade(colors[i], 0.42 + 0.45 * lit), 1, 0, true);
							line(
								[u, v],
								colors[i] + (active ? 'dd' : '38'),
								chosen === i ? 2.6 : 1.4,
								chosen === i ? 5 : 0
							);
						});
					}
			});
			for (const q of phases(jan, dec, position)) {
				const pt = at(aTime(q.jd), 0.965);
				push(pt[2], () => dated(flat(pt), q.jd, lunarNames[q.angle / 90], q.angle === 180 ? ink : blue, 2.8));
			}
			for (const e of hits) {
				const pt = place(e.jd, position(e.jd, e.planet).lon, tier(planets.indexOf(e.planet)) + 0.026);
				push(pt[2] + 0.03, () =>
					dated(flat(pt), e.jd, describe(e), colors[e.planet], emphasized(e) ? 7 : 4, e)
				);
			}

			const side = x - r * 1.17 > 97 && h >= 206,
				gap = Math.min(36, (w - 24) / planets.length);
			planets.forEach((i, n) => {
				const lon = position(moment, i).lon,
					item = { i, text: names[i] + ' · ' + degrees(lon % 30) + ' ' + zodiac(lon) },
					now = place(moment, lon, tier(n) + 0.026),
					foot = place(moment, lon),
					s = chosen === i ? 6.5 : 4.5;
				push(now[2] + 0.05, () => {
					line([foot, now], colors[i] + 'a0');
					sphere(now, s, colors[i]);
					mark(now, item, s + 6);
				});
				p.list.push(item);
				const pt = side ? [58, y + (n - 4) * 22] : [x + (n - 4) * gap, h - 13],
					half = side ? 38 : gap * 0.3,
					under = pt[1] + 9;
				push(9, () => {
					text(pt, side ? glyph[i] + ' ' + names[i] : glyph[i], colors[i], side ? 12 : 15);
					line(
						[
							[pt[0] - half, under],
							[pt[0] + half, under]
						],
						colors[i],
						chosen === i ? 3 : 1.5
					);
					for (const dx of side ? [-28, 0, 28] : [0])
						mark([pt[0] + dx, pt[1]], item, side ? 11 : Math.min(14, gap / 2));
				});
			});
			paint.sort((a, b) => a.d - b.d).forEach((q) => q.draw());
			const hub = at(0, 0);
			disc(hub, r < 135 ? 13 : 17, dark ? '#101527d8' : '#fffaf0d8');
			text(hub, year, ink, r < 135 ? 11 : 14);
			p.detail =
				year +
				' · radius shows longitude from 0° Aries outward · ' +
				hits.length +
				' outer-planet contacts · lunar quarters · natal wheel at center';
		}
	} else if (m === 3) {
		for (const k of [0.46, 0.78, 0.96, 1]) ring(k, k === 1 ? gold : muted);
		for (let j = 0; j < 90; j++) {
			const a = j * 4 - 90 + p.roll;
			line([polar(a, j % 5 ? 0.96 : 0.9), polar(a, 1)], gold + 'a6');
			if (!(j % 5)) text(polar(a, 1.09), j + '°', gold, 11);
		}
		const pts = sky.map(({ lon }, i) => polar(foldDial(lon) * 4 - 90 + p.roll, 0.52 + 0.08 * (i % 5)));
		pts.forEach((pt, i) => {
			line([pt, polar(foldDial(sky[i].lon) * 4 - 90 + p.roll, 0.95)], colors[i] + 'ab');
			for (let j = 0; j < i; j++)
				if (Math.abs(difference(sky[i].lon * 4, sky[j].lon * 4)) < 8) line([pt, pts[j]], gold, 2, 6);
		});
		used.push(...pts);
		pts.forEach((pt, i) => body(pt, i));
		p.detail = 'Fourth harmonic · highlighted within 2° of a 90° multiple';
	} else if (m === 4) {
		if (!Number.isFinite(p.other9)) {
			text([x, y], 'Add chart B in Charts to compare lives', gold);
			p.detail = 'Two birth charts needed';
		} else {
			const i = focus >= 5 ? focus : 6;
			const tracks = memo([birth, p.other9, i].join('/'), () =>
				[birth, p.other9].map((b) => count(601, (k) => position(b + (k * 365.25) / 10, i).lon))
			);
			const pts = tracks.map((track) =>
				track.map((lon, k) => [
					x + w * 0.31 * Math.cos((lon + p.roll) * rad),
					h * (0.91 - (0.82 * k) / 600) + Math.sin((lon + p.roll) * rad) * h * 0.037
				])
			);
			for (let k = 0; k <= 600; k += 10) line([pts[0][k], pts[1][k]], muted);
			for (let j = 0; j < 2; j++) line(pts[j], j ? rose : blue, 2, 7);
			for (let k = 0; k <= 600; k += 100) {
				dated(pts[0][k], birth + k * 36.525, 'Age ' + k / 10, blue);
				text([w * 0.09, h * (0.91 - (0.82 * k) / 600)], k / 10, gold);
			}
			const a = Math.round((moment - birth) / 36.525);
			if (a >= 0 && a <= 600) {
				line([pts[0][a], pts[1][a]], gold, 2);
				for (const t of pts) dot(t[a], gold, 6);
			}
			p.detail =
				names[i] +
				' · ages 0–60 · ' +
				letter10(p.person || 0) +
				' in blue · ' +
				letter10(p.person ? 0 : p.compare10 || 1) +
				' in rose';
		}
	} else if (m === 6) {
		const times = memo([birth, return9(birth, moment, position)].join('/'), () =>
			yearReturns(birth, moment, position, return9)
		);
		times.forEach((t, k) => {
			const left = w * (0.07 + k * 0.082),
				top = h * (0.83 - k * 0.085),
				width = w * 0.19,
				depth = h * 0.042;
			const shape = [
				[left, top],
				[left + width, top],
				[left + width + w * 0.04, top - depth],
				[left + w * 0.04, top - depth],
				[left, top]
			];
			line(shape, k === 4 ? gold + '70' : blue + '22', 1, 0, true);
			line(shape, k === 4 ? gold : blue, 1, 3);
			const moon = position(t, 1).lon,
				pt = [left + w * 0.028 + (width * 0.85 * moon) / 360, top - depth * 0.6];
			dated(pt, t + 0.000001, 'Sun returned · Moon in ' + zodiac(moon), k === 4 ? gold : blue);
			text(
				[Math.max(36, left - 12), top - depth - 7],
				w > 420 ? md(t) + ' ' + iso(t).slice(0, 4) : iso(t).slice(2),
				k === 4 ? gold : ink,
				11
			);
			text([left + width + w * 0.056, top], sign[Math.floor(moon / 30)], ink, 15);
		});
		p.detail = 'Solar returns · Moon longitude along each step';
	} else if (m === 7) {
		const i = focus >= 2 ? focus : 2;
		const data = memo([i, Math.floor(moment / 15)].join('/'), () => {
			const events = retroCycles(moment - 300, moment + 1150, i, position);
			return events.map(({ start, end }) => {
				const extra = (end - start) * 0.8;
				return {
					start,
					end,
					pts: unwrapTrack(
						count(181, (k) => {
							const t = start - extra + ((end - start + 2 * extra) * k) / 180;
							const q = sw.calc_ut(t, i, 2);
							return [t, q[0], q[1]];
						})
					)
				};
			});
		});
		const event = data.find((e) => e.end >= moment) ?? data.at(-1);
		if (event) {
			const { start, end, pts } = event;
			const longs = pts.map((q) => q[1]),
				lats = pts.map((q) => q[2]),
				lo = Math.min(...longs),
				hi = Math.max(...longs),
				south = Math.min(...lats),
				north = Math.max(...lats);
			const norm = (v, a, b) => (2 * (v - a)) / Math.max(1e-8, b - a) - 1,
				across = (v) => norm(v, lo, hi),
				up = (v) => norm(v, south, north),
				deep = (t) => norm(t, pts[0][0], pts.at(-1)[0]);
			// Longitude runs across, latitude up and time toward the viewer. The swing is bounded so the loop never mirrors.
			const turn = (14 + 24 * Math.sin(p.roll * rad)) * rad,
				elev = (8 + clamp(p.yaw, 0, 90) * 0.3) * rad,
				ct = Math.cos(turn),
				st = Math.sin(turn),
				ce = Math.cos(elev),
				se = Math.sin(elev),
				cl = Math.cos(-0.03),
				sl = Math.sin(-0.03),
				A = w * 0.34,
				B = h * 0.25,
				D = Math.min(w, h) * 0.27;
			const raw = (u, q, d) => {
				const a = u * A * ct + d * D * st,
					b = d * D * ct - u * A * st,
					s = b * se - q * B * ce;
				return [a * cl - s * sl, a * sl + s * cl, b * ce + q * B * se];
			};
			const box = [-1, 1].flatMap((u) => [-1, 1].flatMap((q) => [-1, 1].map((d) => raw(u, q, d)))),
				xs = box.map((q) => q[0]),
				ys = box.map((q) => q[1]),
				left = Math.min(...xs),
				right = Math.max(...xs),
				top = Math.min(...ys),
				bottom = Math.max(...ys),
				fit = Math.min(1.2, (w * 0.8) / (right - left), (h * 0.68) / (bottom - top));
			// Returns screen x, screen y and depth. Larger depth is nearer.
			const at = (u, q, d) => {
				const v = raw(u, q, d);
				return [x + (v[0] - (left + right) / 2) * fit, h * 0.51 + (v[1] - (top + bottom) / 2) * fit, v[2]];
			};
			const flat = (q) => [q[0], q[1]];
			const quad = (a, b, d0, d1) => [at(a, -1, d0), at(b, -1, d0), at(b, -1, d1), at(a, -1, d1)];

			// Floor: sign sectors, then the retrograde interval across the time axis.
			line(quad(-1, 1, -1, 1), dark ? '#141a30' : '#f4ecdd', 1, 0, true);
			for (let s = Math.floor(lo / 30); s * 30 < hi; s++) {
				const a = across(Math.max(lo, s * 30)),
					b = across(Math.min(hi, s * 30 + 30));
				line(quad(a, b, -1, 1), (s % 2 ? blue : gold) + '26', 1, 0, true);
				line([at(a, 1, -1), at(a, -1, -1), at(a, -1, 1)], gold + '88');
				if (b - a > 0.12) text(at((a + b) / 2, -1, 0.84), sign[((s % 12) + 12) % 12], gold, 16);
			}
			const shaded = quad(-1, 1, deep(start), deep(end));
			line(shaded, rose + '2c', 1, 0, true);
			line([shaded[0], shaded[1]], rose + 'a0');
			line([shaded[3], shaded[2]], rose + 'a0');
			line([...quad(-1, 1, -1, 1), at(-1, -1, -1)], muted);
			for (let j = 0; j <= 4; j++) line([at(-1, j / 2 - 1, -1), at(1, j / 2 - 1, -1)], muted);
			line([at(1, 1, -1), at(1, -1, -1)], muted);

			const col = colors[i],
				track = pts.map(([t, a, b]) => at(across(a), up(b), deep(t))),
				band = pts.map(([t, a, b]) => [-0.07, 0.07].map((o) => at(across(a), up(b), deep(t) + o))),
				foot = pts.map(([t, a]) => at(across(a), -1, deep(t))),
				paint = [];
			for (let j = 1; j < pts.length; j++) {
				const t = pts[j][0],
					back = t >= start && t <= end,
					hue = back ? rose : col,
					dx = (across(pts[j][1]) - across(pts[j - 1][1])) * A,
					dy = (up(pts[j][2]) - up(pts[j - 1][2])) * B,
					lit = Math.abs(dx * 0.9 + dy * 0.4) / (Math.hypot(dx, dy) || 1);
				if (back)
					paint.push({
						d: (track[j][2] + foot[j][2]) / 2,
						draw: () => line([track[j - 1], track[j], foot[j], foot[j - 1]], rose + '24', 1, 0, true)
					});
				paint.push({
					d: track[j][2],
					draw: () => {
						line(
							[band[j - 1][0], band[j][0], band[j][1], band[j - 1][1]],
							shade(hue, 0.48 + 0.5 * lit),
							1,
							0,
							true
						);
						line([band[j - 1][1], band[j][1]], hue, 1.8, 4);
						mark(track[j], { t, text: stamp(t) }, 7);
					}
				});
			}
			paint.sort((a, b) => a.d - b.d).forEach((q) => q.draw());

			for (const v of [lo, hi]) {
				const lon = ((v % 360) + 360) % 360;
				text(
					[clamp(at(across(v), -1, 1)[0], 57, w - 57), h * 0.94],
					degrees(lon % 30) + ' ' + zodiac(lon),
					ink,
					11
				);
			}
			for (const v of [south, north]) text([w * 0.06, at(-1, up(v), -1)[1]], v.toFixed(1) + '°', blue, 10);
			const span = (end - start).toFixed(1) + ' days';
			text([x, h * 0.045], names[i] + ' · ecliptic latitude ↑ · time toward you', ink, 12);
			text([x, h * 0.045 + 16], 'Retrograde for ' + span, rose, 11);

			let previous;
			for (const [t, label] of [
				[start, 'Retrograde'],
				[end, 'Direct']
			]) {
				const q = sw.calc_ut(t, i, 2),
					u = across(q[0] + 360 * Math.round((pts[90][1] - q[0]) / 360)),
					pt = at(u, up(q[1]), deep(t)),
					title = 'Turns ' + label.toLowerCase();
				line([pt, at(u, -1, deep(t))], gold + 'b0', 1.2);
				dated(flat(pt), t, title + ' · ' + degrees(q[0] % 30) + ' ' + zodiac(q[0]), gold, 6);
				const tx = clamp(pt[0], 64, w - 64);
				let dy = pt[1] > y ? -1 : 1;
				// Two stations close together take opposite sides.
				if (previous && Math.abs(tx - previous[0]) < 100 && Math.abs(pt[1] + dy * 26 - previous[1]) < 34)
					dy = -dy;
				previous = [tx, pt[1] + dy * 26];
				text([tx, pt[1] + dy * 19], title, gold, 11);
				text([tx, pt[1] + dy * 34], md(t) + ' · ' + degrees(q[0] % 30), ink, 11);
			}
			const now = pts.findIndex((q) => q[0] >= moment);
			if (now > 0) dot(flat(track[now]), ink, 5);
			p.detail =
				names[i] + ' · ' + iso(start) + ' – ' + iso(end) + ' · ' + span + ' · longitude × latitude × time';
		} else p.detail = 'No reversal found';
	} else if (m === 8) {
		const planets = [2, 3, -1, 4, 5, 6, 7, 8, 9];
		const tilt = Math.sin(clamp(p.yaw, 15, 85) * rad);
		dot([x, y], gold, 10, { i: 0, text: 'Sun' });
		for (const i of planets) {
			const v = sw.calc_ut(moment, i < 0 ? 0 : i, i < 0 ? 2 : 10),
				lon = v[0] + (i < 0 ? 180 : 0),
				k = 0.11 + Math.log1p(v[2]) * 0.24;
			ring(k, muted, tilt);
			const pt = polar(180 - lon + p.roll, k, tilt);
			if (i === -1) {
				dot(pt, blue, 6);
				text([pt[0], pt[1] - 15], '⊕', blue, 17);
			} else {
				body(pt, i);
				p.list.at(-1).text = names[i] + ' · ' + v[2].toFixed(3) + ' AU from Sun';
				p.hits[0].text = p.hits[1].text = p.list.at(-1).text;
			}
		}
		p.detail = 'Sun-centered · logarithmic distance · tilt vertically';
	} else {
		const track = memo(Math.floor(moment - 0.5), () => solarTrack(sw, Math.floor(moment - 0.5) + 0.5));
		const q = track && sw.sol_eclipse_where(track.peak, 2);
		const home = chartData.lat !== '' && chartData.lng !== '';
		const key = [track?.peak, chartData.lng, chartData.lat].join('/');
		if (p.local12?.key !== key)
			p.local12 = { key, data: track && home ? local12(sw, track.peak, chartData.lng, chartData.lat) : null };
		const obs = p.local12.data;
		p.visibility12 = !home
			? 'Add chart coordinates to check visibility.'
			: !obs
				? 'Visibility unavailable'
				: obs.visible
					? obs.type +
						' at chart location · ' +
						(obs.coverage * 100).toFixed(1) +
						'% obscured · ' +
						stamp(obs.peak)
					: 'Outside the visible region at chart location';
		const scale = Math.min(w * 0.9, h * 1.65) * p.zoom;
		const center = (q?.geopos[0] ?? 0) - p.roll,
			pitch = clamp((q?.geopos[1] ?? 0) + (p.yaw - 32) * 2, -90, 90) * rad;
		const project = (a, b) => {
			const d = (a - center) * rad,
				v = b * rad,
				u = Math.cos(v) * Math.cos(d);
			const depth = Math.sin(v) * Math.sin(pitch) + u * Math.cos(pitch);
			return [
				x + r * Math.cos(v) * Math.sin(d),
				y - r * (Math.sin(v) * Math.cos(pitch) - u * Math.sin(pitch)),
				depth
			];
		};
		const globe = (a, b) => {
			const [X, Y, z] = project(a, b);
			return z < 0 ? null : [X, Y];
		};
		function path13(points, col, thick = 0.7, glow = 0) {
			let run = [];
			for (const pt of [...points, null]) {
				if (pt) run.push(pt);
				else {
					if (run.length > 1) line(run, col, thick, glow);
					run = [];
				}
			}
		}
		const map = p.flat12 ? (lon, lat) => [x + (scale * lon) / 360, y - (scale * lat) / 360] : globe;
		if (!p.flat12) {
			ring(1, blue);
			for (let a = -180; a < 180; a += 30)
				path13(
					count(91, (j) => map(a, j * 2 - 90)),
					muted,
					0.6
				);
			for (let b = -60; b <= 60; b += 30)
				path13(
					count(181, (j) => map(center - 180 + j * 2, b)),
					muted,
					0.6
				);
			for (const poly of land11) {
				const pts = poly.map(([a, b]) => map(a, b));
				if (pts.every(Boolean)) line(pts, blue + '48', 1, 0, true);
				else {
					for (let j = 1; j < pts.length; j++)
						if (pts[j] && pts[j - 1]) line([pts[j - 1], pts[j]], blue + '88');
				}
			}
		} else {
			for (let v = -180; v <= 180; v += 30) line([map(v, -90), map(v, 90)], muted, 0.6);
			for (let v = -90; v <= 90; v += 30) line([map(-180, v), map(180, v)], muted, 0.6);
			for (const polygon of land11)
				line(
					polygon.map(([a, b]) => map(a, b)),
					blue + '43',
					1,
					0,
					true
				);
		}
		if (home) {
			const pt = map(+chartData.lng, +chartData.lat);
			if (pt) {
				dot(pt, ink, 4);
				text([pt[0], pt[1] - 14], 'Chart', ink, 11);
			}
		}
		if (track) {
			for (const path of track.paths) {
				path13(
					path.map(([, a, b]) => map(a, b)),
					gold,
					2.4,
					7
				);
				path.forEach(([t, a, b], i) => {
					if (i % 10 === 0 && map(a, b))
						dated(map(a, b), t, 'Center · ' + b.toFixed(1) + '°, ' + a.toFixed(1) + '°', gold, 2.5);
				});
			}
			if (p.track13 !== track || p.time13 !== moment) {
				p.track13 = track;
				p.time13 = moment;
				p.path13 = track.paths.flat();
				const t = Math.abs(moment - track.peak) < 0.12 ? moment : track.peak;
				p.index13 = p.path13.reduce(
					(idx, v, i, arr) => (Math.abs(v[0] - t) < Math.abs(arr[idx][0] - t) ? i : idx),
					0
				);
			}
			if (home) {
				const distance = Math.min(
					...p.path13.map(([, a, b]) => distance13(a, b, +chartData.lng, +chartData.lat))
				);
				p.visibility12 += ' · ≈' + Math.round(distance).toLocaleString('en') + ' km to sampled center line';
			}
			const sample = p.path13[p.index13];
			if (p.shadow12?.at !== sample[0]) p.shadow12 = { at: sample[0], points: footprint12(sw, sample) };
			const outline = p.shadow12.points;
			if (p.flat12) {
				for (const part of split13(outline)) {
					const pts = part.map((v) => map(...v));
					line(pts, rose + '32', 1, 0, true);
					line(pts, rose, 1.2);
				}
			} else {
				// Tessellate along radial bearings so the visible portion survives limb crossings.
				const spherical = ([a, b]) => [
					Math.cos(a * rad) * Math.cos(b * rad),
					Math.sin(a * rad) * Math.cos(b * rad),
					Math.sin(b * rad)
				];
				const origin = spherical(sample.slice(1));
				let inner = outline.map(() => project(sample[1], sample[2]));
				const vectors = outline.map(spherical);
				for (let step = 1; step <= 8; step++) {
					const outer = vectors.map((vec) => {
						const [u, v, z] = vec.map((n, i) => origin[i] + ((n - origin[i]) * step) / 8);
						return project(Math.atan2(v, u) / rad, Math.atan2(z, Math.hypot(u, v)) / rad);
					});
					for (let i = 1; i < outer.length; i++) {
						const pts = clip13([inner[i - 1], inner[i], outer[i], outer[i - 1]], 2, 0);
						if (pts.length > 2) line(pts, rose + '31', 1, 0, true);
					}
					inner = outer;
				}
				path13(
					outline.map((pt) => map(...pt)),
					rose,
					1.4,
					3
				);
			}
			text([x, 12], 'Penumbra · ' + stamp(sample[0]), ink, 11);
			const shadow = map(sample[1], sample[2]);
			if (shadow) {
				dot(shadow, rose + '47', 14);
				dot(shadow, gold, 5);
				dot(shadow, ink, 2);
			}
			for (const [v, label] of [
				[p.path13[0], 'Start'],
				[p.path13.at(-1), 'End']
			]) {
				const pt = map(v[1], v[2]);
				if (pt && w > 400) text([pt[0], pt[1] + 14], label, gold, 10);
			}
			if (map(q.geopos[0], q.geopos[1]))
				dated(map(q.geopos[0], q.geopos[1]), track.peak, 'Greatest eclipse', rose, 6);
			else p.list.push({ t: track.peak, text: 'Greatest eclipse · ' + stamp(track.peak) });
			if (obs?.visible) p.list.unshift({ t: obs.peak, text: 'Local maximum · ' + stamp(obs.peak) });
			p.detail = (p.flat12 ? 'Map' : 'Globe') + ' · ' + stamp(track.peak) + ' · ' + p.visibility12;
		} else {
			p.path13 = null;
			p.detail = 'No central track available';
		}
	}
	if (p.mode === 27) p.list.unshift({ i: 0, text: 'Sun · center' });
	p.list.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
	p.caption.textContent = p.detail;
}

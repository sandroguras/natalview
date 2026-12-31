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
	'Rows track moving planets against natal Sun through Saturn for a year. Select a natal point to isolate it. Each thread peaks at an exact aspect. Its width is decorative. Select an intersection for its UTC time.',
	'The four quadrants fold onto 90°. Close points can mark conjunctions, squares or oppositions. Select a glyph to compare it with the other positions.',
	'The two strands trace the same planet at equal ages for two charts. Crossbars connect equal ages. Select a decade marker to visit that age in the first chart.',
	'Gold tracks the selected day. The rings mark lunar phases and exact outer-planet contacts to natal positions in this UTC year.',
	'Each step represents a solar return at the original solar longitude. The glyph follows the Moon at each return. Select a step to visit that year.',
	'The apparent path in ecliptic longitude and latitude reverses between the two stations. Select a station or a point on the arc.',
	'Heliocentric positions use a compressed distance scale. The orbital guides show the current distance of each planet, not a forecast of its path.',
	'The line follows the central solar shadow on a simplified world map. Select a point to see the time. Local visibility also depends on distance from the center line.'
];
export function scene11(
	p,
	c,
	w,
	h,
	sky,
	colors,
	{
		aspectNames,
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
				: Math.min(w * 0.415, h * 0.397)) * p.zoom;
	const ink = dark ? '#f6f0e6' : '#242335',
		gold = dark ? '#edc487' : '#8a551d',
		blue = dark ? '#8fd7f1' : '#26638a',
		muted = ink + '42',
		rose = dark ? '#ef9fbc' : '#ad3860';
	const cartesian = [2, 4, 6, 7].includes(m);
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
			x: cartesian ? x + (pt[0] - x) * p.zoom : pt[0],
			y: cartesian ? y + (pt[1] - y) * p.zoom : pt[1],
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
	const dated = (pt, t, label, col = gold, size = 4) => {
		const item = { text: label + ' · ' + stamp(t), t };
		dot(pt, col, size, item);
		p.list.push(item);
	};
	const focus = selected >= 0 && selected < 10 ? selected : -1;
	const used = [];
	function body(pt, i, label = glyph[i], col = colors[i]) {
		const active = i === focus;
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
	const calendar = () => {
		ring(1, gold + 'bb');
		ring(0.93);
		for (let j = 0; j < 12; j++) {
			const t = Date.UTC(year, j, 1) / dayMs + epoch,
				a = aTime(t);
			line([polar(a, 0.27), polar(a, 1)], muted);
			text(polar(a + 15, 1.09), fmt(t, { month: 'short' }), gold, r < 135 ? 10 : 12);
			mark(polar(a + 15, 1.09), { t, text: iso(t) });
		}
		line([polar(aTime(moment), 0.25), polar(aTime(moment), 1)], gold, 1.8, 6);
	};
	const axis = (a, k, z = 0) => {
		const [u, v] = projected11(k, a + p.roll, z, clamp(p.yaw, 8, 85));
		return [x + r * u, y + r * v];
	};
	if (m === 0) {
		for (const k of [0.38, 0.75, 1, 1.12]) ring(k, k === 1 ? gold : muted, Math.sin(clamp(p.yaw, 8, 85) * rad));
		for (let j = 0; j < 12; j++) {
			const a = 180 - j * 30;
			line([axis(a, 0.38), axis(a, 1.12)], muted);
			used.push(axis(a - 15, 1.06));
			text(axis(a - 15, 1.06), sign[j], gold, 16);
		}
		const pts = sky.map((v, i) =>
			axis(
				180 - v.lon,
				0.7 + (i % 3) * 0.07,
				0.17 +
					Math.asinh(
						(p.tech === 'Composite' || p.tech === 'Solar arc'
							? 0
							: sw.calc_ut(p.skyAt11 ?? moment, i, 2)[1]) * 0.25
					) *
						0.18
			)
		);
		pts.forEach((pt, i) => {
			line([axis(180 - sky[i].lon, 0.7 + (i % 3) * 0.07), pt], colors[i] + 'a8', 1.3);
			for (let j = 0; j < i; j++) {
				const a = hitAngle(Math.abs(difference(sky[i].lon, sky[j].lon)));
				if (a !== undefined && (focus < 0 || [i, j].includes(focus)))
					line([pt, pts[j]], ([90, 180].includes(a) ? rose : blue) + 'af', 1.2, 3);
			}
		});
		used.push(...pts);
		pts.forEach((pt, i) => body(pt, i));
		p.detail =
			'Ecliptic latitude · ' +
			(p.tech === 'Composite' || p.tech === 'Solar arc' ? 'longitude projection' : stamp(moment));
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
		const hits = memo([year, birth, methodVersion, m, target, natal.join(',')].join('/'), () =>
			findEvents(
				jan,
				dec,
				Array.from({ length: 7 }, (_, i) => (m === 2 && focus >= 0 ? natal[target] : natal[i])),
				position,
				[5, 6, 7, 8, 9],
				[0, 60, 90, 120, 180]
			).filter((e) => m !== 2 || focus < 0 || !e.target)
		);
		if (m === 2) {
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
								a + ((k - 20) * w) / 520,
								cy + dir * height * Math.sin((k * Math.PI) / 40) ** 2
							]),
							colors[i] + 'af',
							1.4,
							3
						);
					dated(
						[a, cy],
						e.jd,
						names[i] + ' ' + aspectNames[e.angle] + ' ' + names[focus < 0 ? e.target : target],
						colors[i]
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
			calendar();
			for (let i = 0; i < 5; i++) ring(0.37 + i * 0.107);
			for (const q of phases(jan, dec, position))
				dated(polar(aTime(q.jd), 0.88), q.jd, lunarNames[q.angle / 90], q.angle === 180 ? ink : blue, 2.8);
			for (const e of hits)
				dated(polar(aTime(e.jd), 0.37 + 0.107 * (e.planet - 5)), e.jd, describe(e), colors[e.planet], 4);
			text([x, y], year, ink, 18);
			p.detail = year + ' · ' + hits.length + ' outer-planet contacts · lunar quarters';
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
			const mapper = (k, margin, len) => {
				const vs = pts.map((p) => p[k]),
					a = Math.min(...vs),
					b = Math.max(...vs);
				return (z) => margin + (len * (z - a)) / Math.max(1e-8, b - a);
			};
			const px = mapper(1, w * 0.13, w * 0.74),
				py = mapper(2, h * 0.8, -h * 0.6);
			const track = pts.map(([, a, b]) => [px(a), py(b)]);
			for (let j = 0; j <= 6; j++)
				line(
					[
						[w * 0.1, h * (0.2 + j * 0.1)],
						[w * 0.9, h * (0.2 + j * 0.1)]
					],
					muted
				);
			for (let j = 1; j < pts.length; j++) {
				const t = pts[j][0];
				line([track[j - 1], track[j]], t >= start && t <= end ? rose : colors[i], 2.6, 5);
				mark(track[j], { t, text: stamp(t) }, 7);
			}
			for (const [t, label] of [
				[start, 'Retrograde'],
				[end, 'Direct']
			]) {
				const idx = pts.findIndex((q) => q[0] >= t),
					pt = track[idx];
				dated(pt, t, label, gold, 6);
				text([pt[0], pt[1] - 19], md(t), gold);
			}
			const now = pts.findIndex((q) => q[0] >= moment);
			if (now > 0) dot(track[now], ink, 5);
			p.detail = names[i] + ' · ' + iso(start) + ' – ' + iso(end) + ' · longitude × latitude';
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
		const scale = Math.min(w * 0.9, h * 1.65) * p.zoom;
		const map = (lon, lat) => [x + (scale * lon) / 360, y - (scale * lat) / 360];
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
		if (track) {
			for (const path of track.paths) {
				line(
					path.map(([, a, b]) => map(a, b)),
					gold,
					2.4,
					7
				);
				path.forEach(([t, a, b], i) => {
					if (i % 10 === 0)
						dated(map(a, b), t, 'Center · ' + b.toFixed(1) + '°, ' + a.toFixed(1) + '°', gold, 2.5);
				});
			}
			const q = sw.sol_eclipse_where(track.peak, 2);
			dated(map(q.geopos[0], q.geopos[1]), track.peak, 'Greatest eclipse', rose, 6);
			p.detail = 'Central solar eclipse · ' + stamp(track.peak) + ' · Natural Earth';
		} else p.detail = 'No central track available';
	}
	if (p.mode === 27) p.list.unshift({ i: 0, text: 'Sun · center' });
	p.list.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
	p.caption.textContent = p.detail;
}

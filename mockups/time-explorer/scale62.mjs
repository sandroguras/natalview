// scale62.mjs
// NatalView V62: deterministic Canvas2D pointillist renderer for ten scales of nature.
export const STAGES62 = Object.freeze([
	'universe',
	'galaxy',
	'solar-system',
	'sun',
	'earth',
	'human',
	'cell',
	'dna',
	'atom',
	'nucleus'
]);

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const CAMERA = 4;
const FIT = Math.sqrt(1 - 1 / CAMERA ** 2); // The unit sphere's outline lands exactly on the view radius.
const ZOOM = 6;
const LIGHT = [-0.45, 0.42, 0.788];
const [GOLD, AMBER, RED, ROSE, BLUE, ICE, WHITE, GREEN, VIOLET, DIM] = Array(10).keys();

const THEMES = {
	dark: {
		sky: ['#101d3e', '#0a1430', '#040817'],
		rim: [226, 188, 108],
		star: [244, 220, 168],
		gain: 1,
		mode: 'lighter',
		colors: [
			[244, 200, 112],
			[240, 152, 62],
			[226, 78, 56],
			[240, 134, 150],
			[84, 146, 236],
			[164, 212, 250],
			[255, 244, 220],
			[122, 198, 138],
			[168, 138, 236],
			[120, 132, 168]
		],
		bodies: { sun: ['#ffd98a', '#d9702a', '#5c1a12'], earth: ['#1d4a86', '#0d2450', '#040a1c'] }
	},
	light: {
		sky: ['#fffdf6', '#f8f1e1', '#ecdfc6'],
		rim: [158, 112, 48],
		star: [164, 122, 62],
		gain: 1.15,
		mode: 'source-over',
		colors: [
			[168, 116, 34],
			[178, 92, 28],
			[164, 48, 34],
			[176, 74, 88],
			[42, 88, 154],
			[74, 126, 164],
			[112, 80, 42],
			[62, 116, 72],
			[104, 76, 156],
			[138, 122, 98]
		],
		bodies: { sun: ['#fff0c4', '#eeb566', '#cd7c40'], earth: ['#e4eef2', '#bdd2de', '#8ba8ba'] }
	}
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finite = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
const mix = (a, b, t) => a + (b - a) * t;
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(3)})`;
const smooth = (a, b, x) => {
	const t = clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};

function random(seed) {
	let n = seed >>> 0;
	return () => {
		n = (n + 0x6d2b79f5) >>> 0;
		let t = Math.imul(n ^ (n >>> 15), 1 | n);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const gauss = (rng) => (rng() + rng() + rng() + rng() + rng() + rng() - 3) * 1.414;

function direction(rng) {
	const y = rng() * 2 - 1;
	const a = rng() * TAU;
	const r = Math.sqrt(1 - y * y);
	return [Math.cos(a) * r, y, Math.sin(a) * r];
}

function fibonacci(i, n) {
	const y = 1 - (2 * (i + 0.5)) / n;
	const a = i * 2.399963229728653;
	const r = Math.sqrt(1 - y * y);
	return [Math.cos(a) * r, y, Math.sin(a) * r];
}

export function layout62(width, height) {
	const size = Math.max(0, Math.min(width, height));
	return { cx: width / 2, cy: height / 2, radius: size * 0.45 };
}

export function view62(roll, tilt, radius, cx = 0, cy = 0) {
	const r = finite(roll) * RAD;
	const t = finite(tilt) * RAD;
	return { cr: Math.cos(r), sr: Math.sin(r), ct: Math.cos(t), st: Math.sin(t), radius, cx, cy };
}

// Roll spins around the scene's vertical axis. Positive tilt looks down from above.
export function project62(p, view) {
	const vx = p.x * view.cr + p.z * view.sr;
	const depth = p.z * view.cr - p.x * view.sr;
	const vy = p.y * view.ct - depth * view.st;
	const z = p.y * view.st + depth * view.ct;
	const k = (CAMERA / (CAMERA - z)) * FIT;
	return { x: view.cx + vx * k * view.radius, y: view.cy - vy * k * view.radius, z, k, vx, vy };
}

export function blend62(index, phase) {
	const p = clamp(finite(phase), 0, 1);
	if (index >= STAGES62.length - 1) return { current: { zoom: 1 + 0.35 * p, alpha: 1 }, next: null };
	return {
		current: { zoom: ZOOM ** p, alpha: 1 - smooth(0.4, 0.98, p) },
		next: p > 0 ? { zoom: ZOOM ** (p - 1), alpha: smooth(0.08, 0.8, p) } : null
	};
}

const LAND = [
	[
		-168, 66, -140, 70, -95, 72, -80, 63, -64, 60, -56, 52, -66, 44, -76, 35, -81, 26, -90, 30, -97, 26, -95, 18,
		-83, 9, -92, 15, -105, 20, -115, 30, -124, 40, -130, 54, -150, 60, -165, 60
	],
	[-78, 8, -62, 10, -50, 0, -35, -7, -40, -22, -55, -35, -65, -42, -68, -55, -75, -50, -71, -30, -71, -18, -81, -5],
	[
		-16, 15, -10, 30, -5, 36, 10, 37, 20, 32, 32, 31, 43, 11, 51, 11, 40, -3, 40, -16, 32, -28, 19, -35, 12, -17, 9,
		3, -8, 5
	],
	[
		-10, 37, -9, 43, -1, 46, 5, 53, 10, 57, 5, 60, 15, 69, 28, 71, 45, 67, 70, 73, 105, 77, 140, 73, 180, 68, 163,
		60, 157, 52, 142, 58, 135, 45, 127, 37, 121, 30, 108, 20, 109, 12, 104, 10, 103, 2, 99, 8, 98, 15, 90, 22, 80,
		9, 73, 20, 66, 25, 57, 26, 49, 30, 51, 25, 59, 22, 45, 13, 35, 29, 36, 36, 27, 37, 22, 38, 18, 41, 12, 44, 3,
		42, -1, 37
	],
	[114, -22, 130, -12, 136, -12, 142, -11, 153, -26, 147, -38, 138, -35, 130, -32, 115, -34],
	[-55, 70, -60, 76, -35, 83, -20, 76, -25, 70, -43, 60],
	[109, 1, 117, 7, 118, -3, 110, -3],
	[95, 5, 106, -3, 105, -6],
	[131, -1, 141, -3, 150, -10, 138, -8],
	[131, 32, 141, 36, 144, 44, 139, 39],
	[-5, 50, 1, 52, -3, 58, -6, 56],
	[44, -24, 49, -13, 50, -16, 47, -25]
];

export function land62(lat, lon) {
	if (lat < -70) return true;
	return LAND.some((ring) => {
		let inside = false;
		for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
			const [ax, ay, bx, by] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
			if (ay > lat !== by > lat && lon < ((bx - ax) * (lat - ay)) / (by - ay) + ax) inside = !inside;
		}
		return inside;
	});
}

function add(s, x, y, z, size, c, a) {
	const f = 1 / Math.max(1, Math.hypot(x, y, z));
	s.points.push({ x: x * f, y: y * f, z: z * f, s: size, c, a, q: s.rng() });
}

function line(s, path, c, a, w = 0.6) {
	s.lines.push({ path: path.map(([x, y, z]) => ({ x, y, z })), c, a, w });
}

const glow = (s, x, y, z, r, c, a) => s.glows.push({ x, y, z, r, c, a });

function ball(s, [x, y, z], [rx, ry, rz], n, size, c, a) {
	for (let i = 0; i < n; i++) {
		const d = fibonacci(i, n);
		add(s, x + d[0] * rx, y + d[1] * ry, z + d[2] * rz, size * mix(0.75, 1.25, s.rng()), c, a);
	}
}

// Dots on a tapered tube with rounded ends.
function capsule(s, a, b, ra, rb, n, size, c, alpha) {
	const axis = b.map((v, i) => v - a[i]);
	const length = Math.hypot(...axis) || 1;
	for (let i = 0; i < n; i++) {
		const t = s.rng() * 1.2 - 0.1;
		const u = clamp(t, 0, 1);
		let d = direction(s.rng);
		if (t === u) {
			const along = d.reduce((sum, v, k) => sum + (v * axis[k]) / length, 0);
			d = d.map((v, k) => v - (along * axis[k]) / length);
			const m = Math.hypot(...d) || 1;
			d = d.map((v) => v / m);
		}
		const r = mix(ra, rb, u);
		const p = d.map((v, k) => a[k] + axis[k] * u + v * r);
		add(s, ...p, size * mix(0.7, 1.3, s.rng()), s.rng() < 0.12 ? WHITE : c, alpha);
	}
}

const BUILDERS = [
	function universe(s) {
		const { rng } = s;
		const nodes = Array.from({ length: 96 }, () => {
			const r = 0.95 * Math.cbrt(rng());
			return direction(rng).map((v) => v * r);
		});
		const used = new Set();
		nodes.forEach((a, i) => {
			const near = nodes
				.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j])
				.sort((m, n) => m[0] - n[0]);
			for (const [length, j] of near.slice(1, 4)) {
				const key = Math.min(i, j) * 1000 + Math.max(i, j);
				if (used.has(key)) continue;
				used.add(key);
				const b = nodes[j];
				const bend = direction(rng).map((v) => v * length * 0.16);
				const at = (t) => a.map((v, k) => mix(v, b[k], t) + bend[k] * Math.sin(Math.PI * t));
				line(
					s,
					Array.from({ length: 9 }, (_, n) => at(n / 8)),
					RED,
					0.13
				);
				const count = Math.round(7 + length * 38);
				for (let n = 0; n < count; n++) {
					const t = rng();
					const p = at(t).map((v) => v + gauss(rng) * 0.011);
					const hot = Math.abs(t - 0.5) * 2;
					add(s, ...p, mix(0.6, 1.25, rng()), rng() < hot * 0.65 ? GOLD : rng() < 0.45 ? AMBER : RED, 0.72);
				}
			}
			for (let n = 0; n < 11; n++) {
				add(s, ...a.map((v) => v + gauss(rng) * 0.02), mix(0.7, 1.4, rng()), n % 3 ? GOLD : WHITE, 0.85);
			}
			if (i % 4 === 0) add(s, ...a, 2.3, WHITE, 0.9);
		});
		for (let i = 0; i < 800; i++) add(s, ...fibonacci(i, 800), 0.7, i % 3 ? RED : AMBER, 0.32);
		glow(s, 0, 0, 0, 0.9, RED, 0.17);
	},
	function galaxy(s) {
		const { rng } = s;
		s.lean = 50;
		for (let i = 0; i < 2900; i++) {
			const r = 0.12 + 0.84 * rng() ** 0.8;
			const arm = i % 4;
			const major = arm % 2 === 0;
			const a = Math.log(r / 0.1) / 0.34 + (arm * TAU) / 4 + gauss(rng) * (major ? 0.14 : 0.2);
			const c = rng() < 0.3 ? ICE : rng() < 0.45 ? BLUE : rng() < 0.75 ? GOLD : WHITE;
			const y = gauss(rng) * 0.013;
			add(
				s,
				Math.cos(a) * r,
				y,
				Math.sin(a) * r,
				mix(0.55, 1.3, rng()),
				c,
				(major ? 0.85 : 0.55) * mix(1, 0.6, r)
			);
			if (i % 32 === 0) add(s, Math.cos(a) * r, y, Math.sin(a) * r, 1.9, i % 64 ? ICE : ROSE, 0.7);
		}
		for (let i = 0; i < 800; i++) {
			const r = Math.abs(gauss(rng)) * 0.11;
			const d = direction(rng);
			add(s, d[0] * r * 1.5, d[1] * r * 0.7, d[2] * r, mix(0.6, 1.2, rng()), i % 4 ? GOLD : WHITE, 0.75);
		}
		for (let i = 0; i < 700; i++) {
			const r = Math.sqrt(rng()) * 0.97;
			const a = rng() * TAU;
			add(s, Math.cos(a) * r, gauss(rng) * 0.02, Math.sin(a) * r, 0.65, i % 2 ? AMBER : DIM, 0.4);
		}
		glow(s, 0, 0, 0, 0.42, GOLD, 0.5);
		glow(s, 0, 0, 0, 0.95, BLUE, 0.12);
	},
	function solarSystem(s) {
		const { rng } = s;
		s.lean = 56;
		const planets = [
			[0.15, 0.011, DIM, 0.7],
			[0.21, 0.018, GOLD, 2.5],
			[0.28, 0.019, BLUE, 4.2],
			[0.35, 0.015, RED, 5.6],
			[0.51, 0.046, AMBER, 1.1],
			[0.65, 0.037, GOLD, 3.5],
			[0.78, 0.027, ICE, 5.2],
			[0.89, 0.026, BLUE, 0.2]
		];
		planets.forEach(([r, size, c, angle], index) => {
			const ring = Array.from({ length: 121 }, (_, i) => {
				const a = (i / 120) * TAU;
				return [Math.cos(a) * r, 0, Math.sin(a) * r];
			});
			line(s, ring, GOLD, 0.34);
			const p = [Math.cos(angle) * r, 0, Math.sin(angle) * r];
			ball(s, p, [size, size, size], Math.round(40 + size * 3200), 0.9, c, 0.95);
			glow(s, ...p, size * 2.6, c, 0.5);
			for (let i = 0; i < 70; i++) {
				const a = angle - rng() ** 1.6 * 1.1;
				add(s, Math.cos(a) * r, 0, Math.sin(a) * r, 0.75, c, 0.55);
			}
			if (index === 5) {
				for (let i = 0; i < 260; i++) {
					const a = rng() * TAU;
					const q = mix(0.05, 0.082, rng());
					add(
						s,
						p[0] + Math.cos(a) * q,
						Math.sin(a) * q * 0.4,
						p[2] + Math.sin(a) * q * 0.9,
						0.65,
						WHITE,
						0.7
					);
				}
			}
		});
		for (let i = 0; i < 1200; i++) {
			const belt = i < 750;
			const r = belt ? 0.425 + gauss(rng) * 0.017 : 0.965 + gauss(rng) * 0.014;
			const a = rng() * TAU;
			add(s, Math.cos(a) * r, gauss(rng) * 0.007, Math.sin(a) * r, 0.7, belt ? AMBER : DIM, 0.5);
		}
		ball(s, [0, 0, 0], [0.066, 0.066, 0.066], 380, 1, GOLD, 0.95);
		glow(s, 0, 0, 0, 0.1, WHITE, 0.95);
		glow(s, 0, 0, 0, 0.36, AMBER, 0.45);
	},
	function sun(s) {
		const { rng } = s;
		s.body = { r: 0.79, kind: 'sun', lit: false };
		const spots = [
			[0.35, 0.3, 0.89],
			[-0.55, -0.28, 0.79],
			[0.7, 0.25, -0.67],
			[-0.3, 0.35, -0.89]
		];
		for (let i = 0; i < 3400; i++) {
			const [x, y, z] = fibonacci(i, 3400);
			const n = Math.sin(9 * x + 5 * Math.sin(4 * y)) + Math.sin(11 * y - 6 * z) + Math.sin(13 * z + 7 * x);
			const spot = Math.max(...spots.map((p) => p[0] * x + p[1] * y + p[2] * z)) > 0.988;
			const c = spot ? RED : n > 1 ? WHITE : n > -0.2 ? GOLD : n > -1.2 ? AMBER : RED;
			add(s, x * 0.795, y * 0.795, z * 0.795, mix(0.8, 1.45, rng()), c, spot ? 0.3 : 0.78);
		}
		for (let i = 0; i < 1000; i++) {
			const d = direction(rng);
			const streamer = 0.5 + 0.5 * Math.sin(7 * Math.atan2(d[1], d[0]) + 3 * d[2]);
			const r = 0.805 + 0.19 * rng() ** 2 * mix(0.4, 1, streamer);
			add(s, ...d.map((v) => v * r), 0.8, i % 3 ? AMBER : GOLD, 0.6 * (1.05 - r) * 4);
		}
		for (let i = 0; i < 9; i++) {
			const a = (i / 9) * TAU + rng() * 0.4;
			const span = mix(0.1, 0.2, rng());
			const height = mix(0.07, 0.17, rng());
			const arc = Array.from({ length: 25 }, (_, n) => {
				const t = n / 24;
				const r = 0.79 + height * Math.sin(Math.PI * t);
				const q = a + (t - 0.5) * span * 2;
				return [Math.cos(q) * r, Math.sin(q) * r, 0.05 * Math.sin(TAU * t)];
			});
			line(s, arc, RED, 0.65, 0.9);
			arc.forEach((p) => add(s, ...p, 1.1, AMBER, 0.8));
		}
		glow(s, 0, 0, 0, 1.02, AMBER, 0.6);
	},
	function earth(s) {
		const { rng } = s;
		s.lean = 12;
		s.body = { r: 0.85, kind: 'earth', lit: true };
		for (let i = 0; i < 5200; i++) {
			const [x, y, z] = fibonacci(i, 5200);
			const lat = Math.asin(y) / RAD;
			const lon = Math.atan2(x, z) / RAD;
			const land = land62(lat, lon);
			const ice = lat > 80 || lat < -70 || (land && lon > -62 && lon < -18 && lat > 59);
			const dry = Math.abs(Math.abs(lat) - 24) < 9;
			const c = ice ? WHITE : land ? (dry || rng() < 0.22 ? GOLD : GREEN) : rng() < 0.16 ? ICE : BLUE;
			add(
				s,
				x * 0.853,
				y * 0.853,
				z * 0.853,
				land || ice ? mix(1, 1.6, rng()) : 0.8,
				c,
				land || ice ? 0.95 : 0.5
			);
		}
		for (let i = 0; i < 24; i++) {
			const lat = (rng() * 2 - 1) * 1.05;
			const lon = rng() * TAU;
			for (let n = 0; n < 28; n++) {
				const t = n / 28 - 0.5;
				const a = lon + t * 0.65;
				const b = lat + Math.sin(t * 5 + i) * 0.06 + gauss(rng) * 0.018;
				const r = 0.868;
				add(s, Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r, 0.9, WHITE, 0.55);
			}
		}
		for (let i = 0; i < 420; i++) add(s, ...direction(rng).map((v) => v * mix(0.88, 0.93, rng())), 0.65, ICE, 0.3);
		glow(s, 0, 0, 0, 1, ICE, 0.42);
	},
	function human(s) {
		const { rng } = s;
		ball(s, [0, 0.79, 0], [0.093, 0.125, 0.108], 440, 1.05, GOLD, 0.85);
		capsule(s, [0, 0.69, 0], [0, 0.58, 0], 0.047, 0.056, 110, 1, GOLD, 0.8);
		const torso = [
			[0.61, 0.07, 0.055],
			[0.56, 0.185, 0.08],
			[0.42, 0.185, 0.11],
			[0.2, 0.142, 0.09],
			[0.04, 0.168, 0.105],
			[-0.08, 0.165, 0.1]
		];
		for (let i = 0; i < 1150; i++) {
			const y = mix(0.61, -0.08, rng());
			const n = clamp(
				torso.findIndex((row) => row[0] <= y),
				1,
				torso.length - 1
			);
			const [a, b] = [torso[n - 1], torso[n]];
			const t = clamp((a[0] - y) / (a[0] - b[0]), 0, 1);
			const angle = rng() * TAU;
			add(
				s,
				Math.cos(angle) * mix(a[1], b[1], t),
				y,
				Math.sin(angle) * mix(a[2], b[2], t),
				mix(0.7, 1.3, rng()),
				rng() < 0.2 ? AMBER : GOLD,
				0.78
			);
		}
		for (const side of [-1, 1]) {
			const limb = (a, b, ra, rb, n) =>
				capsule(s, [a[0] * side, a[1], a[2]], [b[0] * side, b[1], b[2]], ra, rb, n, 1, GOLD, 0.8);
			limb([0.195, 0.53, 0], [0.275, 0.22, -0.01], 0.054, 0.039, 260);
			limb([0.275, 0.22, -0.01], [0.325, -0.05, 0.03], 0.039, 0.025, 210);
			limb([0.327, -0.08, 0.035], [0.335, -0.16, 0.05], 0.029, 0.017, 85);
			limb([0.088, -0.06, 0], [0.1, -0.47, 0.01], 0.086, 0.053, 400);
			limb([0.1, -0.47, 0.01], [0.105, -0.86, -0.01], 0.055, 0.031, 310);
			limb([0.105, -0.89, -0.015], [0.125, -0.91, 0.1], 0.032, 0.024, 90);
			line(
				s,
				[
					[0, 0.52, 0],
					[0.19 * side, 0.52, 0],
					[0.275 * side, 0.22, 0],
					[0.33 * side, -0.12, 0.03]
				],
				AMBER,
				0.32
			);
			line(
				s,
				[
					[0, 0, 0],
					[0.09 * side, -0.07, 0],
					[0.1 * side, -0.47, 0],
					[0.105 * side, -0.88, 0]
				],
				AMBER,
				0.32
			);
		}
		line(
			s,
			[
				[0, 0.8, 0],
				[0, 0.4, -0.02],
				[0, 0, 0]
			],
			AMBER,
			0.5
		);
		for (let i = 0; i < 40; i++) add(s, 0, mix(0.8, 0, i / 39), -0.015, 1.25, ROSE, 0.75);
		for (let i = 0; i < 520; i++) {
			const [x, y, z] = direction(rng);
			const r = mix(0.86, 1, rng());
			add(s, x * r * 0.56, y * r * 0.98, z * r * 0.4, 0.7, i % 3 ? DIM : GOLD, 0.35);
		}
		glow(s, 0, 0.36, 0, 0.5, AMBER, 0.3);
		glow(s, 0, 0.8, 0, 0.24, GOLD, 0.28);
	},
	function cell(s) {
		const { rng } = s;
		ball(s, [0, 0, 0], [0.97, 0.94, 0.97], 1350, 1.05, ICE, 0.55);
		ball(s, [0, 0, 0], [0.92, 0.89, 0.92], 850, 0.8, BLUE, 0.4);
		ball(s, [0, 0, 0], [0.33, 0.31, 0.33], 760, 1.05, VIOLET, 0.8);
		ball(s, [0.07, 0.05, 0.05], [0.1, 0.1, 0.1], 210, 1.1, ROSE, 0.9);
		for (let i = 0; i < 6; i++) {
			const strand = Array.from({ length: 34 }, (_, n) => {
				const t = n / 5 + i * 1.7;
				return [0.22 * Math.sin(t * 1.3 + i), 0.2 * Math.sin(t * 0.9 + i * 2), 0.21 * Math.cos(t * 1.1)];
			});
			line(s, strand, GOLD, 0.35);
		}
		for (let layer = 0; layer < 4; layer++) {
			const r = 0.4 + layer * 0.052;
			for (let i = 0; i < 260; i++) {
				const a = -0.8 + rng() * 2.7;
				const b = (rng() - 0.5) * 1.1;
				const q = r + 0.018 * Math.sin(a * 11 + layer);
				add(
					s,
					Math.cos(b) * Math.cos(a) * q,
					Math.sin(b) * q,
					Math.cos(b) * Math.sin(a) * q,
					i % 9 ? 0.8 : 1.5,
					i % 9 ? ROSE : RED,
					0.65
				);
			}
		}
		for (let i = 0; i < 11; i++) {
			const c = fibonacci(i, 11).map((v) => v * 0.68);
			const d = direction(rng).map((v) => v * 0.075);
			const a = c.map((v, k) => v - d[k]);
			const b = c.map((v, k) => v + d[k]);
			capsule(s, a, b, 0.052, 0.052, 140, 0.95, AMBER, 0.82);
			const wave = direction(rng);
			line(
				s,
				Array.from({ length: 22 }, (_, n) =>
					a.map((v, k) => mix(v, b[k], n / 21) + wave[k] * 0.034 * Math.sin(n * 1.7))
				),
				GOLD,
				0.65
			);
		}
		for (let layer = 0; layer < 5; layer++) {
			for (let i = 0; i < 65; i++) {
				const a = (i / 64 - 0.5) * 1.7;
				add(
					s,
					-0.4 - layer * 0.032 - Math.cos(a) * 0.09,
					-0.32 + Math.sin(a) * 0.16,
					0.3 + gauss(rng) * 0.025,
					0.95,
					GREEN,
					0.8
				);
			}
		}
		for (let i = 0; i < 20; i++) {
			const r = mix(0.018, 0.04, rng());
			const p = direction(rng).map((v) => v * mix(0.5, 0.82, rng()));
			ball(s, p, [r, r, r], 32, 0.85, i % 2 ? GREEN : ICE, 0.75);
		}
		for (let i = 0; i < 550; i++) {
			const r = mix(0.36, 0.87, Math.cbrt(rng()));
			add(s, ...direction(rng).map((v) => v * r), 0.65, i % 2 ? DIM : GOLD, 0.4);
		}
		glow(s, 0, 0, 0, 0.45, VIOLET, 0.32);
		glow(s, 0, 0, 0, 0.98, BLUE, 0.14);
	},
	function dna(s) {
		const { rng } = s;
		const at = (t, strand, r = 0.27) => {
			const a = t * TAU * 2.6 + strand * 2.45; // Unequal offset leaves major and minor grooves.
			return [Math.cos(a) * r, mix(-0.93, 0.93, t), Math.sin(a) * r];
		};
		for (const strand of [0, 1]) {
			const c = strand ? ICE : GOLD;
			line(
				s,
				Array.from({ length: 141 }, (_, i) => at(i / 140, strand)),
				c,
				0.6,
				1
			);
			for (let i = 0; i < 1250; i++) {
				const d = direction(rng);
				const p = at(rng(), strand).map((v, k) => v + d[k] * 0.029);
				add(s, ...p, mix(0.65, 1.2, rng()), rng() < 0.14 ? WHITE : c, 0.75);
			}
			for (let i = 0; i < 27; i++) add(s, ...at((i + 0.5) / 27, strand), 2.4, strand ? BLUE : AMBER, 0.9);
		}
		const pairs = [
			[GOLD, BLUE],
			[ROSE, GREEN],
			[BLUE, GOLD],
			[GREEN, ROSE]
		];
		for (let i = 0; i < 27; i++) {
			const t = (i + 0.5) / 27;
			const [a, b] = [at(t, 0), at(t, 1)];
			const colors = pairs[Math.floor(rng() * 4)];
			line(s, [a, b], DIM, 0.4);
			for (let n = 0; n < 50; n++) {
				const u = mix(0.06, 0.94, n / 49);
				if (Math.abs(u - 0.5) < 0.025) continue;
				const p = a.map((v, k) => mix(v, b[k], u) + gauss(rng) * 0.007);
				add(s, ...p, mix(0.8, 1.3, rng()), colors[u < 0.5 ? 0 : 1], 0.8);
			}
		}
		for (let i = 0; i < 480; i++) {
			const r = mix(0.38, 0.98, rng());
			add(s, ...direction(rng).map((v) => v * r), 0.7, i % 3 ? DIM : ICE, 0.32);
		}
		glow(s, 0, 0, 0, 0.7, GOLD, 0.17);
	},
	function atom(s) {
		const { rng } = s;
		s.lean = 18;
		[BLUE, GOLD, ROSE].forEach((c, axis) => {
			for (let i = 0; i < 1050; i++) {
				const u = Math.cbrt(rng() * 2 - 1); // Density follows the cosine-squared shape of a p orbital.
				const a = rng() * TAU;
				const q = Math.sqrt(Math.max(0, 1 - u * u));
				const r = clamp(0.53 + gauss(rng) * 0.17, 0.08, 0.98);
				const p = [];
				p[axis] = u * r;
				p[(axis + 1) % 3] = Math.cos(a) * q * r;
				p[(axis + 2) % 3] = Math.sin(a) * q * r;
				add(s, ...p, mix(0.6, 1.2, rng()), rng() < 0.12 ? WHITE : c, 0.65);
			}
			for (const side of [-1, 1]) {
				const p = [0, 0, 0];
				p[axis] = side * 0.53;
				glow(s, ...p, 0.3, c, 0.2);
				add(s, ...p, 2.5, WHITE, 0.85);
			}
		});
		for (let i = 0; i < 800; i++) {
			const r = Math.abs(gauss(rng)) * 0.12;
			add(s, ...direction(rng).map((v) => v * r), 0.8, i % 3 ? ICE : WHITE, 0.5);
		}
		for (let i = 0; i < 500; i++) add(s, ...direction(rng).map((v) => v * mix(0.78, 1, rng())), 0.65, DIM, 0.35);
		for (let i = 0; i < 12; i++) {
			const p = fibonacci(i, 12).map((v) => v * 0.026);
			ball(s, p, [0.013, 0.013, 0.013], 22, 1, i % 2 ? RED : GOLD, 0.95);
		}
		glow(s, 0, 0, 0, 0.15, GOLD, 0.8);
	},
	function nucleus(s) {
		const { rng } = s;
		const phi = (1 + Math.sqrt(5)) / 2;
		const f = 0.6 / Math.hypot(1, phi);
		const centers = [];
		for (const a of [-1, 1]) {
			for (const b of [-phi, phi]) centers.push([0, a * f, b * f], [a * f, b * f, 0], [b * f, 0, a * f]);
		}
		centers.forEach((p, i) => {
			const proton = i % 2 === 0;
			const c = proton ? AMBER : BLUE;
			ball(s, p, [0.305, 0.305, 0.305], 270, 1.1, c, 0.72);
			glow(s, ...p, 0.31, c, 0.3);
			const turn = rng() * TAU;
			const quarks = [0, 1, 2].map((n) => {
				const a = turn + (n * TAU) / 3;
				return [p[0] + Math.cos(a) * 0.13, p[1] + Math.sin(a) * 0.13, p[2] + Math.sin(a * 2) * 0.05];
			});
			quarks.forEach((q, n) => {
				ball(s, q, [0.033, 0.033, 0.033], 30, 1, [RED, GREEN, VIOLET][n], 0.9);
				add(s, ...q, 2.6, WHITE, 0.9);
				const end = quarks[(n + 1) % 3];
				line(
					s,
					Array.from({ length: 29 }, (_, k) => {
						const t = k / 28;
						const wave = Math.sin(t * TAU * 4) * 0.014;
						return [mix(q[0], end[0], t) + wave, mix(q[1], end[1], t) + wave, mix(q[2], end[2], t)];
					}),
					GOLD,
					0.65
				);
			});
		});
		for (let i = 0; i < 700; i++) {
			const r = Math.cbrt(rng()) * 0.98;
			add(s, ...direction(rng).map((v) => v * r), 0.7, i % 3 ? GOLD : ROSE, 0.38);
		}
		glow(s, 0, 0, 0, 0.95, AMBER, 0.2);
	}
];

const scenes = new Map();

export function scene62(index) {
	if (!scenes.has(index)) {
		const s = { points: [], lines: [], glows: [], body: null, lean: 0, rng: random(6200 + index * 977) };
		BUILDERS[index](s);
		s.points.sort((a, b) => a.c - b.c); // Fewer fill style changes while drawing.
		scenes.set(index, s);
	}
	return scenes.get(index);
}

function disc(ctx, x, y, r) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	ctx.fill();
}

function drawScene(ctx, index, layer, layout, roll, tilt, theme) {
	if (layer.alpha <= 0.002) return;
	const s = scene62(index);
	const radius = layout.radius * 0.94 * layer.zoom;
	const view = view62(roll, tilt + s.lean, radius, layout.cx, layout.cy);
	const unit = clamp(layout.radius / 200, 0.6, 1.65) * Math.sqrt(layer.zoom);
	const strength = layer.alpha * theme.gain * Math.min(1, Math.sqrt(layer.zoom));
	const density = clamp(layout.radius / 210, 0.5, 1);
	const b = s.body ? s.body.r : 0;
	const limb = b ? (b / Math.sqrt(1 - (b / CAMERA) ** 2)) * FIT * radius : 0;
	const hidden = (p) => b > 0 && p.z < (b * b) / CAMERA && Math.hypot(p.x - view.cx, p.y - view.cy) < limb;

	ctx.globalCompositeOperation = theme.mode;
	for (const g of s.glows) {
		const p = project62(g, view);
		const r = g.r * p.k * radius;
		const fill = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
		fill.addColorStop(0, rgba(theme.colors[g.c], g.a));
		fill.addColorStop(0.45, rgba(theme.colors[g.c], g.a * 0.36));
		fill.addColorStop(1, rgba(theme.colors[g.c], 0));
		ctx.globalAlpha = clamp(strength * 0.8, 0, 1);
		ctx.fillStyle = fill;
		disc(ctx, p.x, p.y, r);
	}
	if (b) {
		const lit = s.body.lit ? 0.4 : 0;
		const x = view.cx + LIGHT[0] * limb * lit;
		const y = view.cy - LIGHT[1] * limb * lit;
		const fill = ctx.createRadialGradient(x, y, 0, view.cx, view.cy, limb);
		theme.bodies[s.body.kind].forEach((color, i) => fill.addColorStop([0, 0.65, 1][i], color));
		ctx.globalCompositeOperation = 'source-over';
		ctx.globalAlpha = layer.alpha;
		ctx.fillStyle = fill;
		disc(ctx, view.cx, view.cy, limb);
		ctx.globalCompositeOperation = theme.mode;
	}
	for (const l of s.lines) {
		ctx.strokeStyle = rgba(theme.colors[l.c], 1);
		ctx.globalAlpha = clamp(l.a * strength, 0, 1);
		ctx.lineWidth = Math.max(0.35, l.w * unit);
		ctx.beginPath();
		let pen = false;
		for (const point of l.path) {
			const p = project62(point, view);
			if (hidden(p)) pen = false;
			else if (pen) ctx.lineTo(p.x, p.y);
			else {
				ctx.moveTo(p.x, p.y);
				pen = true;
			}
		}
		ctx.stroke();
	}
	let color = -1;
	for (const point of s.points) {
		if (point.q > density && point.s < 1.8) continue;
		const p = project62(point, view);
		const size = Math.max(0.35, point.s * unit * p.k);
		if (Math.hypot(p.x - layout.cx, p.y - layout.cy) > layout.radius + size || hidden(p)) continue;
		let alpha = point.a * strength * (0.4 + 0.3 * (p.z + 1));
		if (s.body?.lit) {
			const norm = Math.hypot(point.x, point.y, point.z) || 1;
			const sun = (p.vx * LIGHT[0] + p.vy * LIGHT[1] + p.z * LIGHT[2]) / norm;
			alpha *= 0.22 + 0.95 * smooth(-0.15, 0.8, sun);
		}
		if (point.c !== color) {
			color = point.c;
			ctx.fillStyle = rgba(theme.colors[color], 1);
		}
		if (point.s >= 1.8) {
			ctx.globalAlpha = clamp(alpha * 0.16, 0, 1);
			disc(ctx, p.x, p.y, size * 2.6);
		}
		ctx.globalAlpha = clamp(alpha, 0, 1);
		if (size > 1.35) disc(ctx, p.x, p.y, size * 0.62);
		else ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
	}
}

const starRandom = random(62062);
const STARS = Array.from({ length: 300 }, () => ({
	x: starRandom(),
	y: starRandom(),
	r: 0.3 + starRandom() ** 5 * 1.2,
	a: 0.14 + starRandom() * 0.5
}));

function drawSky(ctx, w, h, theme) {
	const sky = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
	theme.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	ctx.fillStyle = rgba(theme.star, 1);
	const count = Math.round(clamp((w * h) / 1300, 60, STARS.length));
	for (const star of STARS.slice(0, count)) {
		ctx.globalAlpha = star.a;
		disc(ctx, star.x * w, star.y * h, star.r);
	}
}

function drawRim(ctx, { cx, cy, radius }, theme) {
	ctx.globalCompositeOperation = 'source-over';
	ctx.strokeStyle = rgba(theme.rim, 1);
	for (const [scale, width, alpha] of [
		[1, 4.5, 0.1],
		[1, 1, 0.85],
		[1.025, 0.55, 0.42]
	]) {
		ctx.globalAlpha = alpha;
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.arc(cx, cy, radius * scale, 0, TAU);
		ctx.stroke();
	}
	ctx.globalAlpha = 0.55;
	ctx.lineWidth = 0.65;
	ctx.beginPath();
	for (let i = 0; i < 72; i++) {
		const a = (i / 72) * TAU;
		const outer = radius * (i % 6 ? 1.036 : 1.052);
		ctx.moveTo(cx + Math.cos(a) * radius * 1.025, cy + Math.sin(a) * radius * 1.025);
		ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
	}
	ctx.stroke();
	ctx.fillStyle = rgba(theme.rim, 1);
	ctx.globalAlpha = 0.95;
	for (let i = 0; i < 4; i++) {
		const a = (i * TAU) / 4;
		disc(ctx, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, clamp(radius / 110, 1.2, 2.6));
	}
}

export function scale62(canvas, { roll = 0, tilt = 0, dark = true, index = 0, phase = 0 } = {}) {
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	if (!(w > 0 && h > 0)) return;
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const dpr = clamp(finite(globalThis.devicePixelRatio, 1) || 1, 1, 3);
	const pw = Math.max(1, Math.round(w * dpr));
	const ph = Math.max(1, Math.round(h * dpr));
	if (canvas.width !== pw) canvas.width = pw;
	if (canvas.height !== ph) canvas.height = ph;

	const theme = dark ? THEMES.dark : THEMES.light;
	const stage = clamp(Math.round(finite(index)), 0, STAGES62.length - 1);
	const layout = layout62(w, h);
	const { current, next } = blend62(stage, phase);
	ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	drawSky(ctx, w, h, theme);
	ctx.save();
	ctx.beginPath();
	ctx.arc(layout.cx, layout.cy, layout.radius, 0, TAU);
	ctx.clip();
	drawScene(ctx, stage, current, layout, finite(roll), finite(tilt), theme);
	if (next) drawScene(ctx, stage + 1, next, layout, finite(roll), finite(tilt), theme);
	ctx.restore();
	drawRim(ctx, layout, theme);
	ctx.restore();
}

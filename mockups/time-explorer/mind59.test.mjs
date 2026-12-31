// mind59.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { firing59, layout59, mind59, view59, wheelPoint59 } from './mind59.mjs';

const lons = [84, 211, 97, 63, 128, 302, 14, 271, 276, 219];
const base = {
	roll: 18,
	tilt: 26,
	dark: true,
	lons,
	names: ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'],
	glyph: ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '♇'],
	colors: [
		'#ffc94d',
		'#cbd8ff',
		'#6fe0c5',
		'#ff8fb8',
		'#ff5a4f',
		'#ffad5c',
		'#c7a86a',
		'#57d3ff',
		'#5b7cff',
		'#b26bff'
	],
	signs: ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'],
	events: Array.from({ length: 90 }, (_, i) => ({ day: (i * 4.07) % 365, target: i % 10 })),
	links: [
		{ a: 0, b: 2, angle: 0 },
		{ a: 1, b: 9, angle: 0 },
		{ a: 3, b: 5, angle: 120 },
		{ a: 4, b: 6, angle: 90 },
		{ a: 0, b: 7, angle: 180 }
	],
	selected: -1,
	hover: -1,
	day: 42,
	days: 365,
	galaxies: false
};

function fakeCanvas(width, height) {
	const log = [];
	const check = (name, args) => {
		for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${name}: ${args}`);
		for (const a of args) if (typeof a === 'string') assert.doesNotMatch(a, /NaN|Infinity|undefined/, name);
	};
	const methods = {
		measureText: (text) => ({ width: text.length * 6 }),
		createLinearGradient: () => ({ addColorStop: (...args) => check('stop', args) }),
		createRadialGradient: (x0, y0, r0, x1, y1, r1) => {
			assert.ok(r0 >= 0 && r1 >= 0);
			return { addColorStop: (...args) => check('stop', args) };
		}
	};
	const ctx = new Proxy(
		{},
		{
			get(state, name) {
				if (name in state) return state[name];
				return (...args) => {
					check(String(name), args);
					if (name === 'arc') assert.ok(args[2] >= 0);
					log.push(`${String(name)}(${args.join()})`);
					return methods[name]?.(...args);
				};
			},
			set(state, name, value) {
				check(String(name), [value]);
				if (name === 'lineWidth') assert.ok(value > 0);
				state[name] = value;
				if (typeof value !== 'object') log.push(`${String(name)}=${value}`);
				return true;
			}
		}
	);
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx, log };
}

test('renders finite geometry across sizes, themes, modes and tilts', () => {
	for (const [w, h] of [
		[230, 260],
		[390, 440],
		[900, 680]
	]) {
		for (const galaxies of [false, true]) {
			for (const dark of [false, true]) {
				for (const tilt of [12, 26, 78]) {
					const canvas = fakeCanvas(w, h);
					const hit = mind59(canvas, { ...base, galaxies, dark, tilt, selected: 3, hover: 210 });
					assert.equal(typeof hit, 'function');
					assert.ok(canvas.log.length > 1000);
					assert.ok(canvas.width >= w && canvas.height >= h);
				}
			}
		}
	}
});

test('the same input draws the same frame, and the modes differ', () => {
	const draw = (extra) => {
		const canvas = fakeCanvas(640, 520);
		mind59(canvas, { ...base, ...extra });
		return canvas.log;
	};
	assert.deepEqual(draw(), draw());
	assert.notDeepEqual(draw(), draw({ galaxies: true }));
	assert.notDeepEqual(draw(), draw({ day: 43 }));
});

test('tolerates sparse data, coincident planets and an unsized canvas', () => {
	mind59(fakeCanvas(0, 0), {});
	mind59(fakeCanvas(300, 300), {
		...base,
		lons: Array(10).fill(0),
		events: [
			{ day: NaN, target: 1 },
			{ day: 3, target: 99 }
		],
		links: [
			{ a: 0, b: 0, angle: 0 },
			{ a: 0, b: 1 }
		],
		day: NaN,
		roll: NaN,
		tilt: NaN
	});
});

test('wheel projection round-trips', () => {
	for (const tilt of [12, 26, 50, 78]) {
		for (const roll of [-130, 0, 47, 725]) {
			const view = view59(700, 560, roll, tilt);
			for (let lon = 0; lon < 360; lon += 23) {
				for (const radius of [0.4, 0.9, 1.3]) {
					const [x, y] = view.project(...wheelPoint59(lon, radius));
					const back = view.unproject(x, y);
					assert.ok(Math.abs(back.radius - radius) < 1e-8);
					assert.ok(Math.abs(((back.lon - lon + 540) % 360) - 180) < 1e-6);
				}
			}
		}
	}
});

test('wheel and nodes stay inside the canvas', () => {
	const nodes = layout59(lons);
	for (const [w, h] of [
		[230, 230],
		[390, 500],
		[900, 600]
	]) {
		for (const tilt of [12, 26, 78]) {
			for (const roll of [0, 77, 200]) {
				const view = view59(w, h, roll, tilt);
				const rim = Array.from({ length: 72 }, (_, i) => wheelPoint59(i * 5, 1.31));
				for (const point of [...rim, ...nodes]) {
					const [x, y] = view.project(...point);
					assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, `${w}x${h} tilt ${tilt}: ${x},${y}`);
				}
			}
		}
	}
});

test('nodes separate even when all longitudes coincide', () => {
	for (const values of [lons, Array(10).fill(123)]) {
		const nodes = layout59(values);
		for (let i = 0; i < 10; i++) {
			for (let j = i + 1; j < 10; j++) {
				assert.ok(Math.hypot(...nodes[i].map((v, n) => v - nodes[j][n])) > 0.25, `${i}/${j}`);
			}
		}
	}
});

test('planet centers return their index', () => {
	for (const [w, h] of [
		[230, 260],
		[900, 680]
	]) {
		const hit = mind59(fakeCanvas(w, h), base);
		const view = view59(w, h, base.roll, base.tilt);
		layout59(lons).forEach((node, i) => {
			const [x, y] = view.project(...node);
			assert.equal(hit(x, y), i);
		});
	}
});

test('rim positions return their day, starting at the natal Sun', () => {
	for (const days of [365, 366]) {
		for (const day of [0, 1, 90, 200, days - 1]) {
			const lon = lons[0] + ((day + 0.5) / days) * 360;
			const roll = lon + 90; // Bring this day to the front.
			const hit = mind59(fakeCanvas(800, 640), { ...base, days, roll });
			const [x, y] = view59(800, 640, roll, base.tilt).project(...wheelPoint59(lon, 1.18));
			assert.equal(hit(x, y), 10 + day);
		}
	}
});

test('empty space and invalid coordinates miss', () => {
	const hit = mind59(fakeCanvas(800, 640), base);
	for (const [x, y] of [
		[1, 1],
		[799, 639],
		[-20, 100],
		[900, 100],
		[NaN, 5]
	])
		assert.equal(hit(x, y), -1);
});

test('nodes brighten toward an event, peak on its day, then fade', () => {
	const events = [{ day: 50.7, target: 4 }];
	const at = (day) => firing59(events, day, 4);
	assert.equal(at(50), 1);
	assert.ok(at(40) < at(46) && at(46) < at(49) && at(49) < 1);
	assert.ok(at(51) < 1 && at(54) < at(51));
	assert.ok(at(53) < at(47));
	assert.equal(firing59(events, 50, 5), 0);
});

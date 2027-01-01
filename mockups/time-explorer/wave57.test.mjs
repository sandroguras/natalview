// wave57.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { EARTH_MS, dot, layout57, plane57, strain57, unit, view57, wave57 } from './wave57.mjs';

const close = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) < epsilon, `${a} != ${b}`);

function fakeCanvas(width = 600, height = 720) {
	const calls = [];
	const state = {};
	let depth = 0;
	const check = (name, values) => {
		for (const value of values) {
			if (typeof value === 'number') assert.ok(Number.isFinite(value), `${name}: ${value}`);
		}
	};
	const gradient = { addColorStop: (offset) => assert.ok(offset >= 0 && offset <= 1) };
	const context = new Proxy(state, {
		set(target, key, value) {
			check(String(key), [value]);
			target[key] = value;
			return true;
		},
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				check(String(key), args);
				if (key === 'arc') assert.ok(args[2] >= 0);
				if (key === 'save') depth++;
				if (key === 'restore') assert.ok(--depth >= 0);
				calls.push({ name: key, args, stroke: state.strokeStyle });
				if (key === 'measureText') return { width: String(args[0]).length * 6 };
				if (key === 'createRadialGradient') return gradient;
				return undefined;
			};
		}
	});
	return {
		clientWidth: width,
		clientHeight: height,
		width: 0,
		height: 0,
		calls,
		getContext: () => context,
		depth: () => depth
	};
}

const source = [0.36, -0.48, -0.8];
const site = (name, lon, lat, color) => ({
	name,
	lon,
	lat,
	color,
	delay: -EARTH_MS * dot(source, unit(lon, lat))
});
const sites = [
	site('Birthplace', 10, 50, '#ffffff'),
	site('Hanford', -119.4, 46.5, '#f3c05c'),
	site('Livingston', -90.8, 30.6, '#45d6c8')
];
const samples = Array.from({ length: 801 }, (_, i) => {
	const t = -160 + i * 0.25;
	const envelope = Math.exp(-((t / 45) ** 2));
	return { t, h: Math.sin(t / 3) * envelope, l: -Math.sin((t + 7) / 3) * envelope };
});
const options = (extra = {}) => ({
	roll: -100,
	tilt: 35,
	dark: true,
	land: [
		[
			[-120, 30],
			[-100, 45],
			[-80, 30],
			[90, 10]
		]
	],
	sites,
	selected: 1,
	hover: -1,
	source,
	ms: 0,
	samples,
	aligned: false,
	...extra
});
const labels = (canvas) => canvas.calls.filter((q) => q.name === 'fillText').map((q) => q.args[0]);

test('projection centers the view, puts east right and north up', () => {
	const project = view57(30, 0, 100, 100, 50);
	const center = project(unit(30, 0));
	close(center.x, 100);
	close(center.y, 100);
	close(center.v, 1);
	close(project(unit(120, 0)).x, 150);
	close(project(unit(30, 90)).y, 50);
	close(project(unit(210, 0)).v, -1);
});

test('tilted projection centers its latitude and clamps at 85 degrees', () => {
	const p = view57(-75, 40, 0, 0, 1)(unit(-75, 40));
	close(p.x, 0);
	close(p.y, 0);
	assert.deepEqual(view57(0, 100, 0, 0, 1)(unit(20, 10)), view57(0, 85, 0, 0, 1)(unit(20, 10)));
});

test('wavefront enters on the source side and reaches each site at its delay', () => {
	close(plane57(-EARTH_MS), 1);
	close(plane57(0), 0);
	close(plane57(EARTH_MS), -1);
	for (const q of sites) close(plane57(q.delay), dot(source, unit(q.lon, q.lat)));
});

test('strain interpolation handles interior, ends and empty data', () => {
	const rows = [
		{ t: -1, h: 2, l: 0 },
		{ t: 1, h: 4, l: -2 }
	];
	close(strain57(rows, 0, 'h'), 3);
	close(strain57(rows, 0, 'l'), -1);
	close(strain57(rows, -9, 'h'), 2);
	close(strain57(rows, 9, 'l'), -2);
	assert.equal(strain57([], 0, 'h'), 0);
});

test('renders finite geometry across sizes, themes, views and times', () => {
	for (const [width, height] of [
		[230, 320],
		[600, 720],
		[950, 800]
	]) {
		for (const dark of [true, false]) {
			for (const ms of [-160, -EARTH_MS, 0, 6.9, 40]) {
				for (const tilt of [-85, 0, 85]) {
					const canvas = fakeCanvas(width, height);
					wave57(canvas, options({ dark, ms, tilt }));
					assert.equal(canvas.depth(), 0);
					assert.ok(canvas.calls.some((q) => q.name === 'stroke'));
				}
			}
		}
	}
});

test('tolerates polar or missing sources, empty data and invalid time', () => {
	for (const direction of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [0, 0, 0], undefined]) {
		const extra = { source: direction, ms: NaN, samples: [], land: [], sites: [] };
		const hit = wave57(fakeCanvas(), options(extra));
		assert.equal(hit(300, 200), -1);
	}
});

test('backing store follows the device pixel ratio', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = fakeCanvas(400, 500);
		wave57(canvas, options());
		assert.equal(canvas.width, 800);
		assert.equal(canvas.height, 1000);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('hits use CSS coordinates and return the original site index', () => {
	const canvas = fakeCanvas();
	const hit = wave57(canvas, options());
	const g = layout57(600, 720);
	const project = view57(-100, 35, g.cx, g.cy, g.r);
	for (const i of [1, 2]) {
		const p = project(unit(sites[i].lon, sites[i].lat));
		assert.equal(hit(p.x, p.y), i);
	}
	assert.equal(hit(2, 2), -1);
	assert.equal(hit(300, 700), -1);
	assert.equal(hit(-5, 100), -1);
	assert.equal(hit(NaN, 100), -1);
});

test('a label is clickable and a back-side site is labeled only when active', () => {
	const only = [site('Birthplace', 0, 0, '#ffffff')];
	const front = fakeCanvas();
	const hit = wave57(front, options({ roll: 0, tilt: 0, sites: only, selected: -1 }));
	const text = front.calls.find((q) => q.name === 'fillText' && q.args[0] === 'Birthplace');
	assert.equal(hit(text.args[1] + 30, text.args[2]), 0);
	const back = fakeCanvas();
	wave57(back, options({ roll: 180, tilt: 0, sites: only, selected: -1 }));
	assert.ok(!labels(back).includes('Birthplace'));
	const chosen = fakeCanvas();
	wave57(chosen, options({ roll: 180, tilt: 0, sites: only, selected: 0 }));
	assert.ok(labels(chosen).includes('Birthplace'));
});

test('waveform strip has two traces, both labels and time ticks', () => {
	const canvas = fakeCanvas();
	wave57(canvas, options({ sites: [] }));
	const text = labels(canvas);
	assert.ok(text.includes('Hanford') && text.includes('Livingston'));
	assert.ok(text.includes('0') && text.some((q) => q.endsWith(' ms')));
	for (const color of ['#f3c05c', '#45d6c8']) {
		const points = canvas.calls.filter((q) => q.name === 'lineTo' && q.stroke === color);
		assert.ok(points.length >= samples.length - 1);
	}
});

test('vertical marker follows the sample time domain', () => {
	const g = layout57(600, 720);
	for (const ms of [-160, -60, 0, 40]) {
		const canvas = fakeCanvas();
		wave57(canvas, options({ ms }));
		const x = g.left + ((ms + 160) / 200) * (g.right - g.left);
		assert.ok(
			canvas.calls.some((q, i) => {
				const next = canvas.calls[i + 1];
				return (
					q.name === 'moveTo' &&
					next?.name === 'lineTo' &&
					q.stroke === '#ffffff' &&
					Math.abs(q.args[0] - x) < 1e-6 &&
					Math.abs(next.args[0] - x) < 1e-6 &&
					q.args[1] === g.plotTop &&
					next.args[1] === g.plotBottom
				);
			})
		);
	}
});

test('drawing is deterministic', () => {
	const first = fakeCanvas();
	const second = fakeCanvas();
	wave57(first, options({ ms: -12 }));
	wave57(second, options({ ms: -12 }));
	assert.deepEqual(first.calls, second.calls);
});
test('birthplace order cannot change the detector legend', () => {
	const canvas = fakeCanvas();
	wave57(canvas, options({ sites: [sites[1], sites[2], sites[0]] }));
	assert.deepEqual(labels(canvas).slice(-2), ['Hanford', 'Livingston']);
});

// magnet58.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { magnet58 } from './magnet58.mjs';

const RAD = Math.PI / 180;

function mockCanvas(width = 600, height = 400) {
	const calls = [];
	const state = {};
	let depth = 0;
	const finite = (name, args) => {
		for (const arg of args) {
			if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${name} received ${arg}`);
		}
	};
	const gradient = () => ({
		addColorStop(offset, color) {
			assert.ok(offset >= 0 && offset <= 1, `bad gradient offset ${offset}`);
			assert.doesNotMatch(color, /NaN|undefined|Infinity/);
		}
	});
	const ctx = new Proxy(state, {
		get(target, name) {
			if (name in target) return target[name];
			return (...args) => {
				finite(String(name), args);
				calls.push({ name, args });
				if (name === 'save') depth++;
				if (name === 'restore') assert.ok(--depth >= 0, 'restore without save');
				if (name === 'arc') assert.ok(args[2] >= 0, 'negative arc radius');
				if (name === 'measureText') return { width: String(args[0]).length * 7 };
				if (name === 'createLinearGradient') return gradient();
				if (name === 'createRadialGradient') {
					assert.ok(args[2] >= 0 && args[5] >= 0, 'negative gradient radius');
					return gradient();
				}
				return undefined;
			};
		},
		set(target, name, value) {
			finite(String(name), [value]);
			if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined/);
			target[name] = value;
			return true;
		}
	});
	return {
		clientWidth: width,
		clientHeight: height,
		width: 0,
		height: 0,
		getContext: () => ctx,
		calls,
		saveDepth: () => depth
	};
}

// Dipole line on the Greenwich meridian, from latitude -lat to lat.
function arch(lat = 30, steps = 60) {
	const L = 1 / Math.cos(lat * RAD) ** 2;
	return Array.from({ length: steps + 1 }, (_, i) => {
		const angle = (-lat + (2 * lat * i) / steps) * RAD;
		const r = L * Math.cos(angle) ** 2;
		return [r * Math.cos(angle), 0, r * Math.sin(angle)];
	});
}

const base = {
	roll: 0,
	tilt: 0,
	dark: true,
	land: [
		[
			[-10, 0],
			[10, 20],
			[40, 10],
			[120, -20],
			[179, 5]
		]
	],
	axis: [0, 0, 1],
	track: arch(),
	selected: 30,
	hover: -1,
	zoom: 1,
	grid: true
};

const draw = (options = {}, canvas = mockCanvas()) => ({
	canvas,
	hit: magnet58(canvas, { ...base, ...options })
});
const labels = (canvas) => canvas.calls.filter((call) => call.name === 'fillText').map((call) => call.args[0]);
const count = (canvas, name) => canvas.calls.filter((call) => call.name === name).length;

test('renders finite geometry at every size, theme and orientation', () => {
	for (const [width, height] of [
		[220, 220],
		[320, 480],
		[1000, 640]
	]) {
		for (const dark of [true, false]) {
			for (const roll of [-540, -90, 0, 73, 180]) {
				for (const tilt of [-85, 0, 40, 85]) {
					const { canvas } = draw({ roll, tilt, dark, hover: 12 }, mockCanvas(width, height));
					assert.ok(count(canvas, 'lineTo') > 100);
					assert.equal(canvas.saveDepth(), 0);
				}
			}
		}
	}
});

test('sets the backing store from the device pixel ratio', () => {
	const original = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const { canvas } = draw();
		assert.deepEqual([canvas.width, canvas.height], [1200, 800]);
		const transform = canvas.calls.find((call) => call.name === 'setTransform');
		assert.deepEqual(transform.args, [2, 0, 0, 2, 0, 0]);
	} finally {
		if (original) Object.defineProperty(globalThis, 'devicePixelRatio', original);
		else delete globalThis.devicePixelRatio;
	}
});

test('projects east to the right and north upwards at the specified radius', () => {
	// Radius is 0.225 * 400 = 90 CSS pixels, centred on 300, 200.
	assert.equal(draw({ track: [[0, 1.5, 0]], selected: 0 }).hit(435, 200), 0);
	assert.equal(draw({ track: [[0, 0, 1.5]], selected: 0 }).hit(300, 65), 0);
	assert.equal(draw({ track: [[0, 1.5, 0]], selected: 0, zoom: 1.5 }).hit(502.5, 200), 0);
});

test('roll and tilt set the centre of the view', () => {
	const lon = 40 * RAD;
	const lat = 25 * RAD;
	const point = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
	assert.equal(draw({ track: [point], selected: 0, roll: 40, tilt: 25 }).hit(300, 200), 0);
});

test('hits return the nearest track index', () => {
	const { hit } = draw({ roll: 90 });
	// Seen from 90 east, the apex at 4/3 radii lies 120 pixels to the left.
	assert.equal(hit(180, 200), 30);
	const start = arch()[0];
	assert.equal(hit(300 - 90 * start[0], 200 - 90 * start[2]), 0);
	assert.equal(hit(560, 30), -1);
	assert.equal(hit(-5, 200), -1);
	assert.equal(hit(NaN, 200), -1);
});

test('hits between sparse points use the nearer end', () => {
	const { hit } = draw({
		track: [
			[0, 1.2, 0],
			[0, 2.8, 0]
		],
		selected: 0
	});
	assert.equal(hit(300 + 90 * 1.6, 200), 0);
	assert.equal(hit(300 + 90 * 2.4, 200), 1);
});

test('the solid Earth hides the track but not points beyond its edge', () => {
	assert.equal(draw({ roll: 0 }).hit(300, 200), 30);
	assert.equal(draw({ roll: 180 }).hit(300, 200), -1);
	assert.equal(draw({ track: [[-0.5, 1.5, 0]], selected: 0 }).hit(435, 200), 0);
});

test('labels the endpoints and marks an open line as a limit', () => {
	const closed = labels(draw({ roll: 60 }).canvas);
	assert.ok(closed.includes('Origin'));
	assert.ok(closed.includes('Conjugate'));

	const open = labels(draw({ roll: 60, track: arch().slice(0, 40) }).canvas);
	assert.ok(open.includes('Origin'));
	assert.ok(open.includes('Limit'));
	assert.ok(!open.includes('Conjugate'));
});

test('does not label endpoints behind the Earth', () => {
	assert.deepEqual(labels(draw({ roll: 180 }).canvas), []);
});

test('keeps labels of very long polar tracks inside the canvas', () => {
	const track = Array.from({ length: 6000 }, (_, i) => {
		const r = 1 + i * 0.01;
		return [r * 0.15, r * 0.1, r * Math.sqrt(1 - 0.15 ** 2 - 0.1 ** 2)];
	});
	const { canvas } = draw({ track, selected: 5000 }, mockCanvas(220, 320));
	assert.ok(labels(canvas).includes('Limit'));
	for (const { args } of canvas.calls.filter((call) => call.name === 'fillText')) {
		assert.ok(args[1] >= 0 && args[1] <= 220);
		assert.ok(args[2] >= 0 && args[2] <= 320);
	}
});

test('grid controls the surrounding field family', () => {
	const full = draw({ grid: true }).canvas;
	const plain = draw({ grid: false }).canvas;
	assert.ok(count(full, 'lineTo') > count(plain, 'lineTo') + 1000);
	assert.ok(labels(plain).includes('Origin'));
});

test('tolerates empty, broken and unmeasured input', () => {
	assert.equal(draw({ track: [], selected: -1, land: [] }).hit(300, 200), -1);
	assert.equal(draw({ axis: [0, 0, 0], selected: 999, hover: 999 }).hit(300, 200), 30);
	const broken = draw({
		track: [
			[1, 0, 0],
			[NaN, 0, 0],
			[1.2, 0, 0.3]
		],
		selected: 1,
		hover: 1
	});
	assert.equal(broken.hit(300, 200), 0);
	assert.equal(draw({}, mockCanvas(0, 0)).hit(0, 0), -1);
});

test('does not change its input', () => {
	const track = arch();
	const copy = structuredClone(track);
	draw({ track });
	assert.deepEqual(track, copy);
});

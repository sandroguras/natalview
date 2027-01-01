// rainbow70.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { rainbow70 } from './rainbow70.mjs';

const RAD = Math.PI / 180;
const T27 = Math.tan(27 * RAD);

function mockCanvas(width, height) {
	const log = [];
	const fills = [];
	const texts = [];
	const state = { depth: 0, minDepth: 0 };
	let path = [];
	const ctx = {
		fillStyle: '',
		strokeStyle: '',
		font: '',
		lineWidth: 1,
		globalAlpha: 1,
		globalCompositeOperation: 'source-over'
	};
	const effects = {
		beginPath: () => (path = []),
		moveTo: (x, y) => path.push([x, y]),
		lineTo: (x, y) => path.push([x, y]),
		fill: () => fills.push({ style: ctx.fillStyle, path }),
		fillText: (text, x, y) => texts.push({ text, x, y }),
		save: () => state.depth++,
		restore: () => (state.minDepth = Math.min(state.minDepth, --state.depth))
	};
	for (const name of [
		'setTransform',
		'clearRect',
		'fillRect',
		'rect',
		'arc',
		'clip',
		'closePath',
		'stroke',
		'beginPath',
		'moveTo',
		'lineTo',
		'fill',
		'fillText',
		'save',
		'restore'
	]) {
		ctx[name] = (...args) => {
			log.push([name, ...args]);
			effects[name]?.(...args);
		};
	}
	ctx.measureText = (text) => ({ width: text.length * 6 });
	ctx.createLinearGradient = (...args) => {
		log.push(['createLinearGradient', ...args]);
		return { addColorStop() {} };
	};
	const canvas = {
		clientWidth: width,
		clientHeight: height,
		width: 0,
		height: 0,
		getContext: () => ctx
	};
	return { canvas, log, fills, texts, state };
}

// Independent projection from spherical trigonometry.
function expected(width, height, view, mark) {
	const da = (mark.az - view.az - (view.roll ?? 0)) * RAD;
	const e = mark.alt * RAD;
	const t = (view.tilt ?? 0) * RAD;
	const facing = Math.sin(t) * Math.sin(e) + Math.cos(t) * Math.cos(e) * Math.cos(da);
	const k = Math.min(width, height) / 2 / T27 / (1 + facing);
	return [
		width / 2 + k * Math.cos(e) * Math.sin(da),
		height / 2 - k * (Math.cos(t) * Math.sin(e) - Math.sin(t) * Math.cos(e) * Math.cos(da))
	];
}

function scene(az = 80, alt = -12) {
	const side = Math.acos(Math.cos(42 * RAD) / Math.cos(alt * RAD)) / RAD;
	return {
		az,
		alt,
		dark: true,
		below: true,
		secondary: true,
		marks: [
			{ az, alt, label: 'Antisolar point' },
			{ az, alt: alt + 42, label: 'Bow apex' },
			{ az: az - side, alt: 0, label: 'Left crossing' },
			{ az: az + side, alt: 0, label: 'Right crossing' }
		]
	};
}

const SIZES = [
	[220, 220],
	[220, 400],
	[320, 480],
	[390, 620],
	[600, 500],
	[768, 640],
	[950, 620]
];

function stripNear(fills, width, height, target) {
	const strips = fills
		.filter((fill) => fill.path.length > 200)
		.map((fill) => {
			const radii = fill.path.map(([x, y]) => Math.hypot(x - width / 2, y - height / 2));
			const mean = radii.reduce((sum, r) => sum + r, 0) / radii.length;
			const rho = (2 * Math.atan((mean * T27) / (Math.min(width, height) / 2))) / RAD;
			return { rho, rgba: fill.style.match(/[\d.]+/g).map(Number) };
		});
	return strips.sort((a, b) => Math.abs(a.rho - target) - Math.abs(b.rho - target))[0];
}

test('sets the backing store from the device pixel ratio', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', {
		value: 2,
		configurable: true,
		writable: true
	});
	try {
		const { canvas, log } = mockCanvas(320, 480);
		rainbow70(canvas, scene());
		assert.deepEqual([canvas.width, canvas.height], [640, 960]);
		assert.deepEqual(log[0], ['setTransform', 2, 0, 0, 2, 0, 0]);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

for (const [width, height] of SIZES) {
	test(`hits every projected mark at ${width}x${height}`, () => {
		for (const move of [{}, { roll: 6, tilt: 5 }, { roll: -5, tilt: -6 }]) {
			const view = { ...scene(), ...move };
			const hit = rainbow70(mockCanvas(width, height).canvas, view);
			view.marks.forEach((mark, i) => {
				const [x, y] = expected(width, height, view, mark);
				assert.equal(hit(x, y), i, `${mark.label} ${JSON.stringify(move)}`);
				assert.equal(hit(x + 4, y - 4), i, `${mark.label} near its centre`);
			});
		}
	});

	test(`keeps labels apart and inside at ${width}x${height}`, () => {
		const { canvas, texts } = mockCanvas(width, height);
		const view = scene();
		const hit = rainbow70(canvas, view);
		const names = view.marks.map((mark) => mark.label);
		const labels = texts.filter(({ text }) => names.includes(text));
		assert.equal(labels.length, names.length);
		labels.forEach((a, i) => {
			const aw = a.text.length * 6;
			assert.ok(a.x >= 0 && a.x + aw <= width && a.y >= 0 && a.y <= height);
			assert.equal(hit(a.x + aw / 2, a.y), names.indexOf(a.text), 'label is clickable');
			for (const b of labels.slice(i + 1)) {
				const apart = a.x + aw <= b.x || b.x + b.text.length * 6 <= a.x || Math.abs(a.y - b.y) >= 14;
				assert.ok(apart, `${a.text} overlaps ${b.text}`);
			}
		});
	});
}

test('misses empty sky, outside points and invalid coordinates', () => {
	const hit = rainbow70(mockCanvas(600, 500).canvas, scene());
	for (const [x, y] of [
		[2, 2],
		[598, 498],
		[-1, 20],
		[601, 20],
		[NaN, 20],
		[20, Infinity]
	]) {
		assert.equal(hit(x, y), -1);
	}
});

test('compass headings wrap across north', () => {
	const view = { ...scene(359, 0), marks: [{ az: 4, alt: 10, label: 'Wrapped' }] };
	const hit = rainbow70(mockCanvas(400, 400).canvas, view);
	const [x, y] = expected(400, 400, view, view.marks[0]);
	assert.ok(x > 200 && y < 200);
	assert.equal(hit(x, y), 0);
});

test('hidden marks below the horizon cannot be hit', () => {
	const view = { ...scene(), below: false };
	const { canvas, texts } = mockCanvas(600, 600);
	const hit = rainbow70(canvas, view);
	assert.equal(hit(...expected(600, 600, view, view.marks[0])), -1);
	assert.equal(hit(...expected(600, 600, view, view.marks[1])), 1);
	assert.equal(hit(...expected(600, 600, view, view.marks[2])), 2);
	assert.ok(!texts.some(({ text }) => text === 'Antisolar point'));
});

test('marks outside the view are not clickable', () => {
	const view = { ...scene(), roll: 180 };
	const hit = rainbow70(mockCanvas(400, 400).canvas, view);
	for (let x = 0; x <= 400; x += 20) {
		for (let y = 0; y <= 400; y += 20) assert.equal(hit(x, y), -1);
	}
});

for (const dark of [true, false]) {
	test(`orders both spectra correctly in ${dark ? 'dark' : 'light'} mode`, () => {
		const { canvas, fills } = mockCanvas(600, 600);
		rainbow70(canvas, { dark, alt: 0, az: 90, marks: [], secondary: true, below: false });
		const at = (rho) => {
			const strip = stripNear(fills, 600, 600, rho);
			assert.ok(Math.abs(strip.rho - rho) < 0.15, `strip at ${rho}, found ${strip.rho}`);
			return strip.rgba;
		};
		for (const red of [41.9, 51.1]) assert.ok(at(red)[0] > at(red)[2] + 60);
		for (const violet of [40.1, 53.9]) assert.ok(at(violet)[2] > at(violet)[0] + 40);
		assert.ok(at(41)[3] > at(52.5)[3] * 1.5, 'secondary bow is fainter');
	});
}

test('secondary=false removes the outer bow', () => {
	const { canvas, fills } = mockCanvas(600, 600);
	rainbow70(canvas, { alt: 0, az: 90, secondary: false });
	assert.ok(stripNear(fills, 600, 600, 52.5).rho < 50.6);
});

test('draws thousands of deterministic drops', () => {
	const first = mockCanvas(640, 640);
	const second = mockCanvas(640, 640);
	rainbow70(first.canvas, scene());
	rainbow70(second.canvas, scene());
	assert.ok(first.log.filter(([name]) => name === 'rect').length > 2000);
	assert.deepEqual(first.log, second.log);
});

test('selection and hover change the drawing, not the hit positions', () => {
	const plain = mockCanvas(500, 500);
	rainbow70(plain.canvas, scene());
	for (const state of [{ selected: 1 }, { hover: 1 }]) {
		const active = mockCanvas(500, 500);
		const view = { ...scene(), ...state };
		const hit = rainbow70(active.canvas, view);
		assert.ok(active.fills.length > plain.fills.length);
		assert.equal(hit(...expected(500, 500, view, view.marks[1])), 1);
	}
});

test('stays finite and balanced at every orientation', () => {
	for (const roll of [-180, -126, -60, 0, 90, 138, 180]) {
		for (const tilt of [-90, -45, -0.02, 0, 0.1, 60, 90]) {
			const { canvas, log, state } = mockCanvas(390, 700);
			rainbow70(canvas, { ...scene(), roll, tilt });
			for (const [name, ...args] of log) {
				for (const value of args) {
					if (typeof value === 'number') assert.ok(Number.isFinite(value), name);
				}
				if (name === 'arc') assert.ok(args[2] >= 0);
			}
			assert.equal(state.depth, 0);
			assert.equal(state.minDepth, 0);
		}
	}
});

test('handles missing options and an unsized canvas', () => {
	assert.equal(rainbow70(mockCanvas(0, 0).canvas, scene())(0, 0), -1);
	assert.equal(rainbow70(mockCanvas(300, 300).canvas)(150, 150), -1);
});

test('shortens long labels on narrow screens', () => {
	const { canvas, texts } = mockCanvas(220, 320);
	const label = 'A very long translated marker label that cannot fit on a phone';
	rainbow70(canvas, { az: 10, alt: 0, marks: [{ az: 10, alt: 20, label }] });
	const drawn = texts.find(({ text }) => text.endsWith('…'));
	assert.ok(drawn);
	assert.ok(drawn.x >= 0 && drawn.x + drawn.text.length * 6 <= 220);
});

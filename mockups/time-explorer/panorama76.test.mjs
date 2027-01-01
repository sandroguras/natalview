// panorama76.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { panorama76, projector76 } from './panorama76.mjs';

const RAD = Math.PI / 180;
const SIZES = [
	[220, 220],
	[220, 480],
	[320, 568],
	[480, 320],
	[768, 1024],
	[950, 220],
	[950, 600]
];
const SIGNS = [
	'Aries',
	'Taurus',
	'Gemini',
	'Cancer',
	'Leo',
	'Virgo',
	'Libra',
	'Scorpio',
	'Sagittarius',
	'Capricorn',
	'Aquarius',
	'Pisces'
];

// Synthetic ecliptic: rises due east and culminates due south at altitude 50.
function onBelt(longitude) {
	const l = longitude * RAD;
	const x = Math.cos(l);
	const y = -Math.cos(50 * RAD) * Math.sin(l);
	const z = Math.sin(50 * RAD) * Math.sin(l);
	return { az: (Math.atan2(x, y) / RAD + 360) % 360, alt: Math.asin(z) / RAD };
}

const BELT = Array.from({ length: 361 }, (_, i) => onBelt(i));
const STARS = Array.from({ length: 80 }, (_, i) => ({
	az: (i * 137.5) % 360,
	alt: -85 + (i * 170) / 79,
	mag: (i % 7) - 1
}));

const makeMarks = () => [
	{ ...onBelt(60), name: 'Sun', label: 'Sun 0° Gemini', color: '#ffc84a', glyph: '☉' },
	{ ...onBelt(90), name: 'Saturn', label: 'Saturn 0° Cancer', color: '#d8bd86', glyph: '♄' },
	{ ...onBelt(120), name: 'Node', label: 'Node 0° Leo', color: '#99aadd', glyph: '☊' },
	{ ...onBelt(75), name: 'Venus', label: 'Natal Venus 15° Gemini', natal: true },
	{ ...onBelt(105), name: 'Mars', label: 'Natal Mars 15° Cancer', natal: true }
];

function fakeCanvas(width, height) {
	const texts = [];
	const state = {};
	const ctx = new Proxy(state, {
		set(target, key, value) {
			target[key] = value;
			return true;
		},
		get(target, key) {
			if (key in target) return target[key];
			if (key === 'measureText') return (text) => ({ width: String(text).length * 6 });
			if (key === 'fillText') return (text) => texts.push(text);
			return (...args) => {
				for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), String(key));
				return { addColorStop() {} };
			};
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, texts, getContext: () => ctx };
}

function render(width, height, extra = {}) {
	const canvas = fakeCanvas(width, height);
	const options = {
		dark: true,
		roll: 180,
		tilt: 25,
		zoom: 1,
		marks: makeMarks(),
		stars: STARS,
		belt: BELT,
		signs: SIGNS,
		hover: -1,
		selected: -1,
		labels: true,
		grid: true,
		...extra
	};
	const hit = panorama76(canvas, options);
	const view = projector76(width, height, options.roll, options.tilt, options.zoom);
	return { canvas, hit, view, marks: options.marks };
}

function close(actual, expected, tolerance = 1e-6) {
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be near ${expected}`);
}

function checkBoxes(boxes, width, height) {
	boxes.forEach((a, i) => {
		assert.ok(a.x >= 0 && a.y >= 0, 'label starts inside the canvas');
		assert.ok(a.x + a.w <= width && a.y + a.h <= height, 'label ends inside the canvas');
		for (const b of boxes.slice(i + 1)) {
			const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
			assert.ok(apart, `labels ${a.index} and ${b.index} overlap`);
		}
	});
}

for (const [width, height] of SIZES) {
	test(`projection at ${width}x${height}`, () => {
		const centre = projector76(width, height, 180, 25, 1).project(180, 25);
		close(centre.x, width / 2);
		close(centre.y, height / 2);

		const level = projector76(width, height, 0, 0, 1);
		const half = Math.min(width, height) / 2;
		const east = level.project(52.5, 0);
		const high = level.project(0, 52.5);
		close(east.x, width / 2 + half);
		close(east.y, height / 2);
		close(high.x, width / 2);
		close(high.y, height / 2 - half);
	});

	test(`markers and labels at ${width}x${height}`, () => {
		const { hit, view, marks } = render(width, height);
		marks.forEach((mark, index) => {
			const p = view.project(mark.az, mark.alt);
			assert.equal(hit(p.x, p.y), index);
		});
		for (const box of hit.boxes) assert.equal(hit(box.x + box.w / 2, box.y + box.h / 2), box.index);
		checkBoxes(hit.boxes, width, height);
		assert.equal(hit(1, 1), -1);
		assert.equal(hit(-5, 10), -1);
		assert.equal(hit(width + 1, 10), -1);
	});

	test(`focused labels at ${width}x${height}`, () => {
		const { hit } = render(width, height, { labels: false, selected: 1, hover: 3 });
		assert.deepEqual(hit.boxes.map((box) => box.index).sort(), [1, 3]);
		checkBoxes(hit.boxes, width, height);
	});
}

test('azimuth wraps through north', () => {
	const a = projector76(480, 320, 359, 10, 1).project(1, 20);
	const b = projector76(480, 320, 0, 10, 1).project(2, 20);
	const c = projector76(480, 320, -1, 10, 1).project(361, 20);
	for (const p of [b, c]) {
		close(a.x, p.x);
		close(a.y, p.y);
	}
});

test('poles stay finite and the antipode is undefined', () => {
	for (const tilt of [-90, 90]) {
		for (const az of [0, 90, 215]) {
			const p = projector76(480, 320, 40, tilt, 1).project(az, tilt);
			close(p.x, 240);
			close(p.y, 160);
		}
	}
	assert.equal(projector76(480, 320, 40, 20, 1).project(220, -20), null);
});

test('zoom scales the view and stays within its limits', () => {
	const scale = (zoom) => projector76(480, 320, 0, 0, zoom).scale;
	close(scale(2), scale(1) * 2);
	close(scale(99), scale(2.5));
	close(scale(0.1), scale(0.55));
});

test('hidden marks are neither drawn nor hit, and later indices are kept', () => {
	const marks = makeMarks();
	marks[0].hidden = true;
	const { canvas, hit, view } = render(480, 320, { marks, selected: 0 });
	const hidden = view.project(marks[0].az, marks[0].alt);
	const shown = view.project(marks[2].az, marks[2].alt);
	assert.notEqual(hit(hidden.x, hidden.y), 0);
	assert.equal(hit(shown.x, shown.y), 2);
	assert.ok(hit.boxes.every((box) => box.index !== 0));
	assert.ok(!canvas.texts.includes(marks[0].label));
});

test('labels off leaves only focused text', () => {
	const none = render(768, 600, { labels: false });
	assert.equal(none.hit.boxes.length, 0);
	const one = render(768, 600, { labels: false, selected: 2, hover: 2 });
	assert.deepEqual(
		one.hit.boxes.map((box) => box.index),
		[2]
	);
	assert.ok(one.canvas.texts.includes('Node 0° Leo'));
	assert.ok(!one.canvas.texts.includes('Sun 0° Gemini'));
});

test('a long label is shortened to fit a narrow canvas', () => {
	const marks = [{ az: 180, alt: 25, name: 'Moon', label: 'A very long translated label '.repeat(4), color: '#ccc' }];
	const { hit } = render(220, 320, { marks, selected: 0 });
	assert.equal(hit.boxes.length, 1);
	checkBoxes(hit.boxes, 220, 320);
});

test('every heading, tilt, zoom and theme renders finite geometry', () => {
	for (const dark of [true, false]) {
		for (const tilt of [-90, -45, -1, -0.0001, 0, 0.5, 30, 90]) {
			for (const roll of [0, 180, 359.9]) {
				for (const zoom of [0.55, 1, 2.5]) {
					const { hit } = render(320, 480, { dark, tilt, roll, zoom, selected: 1 });
					checkBoxes(hit.boxes, 320, 480);
				}
			}
		}
	}
});

test('backing store follows the device pixel ratio', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const { canvas, hit, view, marks } = render(320, 480);
		assert.equal(canvas.width, 640);
		assert.equal(canvas.height, 960);
		const p = view.project(marks[1].az, marks[1].alt);
		assert.equal(hit(p.x, p.y), 1);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});

test('empty options and an unsized canvas are safe', () => {
	assert.equal(panorama76(fakeCanvas(320, 240), {})(160, 120), -1);
	assert.equal(panorama76(fakeCanvas(0, 0), { marks: makeMarks() })(0, 0), -1);
});

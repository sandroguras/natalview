// lifetime54.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { globe54, layout54, lifetime54 } from './lifetime54.mjs';

const START = 2447892.5;
const END = START + 90 * 365.2425;
const MID = (START + END) / 2;
const SIGNS = [...'♈♉♊♋♌♍♎♏♐♑♒♓'];

function near(actual, expected, tolerance = 1e-9) {
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);
}

function checkNumbers(name, values) {
	for (const value of values) {
		if (typeof value === 'number') assert.ok(Number.isFinite(value), `${name} received ${value}`);
		if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined|Infinity/);
	}
}

function fakeCanvas(width, height) {
	const calls = [];
	const gradient = {
		addColorStop(stop, color) {
			assert.ok(stop >= 0 && stop <= 1);
			checkNumbers('addColorStop', [stop, color]);
		}
	};
	const special = {
		measureText: (text) => ({ width: String(text).length * 6 }),
		createLinearGradient: (...args) => (checkNumbers('linear', args), gradient),
		createRadialGradient: (...args) => {
			checkNumbers('radial', args);
			assert.ok(args[2] >= 0 && args[5] >= 0);
			return gradient;
		}
	};
	const ctx = new Proxy(special, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				checkNumbers(String(key), args);
				if (key === 'arc') assert.ok(args[2] >= 0);
				if (key === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0);
				calls.push([key, ...args]);
			};
		},
		set(target, key, value) {
			checkNumbers(String(key), [value]);
			target[key] = value;
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: () => ctx };
}

function event(changes = {}) {
	return {
		jd: MID,
		lon: 0,
		lunar: false,
		kind: 'total',
		track: [],
		nearest: null,
		contact: false,
		label: '12 Aug 2026',
		...changes
	};
}

function options(changes = {}) {
	return {
		roll: 0,
		tilt: 20,
		dark: true,
		events: [],
		selected: -1,
		hover: -1,
		land: [
			[
				[-20, 10],
				[0, 30],
				[30, 20],
				[120, 10],
				[200, -10]
			]
		],
		lat: 41.7,
		lng: 44.8,
		start: START,
		end: END,
		at: MID,
		points: [
			{ lon: 12, name: 'Sun' },
			{ lon: 14, name: 'Mercury' },
			{ lon: 200, name: 'Moon' }
		],
		signs: SIGNS,
		...changes
	};
}

test('globe projection is centred, oriented and unit length', () => {
	const project = globe54(35, 25);
	const centre = project(35, 25);
	near(centre[0], 0);
	near(centre[1], 0);
	near(centre[2], 1);
	near(project(215, -25)[2], -1);
	assert.ok(project(45, 25)[0] > 0, 'east is right');
	assert.ok(project(35, 40)[1] > 0, 'north is up');
	for (const [lng, lat] of [
		[0, 0],
		[179, 80],
		[-120, -45],
		[540, 12]
	]) {
		near(Math.hypot(...project(lng, lat)), 1);
	}
});

test('globe tilt is limited to 85 degrees', () => {
	assert.deepEqual(globe54(0, 120)(10, 20), globe54(0, 85)(10, 20));
	assert.deepEqual(globe54(0, -120)(10, 20), globe54(0, -85)(10, 20));
});

test('cylinder follows the requested proportions, time direction and rotation', () => {
	const g = layout54(700, 700, START, END);
	near(g.radius / g.r, 1.65);
	near(g.depth / g.radius, 0.28);
	near((g.base - g.top) / g.r, 2.4);
	near(g.yAt(START), g.base);
	near(g.yAt(END), g.top);
	const front = g.place(80, MID, 80);
	near(front.x, g.cx);
	near(front.z, 1);
	near(g.place(170, MID, 80).x, g.cx + g.radius);
	near(g.place(260, MID, 80).z, -1);
});

test('all supported sizes and themes render with finite values', () => {
	const track = [
		[-60, 50],
		[-20, 45],
		[20, 35],
		[70, 10],
		[150, -20]
	];
	const events = [
		event({ track, nearest: [20, 35], contact: true }),
		event({ jd: START, lon: 95, kind: 'annular', track }),
		event({ jd: END, lon: 181, lunar: true, kind: 'penumbral' }),
		event({ jd: MID + 900, lon: 300, kind: 'partial', label: 'A long localized date '.repeat(8) })
	];
	for (const [width, height] of [
		[230, 300],
		[320, 420],
		[600, 600],
		[950, 760]
	]) {
		for (const dark of [true, false]) {
			for (const [roll, tilt] of [
				[0, 0],
				[-170, 85],
				[725, -85]
			]) {
				for (let selected = -1; selected < events.length; selected++) {
					const canvas = fakeCanvas(width, height);
					const hit = lifetime54(
						canvas,
						options({ events, dark, roll, tilt, selected, hover: (selected + 1) % events.length })
					);
					assert.equal(typeof hit, 'function');
					assert.ok(canvas.calls.length > 100);
				}
			}
		}
	}
});

test('empty data and an unknown site still render', () => {
	const canvas = fakeCanvas(320, 400);
	const hit = lifetime54(
		canvas,
		options({ land: [], points: [], signs: [], lat: undefined, lng: undefined, at: undefined })
	);
	assert.equal(hit(160, 200), -1);
});

test('rendering is deterministic', () => {
	const a = fakeCanvas(500, 500);
	const b = fakeCanvas(500, 500);
	const settings = options({ events: [event()], selected: 0 });
	lifetime54(a, settings);
	lifetime54(b, settings);
	assert.deepEqual(a.calls, b.calls);
});

test('coasts behind the globe add nothing to the drawing', () => {
	const empty = fakeCanvas(500, 500);
	const rear = fakeCanvas(500, 500);
	lifetime54(empty, options({ tilt: 0, land: [] }));
	lifetime54(
		rear,
		options({
			tilt: 0,
			land: [
				[
					[170, 0],
					[180, 10],
					[190, 0]
				]
			]
		})
	);
	assert.deepEqual(rear.calls, empty.calls);
});

test('backing store follows the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const canvas = fakeCanvas(400, 450);
		lifetime54(canvas, options());
		assert.equal(canvas.width, 800);
		assert.equal(canvas.height, 900);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('hits return original event indices in CSS coordinates', () => {
	const roll = 40;
	const events = [
		event({ jd: START - 100, lon: roll }),
		event({ lon: roll }),
		event({ jd: START + 4000, lon: roll + 60 }),
		event({ jd: END - 4000, lon: roll + 110, lunar: true })
	];
	const g = layout54(600, 600, START, END);
	const hit = lifetime54(fakeCanvas(600, 600), options({ events, roll }));
	for (const index of [1, 2, 3]) {
		const p = g.place(events[index].lon, events[index].jd, roll);
		assert.equal(hit(p.x, p.y), index);
		assert.equal(hit(p.x + 4, p.y - 3), index);
	}
	assert.equal(hit(2, 2), -1);
	assert.equal(hit(NaN, 20), -1);
});

test('front dots win, and dots behind the globe need to be selected', () => {
	const g = layout54(600, 600, START, END);
	const rear = event({ lon: 180 });
	const p = g.place(180, MID, 0);
	assert.equal(lifetime54(fakeCanvas(600, 600), options({ events: [rear] }))(p.x, p.y), -1);
	assert.equal(lifetime54(fakeCanvas(600, 600), options({ events: [rear], selected: 0 }))(p.x, p.y), 0);

	const back = event({ lon: 100 });
	const q = g.place(100, MID, 0);
	const frontLon = 80;
	const shift = ((g.place(frontLon, MID, 0).y - q.y) / (g.base - g.top)) * g.span;
	const front = event({ lon: frontLon, jd: MID + shift });
	const hit = lifetime54(fakeCanvas(600, 600), options({ events: [back, front] }));
	assert.equal(hit(q.x, q.y), 1);
});

test('current hoop follows the UTC year through New Year’s Eve', () => {
	const canvas = fakeCanvas(480, 450);
	lifetime54(canvas, options({ at: Date.UTC(2026, 11, 31, 22) / 86400000 + 2440587.5 }));
	const marker = canvas.calls.find(([k, , x]) => k === 'fillText' && x > 400);
	assert.equal(marker?.[1], '2026');
});

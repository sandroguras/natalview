// orbit36.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { assignLanes, camera, earthFrame, ecliptic, norm, orbit36, visibleRuns } from './orbit36.mjs';

const EPS = 23.4393,
	RAD = Math.PI / 180;
const signs = [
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
const glyphs = ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '♇'];
const planets = glyphs.map((glyph, i) => ({ lon: i * 36, glyph, color: '#d9a441' }));
const land = [
	[
		[-30, 10],
		[0, 20],
		[40, 30],
		[90, 35],
		[150, 40],
		[-160, 45]
	],
	[
		[10, -20],
		[20, -30],
		[10, -20]
	]
];
const dot = (a, b) => a.reduce((sum, n, i) => sum + n * b[i], 0);
const close = (actual, expected) => {
	assert.equal(actual.length, expected.length);
	actual.forEach((n, i) => assert.ok(Math.abs(n - expected[i]) < 1e-9, `${actual} should be near ${expected}`));
};

function render(options = {}, width = 600, height = width) {
	const calls = [],
		state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				calls.push({ name: key, args, font: target.font });
				if (key === 'createRadialGradient') {
					return { addColorStop: (...stop) => calls.push({ name: 'addColorStop', args: stop }) };
				}
				if (key === 'measureText') return { width: 10 };
				return undefined;
			};
		},
		set(target, key, value) {
			target[key] = value;
			calls.push({ name: `set ${String(key)}`, args: [value] });
			return true;
		}
	});
	const canvas = { clientWidth: width, clientHeight: height, width: 300, height: 150, getContext: () => ctx };
	const hit = orbit36(canvas, {
		planets,
		land,
		signs,
		lat: 41.7,
		lng: 44.8,
		ramc: 50,
		eps: EPS,
		asc: 95,
		...options
	});
	const texts = calls.filter((call) => call.name === 'fillText');
	return { canvas, calls, texts, hit };
}

function scan(hit, dx, dy) {
	const found = new Set();
	for (let step = 0; step <= 300; step += 2) found.add(hit(300 + dx * step, 300 + dy * step));
	found.delete(-1);
	return [...found];
}

test('angles wrap and ecliptic longitude runs anticlockwise', () => {
	assert.equal(norm(-30), 330);
	assert.equal(norm(750), 30);
	close(ecliptic(90), [0, 1, 0]);
});

test('equatorial positions turn into the ecliptic frame', () => {
	const geo = earthFrame(0, EPS);
	close(geo(0, 90), [0, Math.sin(EPS * RAD), Math.cos(EPS * RAD)]);
	close(geo(0, 0), [1, 0, 0]);
	// The solstice point lies on the ecliptic at 90 degrees.
	close(geo(90, EPS), [0, 1, 0]);
});

test('observer right ascension equals RAMC at any geographic longitude', () => {
	close(earthFrame(50 - 44.8, EPS)(44.8, 41.7), earthFrame(0, EPS)(50, 41.7));
});

test('the ascendant lies on the eastern horizon', () => {
	const ramc = 50,
		lat = 41.7,
		lng = 44.8,
		geo = earthFrame(ramc - lng, EPS);
	const asc =
		Math.atan2(
			Math.cos(ramc * RAD),
			-(Math.sin(ramc * RAD) * Math.cos(EPS * RAD) + Math.tan(lat * RAD) * Math.sin(EPS * RAD))
		) / RAD;
	assert.ok(Math.abs(dot(geo(lng, lat), ecliptic(asc))) < 1e-9);
	assert.ok(dot(geo(lng + 90, 0), ecliptic(asc)) > 0);
});

test('the camera is right-handed and keeps lengths', () => {
	close(camera(0, 90)([1, 0, 0]), [1, 0, 0]);
	close(camera(0, 90)([0, 1, 0]), [0, 1, 0]);
	close(camera(0, 0)([0, 0, 1]), [0, 1, 0]);
	close(camera(0, 0)([0, -1, 0]), [0, 0, 1]);
	close(camera(90, 90)([1, 0, 0]), [0, 1, 0]);
	const turned = camera(73, 34)([0.2, -0.5, 0.7]);
	assert.ok(Math.abs(dot(turned, turned) - 0.78) < 1e-9);
});

test('surface lines stop at the limb', () => {
	const runs = visibleRuns([
		[0, 0, 1],
		[1, 0, -1]
	]);
	assert.equal(runs.length, 1);
	close(runs[0][1], [1, 0]);
	assert.deepEqual(
		visibleRuns([
			[0, 0, -1],
			[1, 0, -1]
		]),
		[]
	);
	assert.equal(
		visibleRuns([
			[0, 0, 1],
			[1, 0, -1],
			[0, 1, 1]
		]).length,
		2
	);
});

test('close planets use separate lanes, including across 0 Aries', () => {
	assert.deepEqual(assignLanes([10, 12, 14]), [0, 1, 2]);
	assert.deepEqual(assignLanes([10, 100, 200]), [0, 0, 0]);
	const wrapped = assignLanes([359, 1]);
	assert.notEqual(wrapped[0], wrapped[1]);
});

test('backing store follows the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const { canvas, calls } = render({}, 320, 280);
		assert.deepEqual([canvas.width, canvas.height], [640, 560]);
		assert.deepEqual(calls.find((call) => call.name === 'setTransform').args, [2, 0, 0, 2, 0, 0]);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('names, glyphs and finite geometry in both themes and at all sizes', () => {
	for (const width of [240, 320, 900]) {
		for (const dark of [true, false]) {
			for (const coast of [[], land]) {
				for (const tilt of [0, 34, 90]) {
					const { calls, texts } = render({ dark, tilt, land: coast, selected: 2, hover: null }, width);
					const written = texts.map((call) => call.args[0].replace('\uFE0E', ''));
					for (const text of [...signs, ...glyphs]) {
						assert.equal(
							written.filter((item) => item === text).length,
							1,
							`${text} at ${width}px, tilt ${tilt}`
						);
					}
					for (const call of calls) {
						for (const value of call.args) {
							if (typeof value === 'number')
								assert.ok(Number.isFinite(value), `${call.name} got ${value}`);
							if (typeof value === 'string')
								assert.ok(!/NaN|undefined/.test(value), `${call.name} got ${value}`);
						}
					}
				}
			}
		}
	}
});

test('themes use different backgrounds', () => {
	const background = (dark) => render({ dark }).calls.find((call) => call.name === 'addColorStop').args[1];
	assert.notEqual(background(true), background(false));
});

test('the rising sign comes from zodiac longitude, whatever the offset', () => {
	for (const offset of [0, 24]) {
		const bold = render({ asc: 95, offset }).texts.filter((call) => call.font.startsWith('700'));
		assert.deepEqual(
			bold.map((call) => call.args[0]),
			['Cancer']
		);
	}
});

test('hits follow longitude, offset and roll', () => {
	assert.deepEqual(scan(render({ tilt: 90 }).hit, 1, 0), [0]);
	assert.deepEqual(scan(render({ tilt: 90 }).hit, -1, 0), [5]);
	assert.deepEqual(scan(render({ tilt: 90, offset: 90 }).hit, 0, -1), [0]);
	assert.deepEqual(scan(render({ tilt: 90, roll: 90 }).hit, 0, -1), [0]);
});

test('hits miss empty space', () => {
	const { hit } = render();
	assert.equal(hit(0, 0), -1);
	assert.equal(hit(300, 300), -1);
	assert.equal(render({ planets: [] }).hit(300, 300), -1);
});

test('the globe blocks planets behind it', () => {
	const behind = { lon: 90, glyph: '☉', color: '#d9a441' },
		before = { lon: 270, glyph: '☽', color: '#cccccc' };
	assert.equal(render({ tilt: 0, planets: [behind] }).hit(300, 300), -1);
	assert.equal(render({ tilt: 0, planets: [behind, before] }).hit(300, 300), 1);
});

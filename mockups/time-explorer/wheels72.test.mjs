// wheels72.test.mjs
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { wheels72 } from './wheels72.mjs';

const RAD = Math.PI / 180;
const RADII = [0.42, 0.6, 0.79, 1];
const COLORS = ['#ffcf70', '#9ed0ff', '#ff9d8a', '#c6b0ff'];

beforeEach(() => {
	globalThis.devicePixelRatio = 2;
});

function fakeCanvas(width, height = width) {
	const calls = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			if (key === 'measureText') return (text) => ({ width: Array.from(text).length * 7 });
			return (...args) => {
				calls.push([key, ...args]);
				if (key === 'createRadialGradient') {
					return { addColorStop: (...stop) => calls.push(['addColorStop', ...stop]) };
				}
			};
		},
		set(target, key, value) {
			target[key] = value;
			calls.push([`set ${String(key)}`, typeof value === 'object' ? 'gradient' : value]);
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: () => ctx };
}

function makeRings(hidden = []) {
	return RADII.map((radius, i) => {
		const lean = (i * 37 + 12) * RAD;
		return {
			name: `Ring ${i}`,
			u: [1, 0, 0],
			v: [0, Math.cos(lean), Math.sin(lean)],
			radius,
			hidden: hidden.includes(i)
		};
	});
}

function makeMarks() {
	return Array.from({ length: 170 }, (_, i) => ({
		ring: i % 4,
		angle: (i * 137.508) % 360,
		name: `Marker ${i}`,
		glyph: i < 10 ? '☉☽☿♀♂♃♄♅♆♇'[i] : '♈♉♊♋♌♍♎♏♐♑♒♓'[i % 12],
		color: COLORS[i % 4],
		mag: -1.4 + (i % 13) * 0.5,
		planet: i < 10
	}));
}

const flatRing = { name: 'Flat', u: [1, 0, 0], v: [0, 1, 0], radius: 1, hidden: false };
const star = (angle, extra = {}) => ({
	ring: 0,
	angle,
	name: `Star ${angle}`,
	glyph: '♌',
	color: '#ffd27a',
	mag: 1,
	planet: false,
	...extra
});
const base = { dark: true, selected: -1, hover: -1, roll: 0, tilt: 90, zoom: 1 };

// An independent copy of the agreed camera contract.
function project(ring, angle, { roll, tilt, zoom }, width, height = width) {
	const a = angle * RAD;
	const r = roll * RAD;
	const t = tilt * RAD;
	const p = ring.u.map((u, i) => ring.radius * (u * Math.cos(a) + ring.v[i] * Math.sin(a)));
	const scale = Math.min(width, height) * 0.42 * zoom;
	const across = -Math.sin(r) * p[0] + Math.cos(r) * p[1];
	const upward = -Math.sin(t) * Math.cos(r) * p[0] - Math.sin(t) * Math.sin(r) * p[1] + Math.cos(t) * p[2];
	return [width / 2 + scale * across, height / 2 - scale * upward];
}

function assertSafe(calls) {
	let depth = 0;
	for (const [name, ...args] of calls) {
		for (const value of args) {
			if (typeof value === 'number') assert.ok(Number.isFinite(value), `${name} got ${value}`);
			if (typeof value === 'string') assert.doesNotMatch(value, /NaN|undefined|Infinity/);
		}
		if (name === 'arc') assert.ok(args[2] >= 0, 'arc radius is not negative');
		if (name === 'set globalAlpha') assert.ok(args[0] >= 0 && args[0] <= 1);
		if (name === 'save') depth++;
		if (name === 'restore') depth--;
		assert.ok(depth >= 0, 'restore has a matching save');
	}
	assert.equal(depth, 0, 'canvas state is restored');
}

test('draws finite geometry from 220 to 950px in both themes', () => {
	for (const width of [220, 320, 390, 600, 768, 950]) {
		for (const dark of [true, false]) {
			for (const [roll, tilt, zoom] of [
				[0, 0, 1],
				[35, 24, 1],
				[-190, 90, 2.5],
				[720, -60, 0.6]
			]) {
				const canvas = fakeCanvas(width, Math.round(width * 1.1));
				const hit = wheels72(canvas, {
					dark,
					rings: makeRings(),
					marks: makeMarks(),
					selected: 3,
					hover: 40,
					roll,
					tilt,
					zoom
				});
				assert.equal(typeof hit, 'function');
				assert.ok(canvas.calls.length > 1000);
				assertSafe(canvas.calls);
			}
		}
	}
});

test('sets a sharp backing store and maps it to CSS pixels', () => {
	const canvas = fakeCanvas(320, 400);
	wheels72(canvas, { ...base, rings: [flatRing], marks: [] });
	assert.deepEqual([canvas.width, canvas.height], [640, 800]);
	assert.deepEqual(
		canvas.calls.find(([name]) => name === 'setTransform'),
		['setTransform', 2, 0, 0, 2, 0, 0]
	);
});

test('radius 1 spans 84% of the shorter side', () => {
	const hit = wheels72(fakeCanvas(500, 800), { ...base, rings: [flatRing], marks: [star(90)] });
	assert.equal(hit(250 + 210, 400), 0);
	assert.equal(hit(250 - 210, 400), -1);
});

test('hits markers at their projected position for any camera', () => {
	const marks = [0, 60, 120, 180, 240, 300].map((angle) => star(angle));
	const ring = makeRings()[3];
	for (const width of [220, 390, 950]) {
		for (const [roll, tilt, zoom] of [
			[0, 70, 1],
			[48, 65, 1],
			[-110, 80, 0.8]
		]) {
			const camera = { roll, tilt, zoom };
			const hit = wheels72(fakeCanvas(width), { ...base, ...camera, rings: [ring], marks });
			marks.forEach((mark, i) => {
				const [x, y] = project(ring, mark.angle, camera, width);
				// Skip a marker only if another one overlaps it on screen.
				const crowded = marks.some((other, j) => {
					const [ox, oy] = project(ring, other.angle, camera, width);
					return j !== i && Math.hypot(ox - x, oy - y) < 32;
				});
				if (!crowded) assert.equal(hit(x, y), i, `mark ${i} at ${width}px`);
			});
		}
	}
});

test('faint stars have a touch area on phones', () => {
	const marks = [star(0, { mag: 6 })];
	const hit = wheels72(fakeCanvas(320), { ...base, rings: [flatRing], marks });
	const [x, y] = project(flatRing, 0, base, 320);
	assert.equal(hit(x + 18, y), 0);
	assert.equal(hit(x + 40, y), -1);
});

test('misses empty space, outside points and invalid coordinates', () => {
	const hit = wheels72(fakeCanvas(390), { ...base, rings: [flatRing], marks: [star(0)] });
	for (const [x, y] of [
		[195, 195],
		[-1, 20],
		[391, 20],
		[NaN, 20],
		[20, undefined]
	]) {
		assert.equal(hit(x, y), -1);
	}
});

test('hidden rings remove their markers and selected labels', () => {
	const canvas = fakeCanvas(390);
	const rings = [{ ...flatRing, hidden: true }];
	const hit = wheels72(canvas, { ...base, rings, marks: [star(0)], selected: 0, hover: 0 });
	assert.equal(hit(...project(flatRing, 0, base, 390)), -1);
	assert.ok(!canvas.calls.some(([name]) => name === 'fillText'));
});

test('selected and hovered markers win when markers overlap', () => {
	const marks = [star(0), star(0), star(0)];
	const point = project(flatRing, 0, base, 390);
	for (const index of [0, 1, 2]) {
		for (const key of ['selected', 'hover']) {
			const hit = wheels72(fakeCanvas(390), { ...base, rings: [flatRing], marks, [key]: index });
			assert.equal(hit(...point), index);
		}
	}
});

test('labels stay inside the canvas, paint last and can be clicked', () => {
	const name = 'Zubeneschamali of the Northern Scales';
	for (const width of [220, 320, 950]) {
		for (const angle of [0, 90, 180, 270]) {
			const canvas = fakeCanvas(width);
			const marks = [star(angle, { name })];
			const hit = wheels72(canvas, { ...base, rings: [flatRing], marks, selected: 0 });
			const [, text, x, y] = canvas.calls.filter(([call]) => call === 'fillText').at(-1);
			const end = x + Array.from(text).length * 7;
			assert.ok(text === name || text.endsWith('…'));
			assert.ok(x >= 8 && end <= width - 8, `label fits at ${width}px`);
			assert.ok(y >= 8 && y <= width - 8);
			assert.equal(hit(x + 2, y), 0);
			assert.equal(hit(end - 2, y), 0);
		}
	}
});

test('separate selected and hovered labels are both clickable', () => {
	const canvas = fakeCanvas(390);
	const marks = [star(0, { name: 'Regulus' }), star(8, { name: 'Spica' })];
	const hit = wheels72(canvas, { ...base, rings: [flatRing], marks, selected: 0, hover: 1 });
	marks.forEach((mark, i) => {
		const drawn = canvas.calls.filter(([call, text]) => call === 'fillText' && text === mark.name);
		assert.equal(drawn.length, 1);
		assert.equal(hit(drawn[0][2] + 2, drawn[0][3]), i);
	});
});

test('the same frame is deterministic and leaves its input unchanged', () => {
	const options = { ...base, rings: makeRings([1]), marks: makeMarks(), selected: 4, tilt: 30 };
	const before = structuredClone(options);
	const first = fakeCanvas(390);
	const second = fakeCanvas(390);
	wheels72(first, options);
	wheels72(second, options);
	assert.deepEqual(first.calls, second.calls);
	assert.deepEqual(options, before);
});

test('handles an unmeasured canvas and incomplete markers', () => {
	assert.equal(wheels72(fakeCanvas(0), { ...base, rings: [], marks: [] })(0, 0), -1);
	const canvas = fakeCanvas(320);
	const marks = [star(NaN), star(0, { ring: 9 }), star(0, { mag: undefined })];
	const hit = wheels72(canvas, {
		...base,
		rings: [flatRing],
		marks,
		selected: null,
		hover: undefined,
		zoom: NaN
	});
	assertSafe(canvas.calls);
	assert.equal(hit(...project(flatRing, 0, base, 320)), 2);
});

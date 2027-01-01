// scale62.test.mjs
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { STAGES62, blend62, land62, layout62, project62, scale62, scene62, view62 } from './scale62.mjs';

const originalDpr = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
const setDpr = (value) =>
	Object.defineProperty(globalThis, 'devicePixelRatio', { value, configurable: true, writable: true });

afterEach(() => {
	if (originalDpr) Object.defineProperty(globalThis, 'devicePixelRatio', originalDpr);
	else delete globalThis.devicePixelRatio;
});

function fakeCanvas(width, height = width) {
	const log = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				log.push([key, ...args]);
				if (key !== 'createRadialGradient') return undefined;
				return { addColorStop: (...stop) => log.push(['addColorStop', ...stop]) };
			};
		},
		set(target, key, value) {
			target[key] = value;
			log.push(['set', key, typeof value === 'object' ? 'gradient' : value]);
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, log, getContext: () => ctx };
}

function render(options, width = 420, height = width) {
	const canvas = fakeCanvas(width, height);
	scale62(canvas, { roll: 24, tilt: 12, dark: true, index: 0, phase: 0, ...options });
	return canvas;
}

const calls = (canvas, name) => canvas.log.filter(([key]) => key === name);
const near = (actual, expected, tolerance = 1e-6) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

test('has ten stages in order', () => {
	assert.deepEqual(
		[...STAGES62],
		['universe', 'galaxy', 'solar-system', 'sun', 'earth', 'human', 'cell', 'dna', 'atom', 'nucleus']
	);
});

test('unit sphere fills but never exceeds the projected radius from 220 to 950px', () => {
	for (const size of [220, 320, 390, 640, 950]) {
		const { cx, cy, radius } = layout62(size, size);
		for (const [roll, tilt] of [
			[0, 0],
			[35, 20],
			[180, -65],
			[-725, 90]
		]) {
			const view = view62(roll, tilt, radius, cx, cy);
			let furthest = 0;
			for (let i = 0; i < 4000; i++) {
				const y = 1 - (2 * (i + 0.5)) / 4000;
				const r = Math.sqrt(1 - y * y);
				const p = project62({ x: Math.cos(i * 2.4) * r, y, z: Math.sin(i * 2.4) * r }, view);
				furthest = Math.max(furthest, Math.hypot(p.x - cx, p.y - cy));
			}
			assert.ok(furthest <= radius + 1e-6, `${furthest} > ${radius}`);
			assert.ok(furthest > radius * 0.995);
		}
	}
});

test('layout keeps the rim and its ticks inside every canvas shape', () => {
	for (let width = 220; width <= 950; width += 73) {
		for (const height of [220, 480, 950]) {
			const { cx, cy, radius } = layout62(width, height);
			const edge = radius * 1.052 + 1;
			assert.ok(cx - edge >= 0 && cx + edge <= width);
			assert.ok(cy - edge >= 0 && cy + edge <= height);
		}
	}
});

test('roll and tilt use stable directions', () => {
	const front = { x: 0, y: 0, z: 1 };
	const rolled = project62(front, view62(90, 0, 100));
	assert.ok(rolled.x > 90);
	near(rolled.y, 0);
	near(rolled.z, 0);
	assert.ok(project62(front, view62(0, 30, 100)).y > 0);
	assert.ok(project62({ x: 0, y: 1, z: 0 }, view62(0, 30, 100)).z > 0);
	const point = { x: 0.3, y: -0.4, z: 0.5 };
	const a = project62(point, view62(17, 23, 100));
	const b = project62(point, view62(377, 383, 100));
	near(a.x, b.x);
	near(a.y, b.y);
});

test('the projected center stays fixed for all rotations', () => {
	for (const roll of [-90, 0, 71, 360]) {
		const p = project62({ x: 0, y: 0, z: 0 }, view62(roll, 43, 200, 310, 170));
		near(p.x, 310);
		near(p.y, 170);
	}
});

test('every scene is detailed, finite and inside the unit sphere', () => {
	STAGES62.forEach((name, index) => {
		const scene = scene62(index);
		assert.equal(scene, scene62(index), `${name} is cached`);
		assert.ok(scene.points.length >= 2500, `${name}: ${scene.points.length} points`);
		assert.ok(scene.points.length <= 9000, `${name}: ${scene.points.length} points`);
		for (const p of [...scene.points, ...scene.lines.flatMap((l) => l.path)]) {
			const norm = Math.hypot(p.x, p.y, p.z);
			assert.ok(Number.isFinite(norm) && norm <= 1 + 1e-9, `${name}: ${norm}`);
		}
	});
});

test('human figure is upright and roughly symmetrical', () => {
	const body = scene62(5).points.filter((p) => p.a > 0.7);
	const ys = body.map((p) => p.y);
	const xs = body.map((p) => p.x);
	const height = Math.max(...ys) - Math.min(...ys);
	const width = Math.max(...xs) - Math.min(...xs);
	assert.ok(height > width * 2);
	near(xs.reduce((sum, x) => sum + x, 0) / xs.length, 0, 0.02);
});

test('Earth has recognizable land and ocean', () => {
	for (const [lat, lon] of [
		[23, 10],
		[-10, -55],
		[62, 100],
		[-25, 134],
		[39, -98],
		[-80, 0]
	]) {
		assert.equal(land62(lat, lon), true, `${lat},${lon}`);
	}
	for (const [lat, lon] of [
		[0, -150],
		[30, -40],
		[-30, 80],
		[-45, -120]
	]) {
		assert.equal(land62(lat, lon), false, `${lat},${lon}`);
	}
});

test('phase hands over continuously to the next stage', () => {
	for (let index = 0; index < 9; index++) {
		const start = blend62(index, 0);
		const end = blend62(index, 0.999999);
		assert.deepEqual(start, { current: { zoom: 1, alpha: 1 }, next: null });
		near(end.next.zoom, 1, 1e-4);
		near(end.next.alpha, 1);
		near(end.current.alpha, 0);
	}
	let previous = blend62(0, 0.01);
	for (let phase = 0.02; phase < 1; phase += 0.01) {
		const now = blend62(0, phase);
		assert.ok(now.current.zoom > previous.current.zoom);
		assert.ok(now.next.zoom > previous.next.zoom);
		assert.ok(now.current.alpha <= previous.current.alpha);
		assert.ok(now.next.alpha >= previous.next.alpha);
		assert.ok(Math.max(now.current.alpha, now.next.alpha) > 0.4);
		previous = now;
	}
	assert.equal(blend62(9, 0.7).next, null);
	assert.equal(blend62(9, 0.7).current.alpha, 1);
});

test('sets a DPR backing store and matching CSS transform', () => {
	for (const [dpr, scale] of [
		[undefined, 1],
		[1, 1],
		[2, 2],
		[3, 3],
		[5, 3]
	]) {
		setDpr(dpr);
		const canvas = render({}, 320, 240);
		assert.equal(canvas.width, 320 * scale);
		assert.equal(canvas.height, 240 * scale);
		assert.deepEqual(calls(canvas, 'setTransform')[0], ['setTransform', scale, 0, 0, scale, 0, 0]);
	}
});

test('does not reset an already correct backing store', () => {
	setDpr(2);
	const canvas = fakeCanvas(300);
	let writes = 0;
	let width = 600;
	Object.defineProperty(canvas, 'width', {
		get: () => width,
		set: (value) => {
			width = value;
			writes++;
		}
	});
	scale62(canvas, { index: 2 });
	assert.equal(writes, 0);
});

test('draws all stages at 220 and 950px with valid Canvas arguments', () => {
	setDpr(1);
	for (const size of [220, 950]) {
		for (let index = 0; index < 10; index++) {
			const canvas = render({ index, phase: 0.5, dark: index % 2 === 0 }, size);
			for (const [name, ...args] of canvas.log) {
				for (const value of args) {
					if (typeof value === 'number') assert.ok(Number.isFinite(value), `${name}: ${args}`);
				}
				if (name === 'arc') assert.ok(args[2] > 0);
				if (name === 'set' && args[0] === 'globalAlpha') assert.ok(args[1] >= 0 && args[1] <= 1);
			}
			const marks = calls(canvas, 'fillRect').length + calls(canvas, 'arc').length;
			assert.ok(marks > 700, `stage ${index} at ${size}px has ${marks} marks`);
			assert.equal(calls(canvas, 'save').length, calls(canvas, 'restore').length);
			assert.equal(calls(canvas, 'clip').length, 1);
		}
	}
});

test('draws a centered rim and no text', () => {
	const canvas = render({ index: 7 }, 700, 500);
	const { cx, cy, radius } = layout62(700, 500);
	const afterClip = canvas.log.slice(canvas.log.findLastIndex(([key]) => key === 'restore') - 2000);
	assert.ok(afterClip.some(([key, x, y, r]) => key === 'arc' && x === cx && y === cy && r === radius));
	assert.equal(calls(canvas, 'fillText').length, 0);
	assert.equal(calls(canvas, 'strokeText').length, 0);
});

test('is deterministic and responds to every view option', () => {
	setDpr(1);
	const base = { roll: 24, tilt: 12, dark: true, index: 4, phase: 0.3 };
	const reference = JSON.stringify(render(base).log);
	assert.equal(JSON.stringify(render(base).log), reference);
	for (const change of [{ roll: 60 }, { tilt: -20 }, { dark: false }, { index: 6 }, { phase: 0.6 }]) {
		assert.notEqual(JSON.stringify(render({ ...base, ...change }).log), reference, JSON.stringify(change));
	}
});

test('uses additive light only in the dark theme', () => {
	const modes = (dark) =>
		calls(render({ dark, index: 1 }), 'set')
			.filter(([, key]) => key === 'globalCompositeOperation')
			.map((c) => c[2]);
	assert.ok(modes(true).includes('lighter'));
	assert.ok(!modes(false).includes('lighter'));
});

test('ignores hidden canvases and tolerates invalid input', () => {
	assert.equal(render({}, 0).log.length, 0);
	for (const options of [
		{ roll: NaN, tilt: Infinity, phase: NaN, index: NaN },
		{ index: -4, phase: -1 },
		{ index: 99, phase: 4 }
	]) {
		assert.doesNotThrow(() => render(options));
	}
	const canvas = fakeCanvas(300);
	assert.doesNotThrow(() => scale62(canvas));
	assert.ok(canvas.log.length > 0);
});

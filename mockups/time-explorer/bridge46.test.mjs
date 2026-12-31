// bridge46.test.mjs: run with `node --test bridge46.test.mjs`. Written without being executed, so run before merging.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bridge46, geometry46 } from './bridge46.mjs';

const RAD = Math.PI / 180;

function makeRoute([lat1, lng1], [lat2, lng2]) {
	const vec = (lat, lng) => [
		Math.cos(lat * RAD) * Math.cos(lng * RAD),
		Math.cos(lat * RAD) * Math.sin(lng * RAD),
		Math.sin(lat * RAD)
	];
	const a = vec(lat1, lng1);
	const b = vec(lat2, lng2);
	const angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
	return Array.from({ length: 101 }, (_, i) => {
		if (angle < 1e-7) return { lat: lat1, lng: lng1 };
		const s = Math.sin((1 - i / 100) * angle) / Math.sin(angle);
		const t = Math.sin((i / 100) * angle) / Math.sin(angle);
		const [x, y, z] = a.map((n, axis) => n * s + b[axis] * t);
		return { lat: Math.atan2(z, Math.hypot(x, y)) / RAD, lng: Math.atan2(y, x) / RAD };
	});
}

// Fictional pairs that cover the awkward cases.
const ROUTES = {
	ordinary: makeRoute([50, 0], [40, -75]),
	dateLine: makeRoute([35, 140], [35, -120]),
	overPole: makeRoute([70, 0], [70, 180]),
	fromPole: makeRoute([90, 0], [20, 30]),
	nearlyOpposite: makeRoute([0, 0], [0, 179]),
	short: makeRoute([48, 2], [49, 3]),
	same: makeRoute([12, 34], [12, 34]),
	samePole: makeRoute([-90, 0], [-90, 0])
};

function fakeCanvas(width = 500, height = 500) {
	const calls = [];
	const state = {};
	const ctx = new Proxy(state, {
		get(target, name) {
			if (name in target) return target[name];
			return (...args) => {
				calls.push([name, ...args]);
				return { addColorStop: (...stop) => calls.push(['addColorStop', ...stop]) };
			};
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx, calls };
}

const count = (canvas, name) => canvas.calls.filter((call) => call[0] === name).length;
const near = (actual, expected, tolerance = 1e-5) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

function assertCleanDrawing(canvas) {
	for (const [name, ...args] of canvas.calls) {
		for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${name}(${args})`);
		if (name === 'arc') assert.ok(args[2] >= 0, 'arc radius must not be negative');
	}
	assert.equal(count(canvas, 'save'), count(canvas, 'restore'));
}

test('the default view centers the midpoint and shows both endpoints', () => {
	for (const [name, route] of Object.entries(ROUTES)) {
		const geo = geometry46(500, 420, { route, roll: 0, tilt: 45 });
		near(geo.ground[50].x, 250);
		near(geo.ground[50].y, 210);
		near(geo.ground[50].z, 1);
		assert.ok(geo.ground[0].visible, `${name}: first endpoint`);
		assert.ok(geo.ground[100].visible, `${name}: second endpoint`);
	}
});

test('north is up and east is right', () => {
	const geo = geometry46(400, 400, { route: makeRoute([0, -10], [0, 10]) });
	assert.ok(geo.project([0, 0, 1]).y < geo.cy);
	assert.ok(geo.ground[100].x > geo.ground[0].x);
});

test('roll turns the globe right and tilt turns it down', () => {
	const route = ROUTES.ordinary;
	const rolled = geometry46(400, 400, { route, roll: 20 });
	near(rolled.ground[50].x, rolled.cx + rolled.radius * Math.sin(20 * RAD));
	const tilted = geometry46(400, 400, { route, tilt: 65 });
	near(tilted.ground[50].y, tilted.cy + tilted.radius * Math.sin(20 * RAD));
	const clamped = geometry46(400, 400, { route, tilt: 500 });
	const limit = geometry46(400, 400, { route, tilt: 80 });
	near(clamped.ground[50].y, limit.ground[50].y);
});

test('the arc meets both birthplaces and rises between them', () => {
	const geo = geometry46(500, 500, { route: ROUTES.ordinary });
	for (const i of [0, 100]) {
		near(geo.arc[i].x, geo.ground[i].x);
		near(geo.arc[i].y, geo.ground[i].y);
	}
	assert.ok(Math.hypot(...geo.raised[50]) > 1.1);
	assert.ok(Math.hypot(geo.arc[50].x - geo.ground[50].x, geo.arc[50].y - geo.ground[50].y) > 15);
});

test('the arc and badges stay inside narrow and wide canvases', () => {
	for (const [width, height] of [
		[230, 230],
		[230, 400],
		[500, 320],
		[900, 480]
	]) {
		for (const route of Object.values(ROUTES)) {
			for (const roll of [-120, -60, 0, 90, 180]) {
				for (const tilt of [15, 45, 80]) {
					const geo = geometry46(width, height, { route, roll, tilt });
					for (const p of [...geo.arc, ...geo.anchors.map((a) => a.badge)]) {
						assert.ok(p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height);
					}
				}
			}
		}
	}
});

test('date line and pole crossings remain continuous', () => {
	for (const route of [ROUTES.dateLine, ROUTES.overPole]) {
		const { ground, radius } = geometry46(500, 500, { route });
		for (let i = 1; i < ground.length; i++) {
			assert.ok(Math.hypot(ground[i].x - ground[i - 1].x, ground[i].y - ground[i - 1].y) < radius * 0.05);
		}
	}
});

test('hits return the exact arc index and ignore empty space', () => {
	const route = ROUTES.ordinary;
	const hit = bridge46(fakeCanvas(), { route, labels: ['A', 'B'] });
	const geo = geometry46(500, 500, { route });
	for (const index of [0, 10, 25, 50, 75, 90, 100]) {
		assert.equal(hit(geo.arc[index].x, geo.arc[index].y), index);
	}
	for (const anchor of geo.anchors) assert.equal(hit(anchor.badge.x, anchor.badge.y), anchor.index);
	assert.equal(hit(2, 2), -1);
	assert.equal(hit(Number.NaN, 20), -1);
});

test('points behind the globe are neither labeled nor clickable', () => {
	const canvas = fakeCanvas();
	const options = { route: ROUTES.short, roll: 180, labels: ['A', 'B'] };
	const hit = bridge46(canvas, options);
	const geo = geometry46(500, 500, options);
	assert.ok(geo.arc.every((point) => !point.visible));
	for (const point of geo.arc) assert.equal(hit(point.x, point.y), -1);
	assert.equal(count(canvas, 'fillText'), 0);
});

test('a shared birthplace keeps the selection and separates its labels', () => {
	const route = ROUTES.same;
	const hit = bridge46(fakeCanvas(), { route, selected: 37, labels: ['A', 'B'] });
	const { cx, cy, anchors } = geometry46(500, 500, { route });
	assert.equal(hit(cx, cy), 37);
	assert.equal(hit(anchors[0].badge.x, anchors[0].badge.y), 0);
	assert.equal(hit(anchors[1].badge.x, anchors[1].badge.y), 100);
	assert.ok(anchors[1].badge.x - anchors[0].badge.x > 30);
});

test('coastlines are drawn only in front and without map seams', () => {
	const route = makeRoute([0, 170], [0, -170]);
	const lines = (land) => {
		const canvas = fakeCanvas();
		bridge46(canvas, { route, land });
		return count(canvas, 'lineTo');
	};
	const empty = lines([]);
	assert.equal(
		lines([
			[
				[180, -10],
				[180, 10]
			]
		]),
		empty,
		'date line seam'
	);
	assert.equal(
		lines([
			[
				[-5, 0],
				[5, 0]
			]
		]),
		empty,
		'far side'
	);
	assert.equal(
		lines([
			[
				[175, 0],
				[178, 2]
			]
		]),
		empty + 1,
		'near side'
	);
	assert.equal(
		lines([
			[
				[179, 0],
				[-179, 1]
			]
		]),
		empty + 1,
		'coast crossing the date line'
	);
});

test('backing pixels follow a capped device pixel ratio', () => {
	const before = globalThis.devicePixelRatio;
	try {
		for (const [ratio, expected] of [
			[2, 2],
			[8, 3],
			[undefined, 1]
		]) {
			globalThis.devicePixelRatio = ratio;
			const canvas = fakeCanvas(230, 300);
			bridge46(canvas, { route: ROUTES.ordinary });
			assert.deepEqual([canvas.width, canvas.height], [230 * expected, 300 * expected]);
			assert.deepEqual(canvas.calls.find(([name]) => name === 'setTransform').slice(1), [
				expected,
				0,
				0,
				expected,
				0,
				0
			]);
		}
	} finally {
		globalThis.devicePixelRatio = before;
	}
});

test('every route renders cleanly in both themes', () => {
	for (const route of Object.values(ROUTES)) {
		for (const dark of [true, false]) {
			for (const roll of [0, 75, 180]) {
				const canvas = fakeCanvas(230, 260);
				bridge46(canvas, {
					dark,
					route,
					roll,
					tilt: 60,
					selected: 20,
					hover: 80,
					land: [
						[
							[0, 0],
							[20, 10],
							[40, -5]
						]
					],
					labels: ['A', 'B']
				});
				assertCleanDrawing(canvas);
			}
		}
	}
});

test('the default view draws both chart letters', () => {
	const canvas = fakeCanvas();
	bridge46(canvas, { route: ROUTES.dateLine, labels: ['A', 'B'] });
	assert.deepEqual(
		canvas.calls.filter(([name]) => name === 'fillText').map((call) => call[1]),
		['A', 'B']
	);
});

test('an unsized canvas or an empty route is harmless', () => {
	assert.equal(bridge46(fakeCanvas(0, 0), { route: ROUTES.ordinary })(0, 0), -1);
	assert.equal(bridge46(fakeCanvas(), { route: [] })(250, 250), -1);
});

// cone52.test.mjs
// Run: node --test cone52.test.mjs (written without a runtime, so not yet executed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cone52, layout52 } from './cone52.mjs';

const rows = [
	['Sun', '☉', 279.8, 491],
	['Moon', '☽', 101.2, 1.25],
	['Mercury', '☿', 262.4, 640],
	['Venus', '♀', 238.1, 352],
	['Mars', '♂', 160.6, 905],
	['Jupiter', '♃', 145.3, 2210],
	['Saturn', '♄', 9.7, 4900],
	['Uranus', '♅', 62.8, 9420],
	['Neptune', '♆', 2.4, 15010],
	['Pluto', '♇', 304.9, 17980]
];
const planets = rows.map(([name, glyph, lon, seconds], i) => ({
	name,
	glyph,
	lon,
	seconds,
	lat: 0,
	color: `hsl(${i * 36} 70% 60%)`,
	clock: `10:00:0${i}`
}));
const signs = [...'♈♉♊♋♌♍♎♏♐♑♒♓'];
const base = {
	dark: true,
	planets,
	signs,
	roll: 0,
	tilt: 22,
	selected: 6,
	hover: -1,
	linear: false,
	clock: '12:34:56'
};
const sizes = [
	[225, 300],
	[320, 420],
	[640, 620],
	[950, 600]
];
const close = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, `${a} is not ${b}`);

function fakeCanvas(clientWidth, clientHeight) {
	const calls = [];
	const gradient = { addColorStop: (at, color) => calls.push(['addColorStop', at, color]) };
	const state = { measureText: (value) => ({ width: String(value).length * 6 }) };
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				calls.push([key, ...args]);
				return String(key).startsWith('create') ? gradient : undefined;
			};
		}
	});
	return { clientWidth, clientHeight, width: 0, height: 0, calls, getContext: () => ctx };
}
const texts = (canvas) => canvas.calls.filter(([key]) => key === 'fillText').map((call) => call[1]);

test('depth is logarithmic or proportional to light travel time', () => {
	const log = layout52(640, 620, base);
	const linear = layout52(640, 620, { ...base, linear: true });
	close(log.depth(0), 0);
	close(log.depth(log.reach), 1);
	close(log.depth(491) / log.depth(4900), Math.log1p(491) / Math.log1p(4900));
	close(linear.depth(2000), linear.depth(1000) * 2);
	for (const L of [log, linear]) {
		for (const bead of L.beads) assert.ok(bead.f > 0 && bead.f < 1);
		assert.ok(L.beads[9].f > L.beads[5].f);
	}
});

test('beads lie on the straight ray from the observer to the zodiac', () => {
	for (const linear of [false, true]) {
		const L = layout52(640, 620, { ...base, linear, roll: 37 });
		for (const bead of L.beads) {
			const rim = L.project(bead.lon, 1);
			close(bead.x, L.cx + (rim.x - L.cx) * bead.f);
			close(bead.y, L.apexY + (rim.y - L.apexY) * bead.f);
		}
	}
});

test('longitude runs counterclockwise from the left and roll turns it', () => {
	const L = layout52(640, 620, base);
	const aries = L.project(0, 1);
	const cancer = L.project(90, 1);
	close(aries.x, L.cx - L.R);
	close(aries.y, L.cy);
	close(cancer.x, L.cx);
	close(cancer.y, L.cy + L.b);
	const turned = layout52(640, 620, { ...base, roll: 90 }).project(0, 1);
	close(turned.x, cancer.x);
	close(turned.y, cancer.y);
});

test('the apex and zodiac stay inside the canvas at every size and tilt', () => {
	for (const [W, H] of sizes) {
		for (const tilt of [15, 22, 45, 80]) {
			const L = layout52(W, H, { ...base, tilt });
			assert.ok(L.apexY >= 43.99 && L.apexY <= L.cy);
			for (let lon = 0; lon < 360; lon += 15) {
				const p = L.project(lon, 1, 1.2);
				assert.ok(p.x >= 7.99 && p.x <= W - 7.99, `x ${p.x} at ${W}x${H}`);
				assert.ok(p.y >= 0 && p.y <= H - 15.99, `y ${p.y} at ${W}x${H}`);
			}
		}
	}
});

test('tilt is limited to 15..80 degrees', () => {
	close(layout52(640, 620, { ...base, tilt: 2 }).b, layout52(640, 620, { ...base, tilt: 15 }).b);
	close(layout52(640, 620, { ...base, tilt: 95 }).b, layout52(640, 620, { ...base, tilt: 80 }).b);
});

test('glyphs are spaced apart and stay on the canvas', () => {
	for (const [W, H] of sizes) {
		for (const linear of [false, true]) {
			const { glyphs } = layout52(W, H, { ...base, linear });
			glyphs.forEach((p, i) => {
				assert.ok(p.x > 0 && p.x < W && p.y > 0 && p.y < H);
				for (const q of glyphs.slice(i + 1)) {
					assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 8, `${p.i} and ${q.i} at ${W}, ${linear}`);
				}
			});
		}
	}
});

test('hit finds every bead and glyph and rejects empty space', () => {
	for (const [W, H] of sizes) {
		for (const linear of [false, true]) {
			const options = { ...base, linear };
			const hit = cone52(fakeCanvas(W, H), options);
			const L = layout52(W, H, options);
			for (const target of [...L.beads, ...L.glyphs]) assert.equal(hit(target.x, target.y), target.i);
			assert.equal(hit(-100, -100), -1);
			assert.equal(hit(W + 100, H + 100), -1);
			assert.equal(hit(NaN, 10), -1);
		}
	}
	assert.equal(cone52(fakeCanvas(640, 620), base)(1, 1), -1);
});

test('selection and hover do not move hit targets', () => {
	const plain = cone52(fakeCanvas(320, 420), { ...base, selected: -1 });
	const busy = cone52(fakeCanvas(320, 420), { ...base, selected: 9, hover: 0 });
	for (const p of layout52(320, 420, base).glyphs) assert.equal(plain(p.x, p.y), busy(p.x, p.y));
});

test('the backing store follows DPR while hits stay in CSS pixels', (t) => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	t.after(() => {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	});
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	const canvas = fakeCanvas(320, 420);
	const hit = cone52(canvas, base);
	assert.deepEqual([canvas.width, canvas.height], [640, 840]);
	assert.deepEqual(
		canvas.calls.find(([key]) => key === 'setTransform'),
		['setTransform', 2, 0, 0, 2, 0, 0]
	);
	const pluto = layout52(320, 420, base).beads[9];
	assert.equal(hit(pluto.x, pluto.y), 9);
});

test('drawing is deterministic, finite and leaves the context balanced', () => {
	for (const [W, H] of sizes) {
		for (const dark of [true, false]) {
			for (const tilt of [15, 80]) {
				const options = { ...base, dark, tilt, linear: dark, hover: 2 };
				const first = fakeCanvas(W, H);
				const second = fakeCanvas(W, H);
				cone52(first, options);
				cone52(second, options);
				assert.deepEqual(first.calls, second.calls);
				for (const [key, ...args] of first.calls) {
					for (const arg of args) {
						if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${String(key)} got ${arg}`);
					}
					if (key === 'arc') assert.ok(args[2] >= 0);
					if (key === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0);
				}
				const count = (name) => first.calls.filter(([key]) => key === name).length;
				assert.equal(count('save'), count('restore'));
			}
		}
	}
});

test('labels show reception, selected departure and hovered departure', () => {
	const canvas = fakeCanvas(640, 620);
	cone52(canvas, { ...base, hover: 4 });
	const drawn = texts(canvas);
	for (const label of [
		'Observer',
		'12:34:56 UTC',
		'Saturn',
		'departed 10:00:06 UTC',
		'Mars',
		'departed 10:00:04 UTC'
	]) {
		assert.ok(drawn.includes(label), `missing ${label}`);
	}
	assert.ok(!drawn.includes('Pluto'));
	for (const sign of signs) assert.ok(drawn.some((value) => value.startsWith(sign)));
	for (const planet of planets) assert.ok(drawn.some((value) => value.startsWith(planet.glyph)));
});

test('an unsized canvas or an empty planet list is harmless', () => {
	assert.equal(cone52(fakeCanvas(0, 0), base)(0, 0), -1);
	assert.equal(cone52(fakeCanvas(320, 420), { ...base, planets: [] })(160, 200), -1);
});

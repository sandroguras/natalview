// funnel74.test.mjs: run with node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { funnel74, layout74 } from './funnel74.mjs';

const levels = [
	['Gate of Cancer', 90, '#9fd8ff', '♋', 'Descent'],
	['Saturn', 352.4, '#d8bd83', '♄', 'Reason'],
	['Jupiter', 111.7, '#d9a066', '♃', 'Action'],
	['Mars', 143.2, '#d2583a', '♂', 'Courage'],
	['Sun', 279.6, '#ffc83d', '☉', 'Perception'],
	['Venus', 312.8, '#efd3a1', '♀', 'Desire'],
	['Mercury', 265.3, '#a9a6b5', '☿', 'Expression'],
	['Moon', 48.9, '#d9dce8', '☽', 'Growth'],
	['Earth', 0, '#3d86d6', '⊕', 'Embodiment'],
	['Gate of Capricorn', 270, '#ffb0a0', '♑', 'Return']
].map(([name, lon, color, glyph, label]) => ({ name, lon, color, glyph, label }));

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
const sizes = [
	[220, 220],
	[220, 360],
	[320, 480],
	[390, 640],
	[600, 520],
	[768, 700],
	[950, 700]
];

function mockCanvas(w, h) {
	const calls = [];
	const state = { font: '10px serif' };
	const special = {
		createLinearGradient: () => ({ addColorStop() {} }),
		createRadialGradient: () => ({ addColorStop() {} }),
		measureText: (text) => {
			const px = Number(/([\d.]+)px/.exec(state.font)[1]);
			return { width: Array.from(text).length * px * 0.55 };
		}
	};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			return (...args) => {
				for (const a of args) {
					if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(key)} got ${a}`);
				}
				if (key === 'arc') assert.ok(args[2] >= 0, 'arc radius must not be negative');
				calls.push({ name: key, args });
				return special[key]?.(...args);
			};
		},
		set(target, key, value) {
			target[key] = value;
			return true;
		}
	});
	return { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx, calls };
}

const named = (canvas, name) => canvas.calls.filter((call) => call.name === name);

test('every body is hit at its projected centre from 220 to 950 px', () => {
	for (const [w, h] of sizes) {
		for (const roll of [-180, -75, -30, 0, 45, 130]) {
			for (const tilt of [8, 24, 48]) {
				const view = layout74(w, h, { roll, tilt, zoom: 1, levels });
				assert.equal(view.bodies.length, 10);
				for (const b of view.bodies) {
					assert.ok(b.x - b.r >= 0 && b.x + b.r <= w, `${b.index} fits ${w} px width`);
					assert.ok(b.y - b.r >= 0 && b.y + b.r <= h, `${b.index} fits ${h} px height`);
					assert.equal(view.hit(b.x, b.y), b.index, `${w}x${h} roll ${roll} tilt ${tilt}`);
				}
			}
		}
	}
});

test('visible bodies remain selectable at both zoom limits', () => {
	for (const [w, h] of sizes) {
		for (const zoom of [0.65, 2]) {
			const view = layout74(w, h, { zoom, levels });
			for (const b of view.bodies) {
				const visible = b.x >= 0 && b.x <= w && b.y >= 0 && b.y <= h;
				assert.equal(view.hit(b.x, b.y), visible ? b.index : -1);
			}
		}
	}
});

test('empty corners, outside points and invalid coordinates miss', () => {
	for (const [w, h] of sizes) {
		const { hit } = layout74(w, h, { levels });
		for (const [x, y] of [
			[1, 1],
			[w - 1, 1],
			[1, h - 1],
			[w - 1, h - 1],
			[-5, 20],
			[w + 5, 20],
			[NaN, 10]
		]) {
			assert.equal(hit(x, y), -1);
		}
	}
});

test('the traveler passes through every level without jumps', () => {
	const view = layout74(390, 640, { levels });
	view.bodies.forEach((b, i) => {
		const p = view.at(i);
		assert.ok(Math.hypot(p.x - b.x, p.y - b.y) < 1e-6);
	});
	let last = view.at(0);
	for (let i = 1; i <= 900; i++) {
		const p = view.at(i / 100);
		assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < view.k * 0.16, `jump at ${i / 100}`);
		last = p;
	}
});

test('a full roll repeats the view and a half roll swaps the gates', () => {
	const a = layout74(600, 520, { roll: -30, levels });
	const b = layout74(600, 520, { roll: 330, levels });
	const c = layout74(600, 520, { roll: 150, levels });
	a.bodies.forEach((p, i) => {
		assert.ok(Math.hypot(p.x - b.bodies[i].x, p.y - b.bodies[i].y) < 1e-6);
	});
	assert.ok(Math.hypot(a.bodies[0].x - c.bodies[9].x, a.bodies[0].y - c.bodies[9].y) < 1e-6);
});

test('renders finite geometry in both themes and returns matching hits', () => {
	for (const [w, h] of sizes) {
		for (const dark of [true, false]) {
			for (const progress of [0, 4.35, 8, 8.5, 9]) {
				const canvas = mockCanvas(w, h);
				const hit = funnel74(canvas, { dark, levels, signs, progress, selected: 4, hover: 1 });
				assert.equal(typeof hit, 'function');
				assert.equal(named(canvas, 'save').length, named(canvas, 'restore').length);
				for (const b of layout74(w, h, { levels }).bodies) assert.equal(hit(b.x, b.y), b.index);
			}
		}
	}
});

test('selected and hovered labels stay inside the canvas and show the faculty', () => {
	for (const [w, h] of sizes) {
		for (let selected = 0; selected < 10; selected++) {
			const canvas = mockCanvas(w, h);
			const hover = (selected + 1) % 10;
			funnel74(canvas, { levels, signs, selected, hover, zoom: 2, progress: 3 });
			const boxes = named(canvas, 'roundRect');
			assert.equal(boxes.length, 2);
			for (const {
				args: [x, y, bw, bh]
			} of boxes) {
				assert.ok(x >= 0 && y >= 0 && x + bw <= w && y + bh <= h);
			}
			const words = named(canvas, 'fillText').map((call) => call.args[0]);
			assert.ok(words.includes(levels[selected].label));
			assert.ok(words.includes(levels[hover].label));
		}
	}
});

test('the wide crown engraves all names and phones show every sign', () => {
	const wide = mockCanvas(950, 700);
	funnel74(wide, { levels, signs });
	const words = named(wide, 'fillText').map((call) => call.args[0]);
	for (const name of signs) assert.ok(words.includes(name), name);

	const phone = mockCanvas(320, 480);
	funnel74(phone, { levels, signs });
	const small = named(phone, 'fillText').map((call) => call.args[0]);
	signs.forEach((name, i) => {
		const glyph = String.fromCodePoint(0x2648 + i) + '\uFE0E';
		assert.ok(small.includes(name) || small.includes(glyph), name);
	});
});

test('backing store follows DPR and an empty canvas always misses', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const canvas = mockCanvas(390, 640);
		funnel74(canvas, { levels, signs });
		assert.deepEqual([canvas.width, canvas.height], [780, 1280]);
		assert.deepEqual(named(canvas, 'setTransform')[0].args, [2, 0, 0, 2, 0, 0]);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
	assert.equal(funnel74(mockCanvas(0, 0), { levels, signs })(0, 0), -1);
});

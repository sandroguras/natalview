// cylinder49.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { cylinder49 } from './cylinder49.mjs';

function makeCanvas(width = 700, height = 760) {
	const log = [],
		state = {};
	const ctx = new Proxy(state, {
		get(target, key) {
			if (key in target) return target[key];
			if (key === 'measureText') return (value) => ({ width: Array.from(value).length * 5 });
			return (...args) => {
				log.push({ name: key, args, align: target.textAlign });
				return String(key).startsWith('create') ? { addColorStop() {} } : undefined;
			};
		},
		set(target, key, value) {
			target[key] = value;
			log.push({ name: `set ${String(key)}`, args: typeof value === 'object' ? [] : [value] });
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, log, getContext: () => ctx };
}

const RATES = [1, 13.2, 1.4, 1.2, 0.6, 0.1, 0.05, 0.02, 0.01, 0.01];
function makeOptions(extra = {}) {
	const days = extra.days ?? 31;
	return {
		dark: true,
		days,
		tracks: RATES.map((rate, p) => Array.from({ length: days * 4 + 1 }, (_, i) => (p * 36 + (rate * i) / 4) % 360)),
		natal: RATES.map((_, p) => (p * 36 + 5) % 360),
		asc: 15,
		mc: 280,
		aspects: [
			{ a: 0, b: 3, angle: 120 },
			{ a: 1, b: 6, angle: 180 },
			{ a: 2, b: 4, angle: 90 }
		],
		events: [
			{ day: 6.4, label: '7 Jan · New moon' },
			{ day: 21.5, label: '22 Jan · Full moon' }
		],
		glyphs: RATES.map((_, p) => `P${p}`),
		colors: RATES.map((_, p) => `hsl(${p * 36} 70% 60%)`),
		signs: Array.from({ length: 12 }, (_, i) => `S${i}`),
		selected: -1,
		hover: -1,
		roll: 0,
		tilt: 24,
		cursor: null,
		...extra
	};
}
const texts = (canvas) =>
	canvas.log
		.filter((e) => e.name === 'fillText')
		.map((e) => ({ value: e.args[0], x: e.args[1], y: e.args[2], align: e.align }));
const freeze = (value) => {
	if (value && typeof value === 'object') Object.values(value).forEach(freeze);
	return Object.freeze(value);
};

test('sizes the backing store for the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const canvas = makeCanvas(400, 600);
		cylinder49(canvas, makeOptions());
		assert.deepEqual([canvas.width, canvas.height], [800, 1200]);
		const transform = canvas.log.find((e) => e.name === 'setTransform');
		assert.deepEqual(transform.args, [2, 0, 0, 2, 0, 0]);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('draws finite geometry and visible text at every supported size, tilt and month length', () => {
	for (const width of [230, 320, 390, 700, 950]) {
		for (const tilt of [15, 24, 50, 80]) {
			for (const days of [28, 29, 30, 31]) {
				const canvas = makeCanvas(width, width < 400 ? 560 : 760);
				cylinder49(
					canvas,
					makeOptions({ days, tilt, dark: days % 2 === 0, cursor: 12.25, selected: 6, roll: 47 })
				);
				for (const { name, args } of canvas.log) {
					for (const v of args)
						if (typeof v === 'number') assert.ok(Number.isFinite(v), `${name} at ${width}/${tilt}`);
					if (name === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0);
					if (name === 'arc') assert.ok(args[2] >= 0);
				}
				for (const t of texts(canvas)) {
					const start = t.align === 'right' ? t.x - Array.from(t.value).length * 5 : t.x;
					assert.ok(start >= 0 && t.x <= width, `${t.value} x at ${width}/${tilt}`);
					assert.ok(t.y >= 0 && t.y <= canvas.clientHeight, `${t.value} y at ${width}/${tilt}`);
				}
			}
		}
	}
});

test('is deterministic and leaves its input untouched', () => {
	const options = freeze(makeOptions({ cursor: 9.5, selected: 2 }));
	const a = makeCanvas(),
		b = makeCanvas();
	const hitA = cylinder49(a, options),
		hitB = cylinder49(b, options);
	assert.deepEqual(a.log, b.log);
	for (let y = 0; y <= 760; y += 20) {
		for (let x = 0; x <= 700; x += 20) assert.equal(hitA(x, y), hitB(x, y));
	}
});

test('hits every planet at its natal glyph and its top glyph', () => {
	const canvas = makeCanvas();
	const hit = cylinder49(canvas, makeOptions());
	for (let p = 0; p < 10; p++) {
		const found = texts(canvas).filter((t) => t.value === `P${p}`);
		assert.equal(found.length, 2);
		for (const t of found) assert.equal(hit(t.x, t.y), p);
		assert.ok(found[1].y < found[0].y, 'the month ends above the natal wheel');
	}
});

test('spaces glyphs apart when all planets are conjunct', () => {
	for (const width of [230, 700]) {
		const canvas = makeCanvas(width, 640);
		cylinder49(canvas, makeOptions({ tracks: RATES.map(() => Array(125).fill(100)) }));
		const labels = texts(canvas)
			.filter((t) => /^P\d$/.test(t.value))
			.slice(-10);
		for (let i = 0; i < 10; i++) {
			for (let j = i + 1; j < 10; j++) {
				const distance = Math.hypot(labels[i].x - labels[j].x, labels[i].y - labels[j].y);
				assert.ok(distance >= 11, `${labels[i].value} and ${labels[j].value}: ${distance}`);
			}
		}
	}
});

test('hits event callouts by their original index, whatever their order', () => {
	const events = [
		{ day: 21.5, label: '22 Jan · Full moon' },
		{ day: 6.4, label: '7 Jan · New moon' }
	];
	const canvas = makeCanvas();
	const hit = cylinder49(canvas, makeOptions({ events }));
	const full = texts(canvas).find((t) => t.value.includes('Full moon'));
	const fresh = texts(canvas).find((t) => t.value.includes('New moon'));
	assert.equal(hit(full.x - 4, full.y), 10);
	assert.equal(hit(fresh.x - 4, fresh.y), 11);
	assert.ok(full.y < fresh.y, 'time runs upward');
});

test('keeps callouts of simultaneous events apart', () => {
	const events = ['A', 'B', 'C'].map((name) => ({ day: 15, label: `16 Jan · ${name}` }));
	const canvas = makeCanvas();
	const hit = cylinder49(canvas, makeOptions({ events }));
	const labels = texts(canvas).filter((t) => /· [ABC]$/.test(t.value));
	assert.equal(labels.length, 3);
	labels.forEach((t) => assert.equal(hit(t.x - 4, t.y), 10 + 'ABC'.indexOf(t.value.at(-1))));
	const ys = labels.map((t) => t.y).sort((a, b) => a - b);
	assert.ok(ys[1] - ys[0] >= 12 && ys[2] - ys[1] >= 12);
});

test('maps the left scale to calendar days', () => {
	const canvas = makeCanvas();
	const hit = cylinder49(canvas, makeOptions({ events: [] }));
	const labels = texts(canvas).filter((t) => /^\d+$/.test(t.value) && +t.value >= 4 && +t.value <= 26);
	assert.ok(labels.length >= 4);
	for (const t of labels) assert.equal(hit(t.x, t.y), 100 + Number(t.value));
});

test('returns only documented codes and -1 for blank or invalid points', () => {
	const hit = cylinder49(makeCanvas(), makeOptions({ cursor: 3 }));
	for (const [x, y] of [
		[-1, 10],
		[701, 10],
		[10, 761],
		[NaN, 10],
		[undefined, undefined],
		[698, 758]
	]) {
		assert.equal(hit(x, y), -1);
	}
	for (let y = 0; y <= 760; y += 7) {
		for (let x = 0; x <= 700; x += 7) {
			const code = hit(x, y);
			assert.ok(Number.isInteger(code));
			assert.ok(code === -1 || (code >= 0 && code <= 11) || (code >= 101 && code <= 131), String(code));
		}
	}
});

test('interpolates smoothly across 0 Aries', () => {
	const near = (start) => RATES.map(() => Array.from({ length: 125 }, (_, i) => (start + i * 0.25) % 360));
	const beadLog = (tracks) => {
		const canvas = makeCanvas();
		cylinder49(canvas, makeOptions({ tracks, cursor: 0.125, asc: 0, mc: null }));
		return canvas.log.filter((e) => e.name === 'arc').map((e) => e.args);
	};
	// The cursor falls between 359.875 and 0.125, so its beads belong at 0 (the left edge), not at 180.
	const canvas = makeCanvas();
	cylinder49(canvas, makeOptions({ tracks: near(359.875), cursor: 0.125, asc: 0, mc: null }));
	const pill = canvas.log.find((e) => e.name === 'rect').args;
	const leftEdge = pill[0] + 27,
		level = pill[1] + 8;
	const atCursor = beadLog(near(359.875)).filter(([x, y]) => Math.abs(x - leftEdge) < 1 && Math.abs(y - level) < 1);
	assert.ok(atCursor.length >= 10);
});

test('accepts unknown birth time and no events', () => {
	const canvas = makeCanvas();
	const hit = cylinder49(canvas, makeOptions({ asc: null, mc: null, events: [], aspects: [] }));
	assert.equal(typeof hit, 'function');
	assert.ok(!texts(canvas).some((t) => t.value === 'AC' || t.value === 'MC'));
});

test('selection, hover, cursor, roll and theme each change the picture', () => {
	const render = (extra) => {
		const canvas = makeCanvas();
		cylinder49(canvas, makeOptions(extra));
		return JSON.stringify(canvas.log);
	};
	const plain = render({});
	for (const extra of [
		{ selected: 4 },
		{ hover: 4 },
		{ hover: 11 },
		{ hover: 115 },
		{ cursor: 0 },
		{ roll: 30 },
		{ tilt: 60 },
		{ dark: false }
	])
		assert.notEqual(render(extra), plain, JSON.stringify(extra));
});

test('returns a blank hit test when the canvas has no size', () => {
	assert.equal(cylinder49(makeCanvas(0, 0), makeOptions())(0, 0), -1);
});
test('midnight labels and selects the day that just began', () => {
	const canvas = makeCanvas();
	const hit = cylinder49(canvas, makeOptions({ cursor: 27, events: [] }));
	const [day, x, y] = canvas.log.filter((e) => e.name === 'fillText').at(-1).args;
	assert.equal(day, '28');
	assert.equal(hit(x, y), 128);
});

// tracks77.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks77 } from './tracks77.mjs';

const START = 2460000;
const END = 2470000;
const MID = 2465010;
const H = 560;
const WIDTHS = [220, 390, 768, 1200];
const COLORS = ['#e8a33d', '#b8c4e0', '#8fa38a', '#e58fa8', '#d3563c', '#5a8fd6', '#a08a5c', '#7d6bd0', '#c0506a'];
const NAMES = [
	'Releasing',
	'Releasing',
	'Firdaria',
	'Firdaria',
	'Dasha',
	'Dasha',
	'Profection',
	'Decennials',
	'Bounds',
	'Transits'
];

function makeRows(counts = [3, 9, 4, 14, 5, 21, 8, 6, 12, 40]) {
	let id = 0;
	return counts.map((n, r) => ({
		name: NAMES[r],
		sub: r % 2 ? 'Sub-periods' : 'Spirit',
		minor: r % 2 === 1,
		segments: Array.from({ length: n }, (_, i) => {
			const planet = (i + r) % 9;
			const at = (k) => START - 500 + (k * (END - START + 1000)) / n;
			return {
				id: id++,
				start: at(i),
				end: at(i + 1),
				planet,
				glyph: '♑',
				label: 'Capricorn',
				detail: '2025 – 2032',
				color: COLORS[planet]
			};
		})
	}));
}
const TICKS = Array.from({ length: 12 }, (_, i) => ({ t: START + i * 900, label: String(2023 + i * 2) }));

function mockCanvas(width, height = H) {
	const log = { texts: [], styles: [], outlines: [], transforms: [] };
	const state = { font: '10px serif' };
	const gradient = () => ({ addColorStop: (_, color) => log.styles.push(color) });
	const measure = (text) =>
		[...String(text).replace('\uFE0E', '')].length * parseFloat(state.font.match(/([\d.]+)px/)[1]) * 0.55;
	const methods = {
		createLinearGradient: gradient,
		createRadialGradient: gradient,
		measureText: (text) => ({ width: measure(text) }),
		fillText: (text, x, y) => {
			const size = parseFloat(state.font.match(/([\d.]+)px/)[1]);
			log.texts.push({ text: text.replace('\uFE0E', ''), x, y, w: measure(text), size });
		},
		strokeRect: (...box) => log.outlines.push({ box, style: state.strokeStyle }),
		setTransform: (...m) => log.transforms.push(m)
	};
	const ctx = new Proxy(state, {
		get: (target, key) => methods[key] ?? target[key] ?? (() => {}),
		set: (target, key, value) => {
			target[key] = value;
			if (key === 'fillStyle' && typeof value === 'string') log.styles.push(value);
			return true;
		}
	});
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx, log };
}

function draw(width = 1200, extra = {}) {
	const canvas = mockCanvas(width);
	const rows = extra.rows ?? makeRows();
	const api = tracks77(canvas, {
		dark: true,
		start: START,
		end: END,
		time: MID,
		ticks: TICKS,
		hover: -1,
		selected: -1,
		...extra,
		rows
	});
	return { canvas, rows, api, log: canvas.log };
}

// Vertical centre of each row, found only through hit().
function rowCentres(api, width) {
	const runs = [];
	let last = -1;
	for (let y = 0; y < H; y += 0.5) {
		const id = api.hit(width * 0.6, y);
		if (id !== -1 && id !== last) runs.push([y, y]);
		else if (id !== -1) runs.at(-1)[1] = y;
		last = id;
	}
	return runs.map(([a, b]) => (a + b) / 2);
}

test('timeAt clamps to the viewport and never runs backwards', () => {
	for (const width of WIDTHS) {
		const { api } = draw(width);
		assert.equal(api.timeAt(-100), START);
		assert.equal(api.timeAt(0), START);
		assert.equal(api.timeAt(width), END);
		assert.equal(api.timeAt(width + 100), END);
		let previous = START;
		for (let x = 0; x <= width; x += 1) {
			const t = api.timeAt(x);
			assert.ok(t >= previous && t <= END);
			previous = t;
		}
	}
});

test('every visible segment is hit once, in order, at its own time', () => {
	for (const width of WIDTHS) {
		const { api, rows } = draw(width);
		const centres = rowCentres(api, width);
		assert.equal(centres.length, rows.length);
		rows.forEach((row, r) => {
			const ids = [];
			for (let x = 0; x <= width; x += 0.25) {
				const id = api.hit(x, centres[r]);
				if (id === -1) continue;
				if (id !== ids.at(-1)) ids.push(id);
				const seg = row.segments.find((s) => s.id === id);
				const t = api.timeAt(x);
				assert.ok(t >= seg.start - 0.01 && t <= seg.end + 0.01);
			}
			const expected = row.segments.filter((s) => s.end > START && s.start < END).map((s) => s.id);
			assert.deepEqual(ids, expected);
		});
	}
});

test('headers, the tick band, row gaps and outside points miss', () => {
	const { api } = draw(768);
	const centres = rowCentres(api, 768);
	for (const y of centres) {
		assert.equal(api.hit(5, y), -1);
		assert.equal(api.hit(-5, y), -1);
		assert.equal(api.hit(769, y), -1);
	}
	assert.equal(api.hit(460, 5), -1);
	assert.equal(api.hit(460, H + 5), -1);
	for (let i = 1; i < centres.length; i++) {
		let gap = false;
		for (let y = centres[i - 1]; y < centres[i]; y += 0.5) gap ||= api.hit(460, y) === -1;
		assert.ok(gap, `gap above row ${i}`);
	}
});

test('minor rows are shorter than major rows', () => {
	const { api } = draw(768);
	const height = [0, 0];
	const minorIds = new Set(
		makeRows()
			.filter((r) => r.minor)
			.flatMap((r) => r.segments.map((s) => s.id))
	);
	for (let y = 0; y < H; y += 0.5) {
		const id = api.hit(460, y);
		if (id !== -1) height[minorIds.has(id) ? 1 : 0] += 1;
	}
	assert.ok(height[1] < height[0]);
});

test('backing store follows the device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const { canvas, log } = draw(390);
		assert.equal(canvas.width, 780);
		assert.equal(canvas.height, H * 2);
		assert.deepEqual(log.transforms[0], [2, 0, 0, 2, 0, 0]);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('themes differ and segment colours reach the canvas', () => {
	const brightness = (hex) => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
	const dark = draw(1200, { dark: true }).log.styles;
	const light = draw(1200, { dark: false }).log.styles;
	assert.ok(brightness(dark[0]) < 150);
	assert.ok(brightness(light[0]) > 650);
	for (const styles of [dark, light]) {
		for (const hex of COLORS) {
			const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
			assert.ok(
				styles.some((s) => s.startsWith(`rgba(${channels},`)),
				hex
			);
		}
	}
});

test('short hex colours are accepted', () => {
	const rows = makeRows([1]);
	rows[0].segments[0].color = '#f80';
	assert.ok(draw(768, { rows }).log.styles.some((s) => s.startsWith('rgba(255,136,0,')));
});

test('current, hovered and selected segments are outlined', () => {
	const later = END + 5000;
	assert.equal(draw(1200).log.outlines.length, 10);
	assert.equal(draw(1200, { time: later }).log.outlines.length, 0);
	const hover = draw(1200, { time: later, hover: 1 }).log.outlines;
	const selected = draw(1200, { time: later, selected: 1 }).log.outlines;
	assert.equal(hover.length, 1);
	assert.equal(selected.length, 1);
	assert.notEqual(hover[0].style, selected[0].style);
	assert.equal(draw(1200, { time: later, hover: null, selected: undefined }).log.outlines.length, 0);
});

test('text stays inside the canvas and never overlaps', () => {
	for (const width of WIDTHS) {
		for (const dark of [true, false]) {
			const { texts } = draw(width, { dark }).log;
			assert.ok(texts.length > 10);
			texts.forEach((a, i) => {
				assert.ok(a.x >= 0 && a.x + a.w <= width + 0.01, `${a.text} at ${width}`);
				assert.ok(a.y - a.size / 2 >= 0 && a.y + a.size / 2 <= H, `${a.text} at ${width}`);
				for (const b of texts.slice(i + 1)) {
					const apart =
						a.x + a.w <= b.x + 0.01 ||
						b.x + b.w <= a.x + 0.01 ||
						Math.abs(a.y - b.y) >= (a.size + b.size) * 0.4;
					assert.ok(apart, `${a.text} / ${b.text} at ${width}`);
				}
			});
		}
	}
});

test('segment text stays within its own segment', () => {
	for (const width of WIDTHS) {
		const { api, log } = draw(width);
		for (const t of log.texts.filter((k) => ['Capricorn', '2025 – 2032', '♑'].includes(k.text))) {
			const id = api.hit(t.x, t.y);
			assert.notEqual(id, -1);
			assert.equal(api.hit(t.x + t.w - 0.1, t.y), id);
		}
	}
});

test('wide segments show label and detail, narrow ones only the glyph', () => {
	const wide = draw(1200, { rows: makeRows([2]) }).log.texts.map((t) => t.text);
	assert.ok(wide.includes('Capricorn') && wide.includes('2025 – 2032'));
	const narrow = draw(1200, { rows: makeRows([60]) }).log.texts.map((t) => t.text);
	assert.ok(narrow.includes('♑'));
	assert.ok(!narrow.includes('Capricorn') && !narrow.includes('2025 – 2032'));
});

test('redrawing the same view gives the same picture', () => {
	assert.deepEqual(draw(768).log, draw(768).log);
});

test('empty rows, a missing context and an empty time span are safe', () => {
	assert.equal(draw(768, { rows: [], ticks: [] }).api.hit(400, 200), -1);
	const canvas = { ...mockCanvas(768), getContext: () => null };
	const api = tracks77(canvas, { dark: true, start: START, end: END, time: MID, rows: makeRows(), ticks: TICKS });
	assert.equal(api.timeAt(768), END);
	assert.notEqual(api.hit(460, 60), -1);
	const flat = draw(768, { end: START }).api;
	assert.equal(flat.timeAt(400), START);
	assert.equal(flat.hit(400, 200), -1);
});

test('Timeline labels select rows outside the seekable plot', () => {
	for (const width of [220, 320, 768, 1200]) {
		const { api } = draw(width);
		assert.ok(api.plotLeft >= 64 && api.plotLeft < width / 2);
		assert.equal(api.rowAt(5), -1);
		rowCentres(api, width).forEach((y, i) => assert.equal(api.rowAt(y), i));
	}
});

test('Timeline honours the supplied theme and keeps all captions at 11px or larger', () => {
	for (const width of WIDTHS) {
		const { log } = draw(width, { palette: { text: '#909abc', soft: '#778899' } });
		assert.ok(log.styles.includes('#909abc'));
		assert.ok(log.styles.includes('#778899'));
		assert.ok(log.texts.every((t) => t.size >= 11));
	}
});

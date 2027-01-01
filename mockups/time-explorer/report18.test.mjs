// report18.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { contain18, grid18, planRows18, report18, tileLayout18, wrap18 } from './report18.mjs';

const measure = (text) => [...text].length * 10;
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const chart = (width, height) => ({ title: 'Wheel', caption: 'Placidus houses', canvas: { width, height }, rows: [] });
const list = (rows, extra = {}) => ({ title: 'Aspects', caption: 'Closest first', canvas: null, rows, ...extra });

function render(items, dark = false) {
	const images = [],
		texts = [],
		fills = [];
	const width = (text, font) => [...text].length * Number(/(\d+)px/.exec(font)[1]) * 0.5;
	const ctx = new Proxy(
		{},
		{
			get(state, key) {
				if (key === 'measureText') return (text) => ({ width: width(text, state.font) });
				if (key === 'drawImage') return (_, x, y, w, h) => images.push({ x, y, w, h });
				if (key === 'fillRect') return () => fills.push(state.fillStyle);
				if (key === 'fillText')
					return (text, x, y) => {
						const w = width(text, state.font),
							size = Number(/(\d+)px/.exec(state.font)[1]);
						texts.push({ text, x: state.textAlign === 'right' ? x - w : x, y: y - size * 0.8, w, h: size });
					};
				return key in state ? state[key] : () => {};
			}
		}
	);
	const document = { createElement: () => ({ getContext: () => ctx }) };
	return { canvas: report18(items, { dark, document }), images, texts, fills };
}

test('grids stay on the page without overlaps', () => {
	for (const n of [1, 2, 3, 4]) {
		const { width, height, tiles } = grid18(n);
		assert.equal(width, 2200);
		assert.equal(tiles.length, n);
		tiles.forEach((a, i) => {
			assert.ok(a.x >= 0 && a.x + a.w <= width && a.y + a.h <= height);
			tiles.slice(i + 1).forEach((b) => assert.ok(!hit(a, b)));
		});
	}
});

test('title, body and caption stay separate at their longest', () => {
	const { title, body, caption } = tileLayout18(grid18(4).tiles[0], 2, 3);
	assert.ok(body.h > 500);
	assert.ok(title.y + title.h < body.y && body.y + body.h < caption.y);
});

test('images keep aspect, stay centred and are not enlarged', () => {
	const box = { x: 10, y: 20, w: 900, h: 600 };
	assert.deepEqual(contain18(3000, 1000, box), { x: 10, y: 170, w: 900, h: 300 });
	assert.deepEqual(contain18(300, 200, box), { x: 310, y: 220, w: 300, h: 200 });
	assert.equal(contain18(0, 200, box), null);
});

test('wrapping keeps all text unless limited', () => {
	const text = 'Moon trine Venus extraordinarilylongword end';
	const lines = wrap18(text, 100, measure);
	assert.ok(lines.every((line) => measure(line) <= 100));
	assert.equal(lines.join('').replaceAll(' ', ''), text.replaceAll(' ', ''));
	const cut = wrap18(text, 100, measure, 2);
	assert.equal(cut.length, 2);
	assert.ok(cut[1].endsWith('…') && measure(cut[1]) <= 100);
});

test('row plan counts every hidden line and leaves room for the notice', () => {
	const rows = Array.from({ length: 12 }, (_, i) => `Row ${i}`);
	assert.equal(planRows18(rows, 200, 120, 10, measure).hidden, 0);
	const cut = planRows18(rows, 200, 50, 10, measure);
	assert.deepEqual([cut.lines.length, cut.hidden], [4, 8]);
});

test('report places charts in their tiles and never overlaps text', () => {
	const long = 'A long description of this view '.repeat(20);
	const items = [chart(2400, 1200), list(Array(80).fill(long), { title: long, caption: long }), chart(1000, 1600)];
	const { canvas, images, texts } = render(items);
	const { tiles, height } = grid18(3);
	assert.deepEqual([canvas.width, canvas.height], [2200, height]);
	[
		[0, 2],
		[2, 1000 / 1600]
	].forEach(([index, aspect], i) => {
		const image = images[i],
			tile = tiles[index];
		assert.ok(Math.abs(image.w / image.h - aspect) < 0.01);
		assert.ok(image.x >= tile.x && image.x + image.w <= tile.x + tile.w);
		assert.ok(texts.every((text) => !hit(text, image)));
	});
	assert.ok(texts.some(({ text }) => /^\+ \d+ more lines not shown$/.test(text)));
	texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => assert.ok(!hit(a, b), `${a.text} / ${b.text}`)));
});

test('themes differ and only provided report fields are drawn', () => {
	const items = [list(['Sun square Mars'], { birthDate: 'SECRET' })];
	const light = render(items),
		dark = render(items, true);
	assert.notEqual(light.fills[0], dark.fills[0]);
	const drawn = light.texts.map(({ text }) => text);
	for (const text of ['NatalView', 'Aspects', 'Closest first', 'Sun square Mars']) assert.ok(drawn.includes(text));
	assert.ok(!drawn.join(' ').includes('SECRET'));
});

test('invalid input is rejected', () => {
	assert.throws(() => render([]), RangeError);
	assert.throws(() => render(Array(5).fill(list(['x']))), RangeError);
	assert.throws(() => render([{ ...chart(10, 10), rows: ['x'] }]), TypeError);
	assert.throws(() => render([list(null)]), TypeError);
});

test('report export keeps the current horizon or rainbow table after switching views', async () => {
	const { readFileSync } = await import('node:fs');
	const { runInNewContext } = await import('node:vm');
	const html = readFileSync(new URL('./explorer.html', import.meta.url), 'utf8');
	const code = html.slice(html.indexOf('function item18('), html.indexOf('function exportSquare27('));
	const item = runInNewContext(code + '\nitem18', {
		supports16: () => false,
		letter10: () => 'A',
		stamp: () => 'noon'
	});
	const p = {
		method: { value: 'Natal' },
		caption: { textContent: 'noon' },
		cv: { hidden: true },
		world69: {
			cells: [
				['City', 'Sun state'],
				['Delhi', 'Sun on edge']
			]
		},
		arc70: { cells: [['Direction'], ['Crown']] }
	};
	for (const [mode, key] of [
		[105, 'world69'],
		[106, 'arc70']
	]) {
		const exported = item({ ...p, mode });
		assert.equal(exported.cells, p[key].cells);
		assert.equal(exported.rows[1], p[key].cells[1].join(' · '));
	}
});

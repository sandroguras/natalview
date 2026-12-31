// european28.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { european28 } from './european28.mjs';

const theme = { ink: '#221d18', metal: '#b9975b', bg: '#fffaf0', line: '#d8c7a0' };
const planet = (i, extra = {}) => ({ i, glyph: '♂', name: `Planet ${i}`, color: '#a33a2a', retro: false, ...extra });
const makeHouses = (count = 0) =>
	Array.from({ length: 12 }, (_, h) => ({
		n: h + 1,
		cusp: '♈ 24°01′',
		planets: Array.from({ length: count }, (_, k) => planet(h * 10 + k))
	}));
const render = (options = {}) =>
	european28({
		houses: makeHouses(),
		active: -1,
		selected: -1,
		theme,
		title: 'Natal',
		subtitle: 'Tropical · Placidus',
		...options
	});

const triangles = (svg) =>
	[...svg.matchAll(/data-house28="(\d+)".*?<polygon points="([^"]+)"/g)].map(([, n, points]) => ({
		n: Number(n),
		poly: points.split(' ').map((p) => p.split(',').map(Number))
	}));
const cells = (svg) =>
	[
		...svg.matchAll(
			/data-planet28="([^"]+)" data-in-house28="(\d+)".*?<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/g
		)
	].map(([, id, n, x, y, size]) => ({ id, n: Number(n), x: +x, y: +y, size: +size }));
const cross = ([ax, ay], [bx, by], [px, py]) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);
const inside = (point, [a, b, c]) => {
	const sides = [cross(a, b, point), cross(b, c, point), cross(c, a, point)];
	return sides.every((v) => v >= 0) || sides.every((v) => v <= 0);
};

test('returns a responsive standalone SVG without ids or external references', () => {
	const svg = render({ houses: makeHouses(2) });
	assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 480 480"/);
	assert.match(svg, /<\/svg>$/);
	assert.match(svg, /width:100%;height:auto/);
	assert.doesNotMatch(svg, /\s(id|class|href|xlink:href)=|url\(|<style|<script|NaN|undefined|Infinity/);
	assert.match(svg, />Natal<\/text>/);
	assert.match(svg, />Tropical · Placidus<\/text>/);
});

test('places houses counterclockwise from the left and tiles the ring', () => {
	const found = triangles(render());
	assert.deepEqual(
		found.map((h) => h.n),
		[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
	);
	assert.deepEqual(found[0].poly, [
		[10, 240],
		[140, 140],
		[140, 340]
	]);
	assert.deepEqual(found[3].poly, [
		[240, 470],
		[140, 340],
		[340, 340]
	]);
	assert.deepEqual(found[6].poly, [
		[470, 240],
		[340, 340],
		[340, 140]
	]);
	assert.deepEqual(found[9].poly, [
		[240, 10],
		[340, 140],
		[140, 140]
	]);
	const area = found.reduce((sum, { poly: [a, b, c] }) => sum + Math.abs(cross(a, b, c)) / 2, 0);
	assert.equal(area + 200 * 200, 460 * 460);
});

test('fits one to ten planets inside every triangle without overlap', () => {
	for (let count = 1; count <= 10; count++) {
		const svg = render({ houses: makeHouses(count) });
		const all = cells(svg);
		assert.equal(all.length, count * 12);
		for (const { n, poly } of triangles(svg)) {
			const own = all.filter((cell) => cell.n === n);
			assert.equal(own.length, count);
			own.forEach((a, k) => {
				assert.ok(a.size >= 20, `house ${n}: cell too small`);
				for (const dx of [0, a.size])
					for (const dy of [0, a.size]) {
						assert.ok(inside([a.x + dx, a.y + dy], poly), `house ${n}: planet ${a.id} leaves the triangle`);
					}
				for (const b of own.slice(k + 1)) {
					const apart = Math.abs(a.x - b.x) >= a.size - 0.02 || Math.abs(a.y - b.y) >= a.size - 0.02;
					assert.ok(apart, `house ${n}: planets ${a.id} and ${b.id} overlap`);
				}
			});
		}
	}
});

test('keeps planets clear of the house label', () => {
	const svg = render({ houses: makeHouses(10) });
	const labels = [...svg.matchAll(/data-house28="(\d+)".*?<text x="[\d.]+" y="([\d.]+)"/g)];
	assert.equal(labels.length, 12);
	for (const [, n, baseline] of labels) {
		const middle = Number(baseline) - 4;
		for (const cell of cells(svg).filter((c) => c.n === Number(n))) {
			assert.ok(cell.y + cell.size <= middle + -8.9 || cell.y >= middle + 8.9);
		}
	}
});

test('exposes houses as buttons and marks only the active one', () => {
	const svg = render({ active: 4 });
	const buttons = [
		...svg.matchAll(
			/<g data-house28="(\d+)" role="button" tabindex="0" aria-label="([^"]+)" aria-pressed="(true|false)"/g
		)
	];
	assert.equal(buttons.length, 12);
	assert.deepEqual(
		buttons.filter((b) => b[3] === 'true').map((b) => b[1]),
		['4']
	);
	assert.equal(buttons[0][2], 'House 1, cusp ♈ 24°01′, no planets');
	assert.doesNotMatch(render(), /aria-pressed="true"/);
});

test('marks the selected planet, including id zero', () => {
	const pressed = (svg) => [...svg.matchAll(/data-planet28="(\d+)"[^>]*aria-pressed="true"/g)].map((m) => m[1]);
	assert.deepEqual(pressed(render({ houses: makeHouses(2), selected: 0 })), ['0']);
	assert.deepEqual(pressed(render({ houses: makeHouses(2), selected: 31 })), ['31']);
	assert.deepEqual(pressed(render({ houses: makeHouses(2), selected: -1 })), []);
});

test('marks retrograde planets visibly and in the accessible name', () => {
	const houses = makeHouses();
	houses[4].planets = [planet(1, { name: 'Mars', retro: true }), planet(2, { name: 'Venus' })];
	const svg = render({ houses });
	assert.equal(svg.match(/data-retro28=/g).length, 1);
	assert.match(svg, /aria-label="Mars, retrograde, house 5"/);
	assert.match(svg, /aria-label="Venus, house 5"/);
});

test('escapes text and rejects unsafe colors', () => {
	const attack = `"><script>alert('x')</script>&`;
	const houses = makeHouses();
	houses[0] = {
		n: 1,
		cusp: attack,
		planets: [planet(attack, { glyph: '<b>', name: attack, color: 'url(https://example.com/x)' })]
	};
	const svg = render({ houses, title: '<i>&', subtitle: attack, theme: { ...theme, ink: '"/><script>' } });
	assert.doesNotMatch(svg, /<script|<b>|<i>|example\.com/);
	assert.match(svg, />&lt;i&gt;&amp;<\/text>/);
	assert.match(svg, /&lt;script&gt;/);
});

test('uses text symbols, shortens long titles and tolerates missing data', () => {
	assert.ok(render().includes('♈\ufe0e 24°01′'));
	assert.match(render({ title: 'Long title '.repeat(12) }), /…<\/text>/);
	const empty = european28({ houses: [] });
	assert.equal(triangles(empty).length, 12);
	assert.doesNotMatch(empty, /NaN|undefined/);
});

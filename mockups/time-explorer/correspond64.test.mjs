import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chart64, move64, values64 } from './correspond64.mjs';
import { planetaryHour } from './cycles.mjs';
const positions = [0, 10, 20, 30, 40, 50, 60];
test('day and hour follow sunrise even across midnight', () => {
	const rise = 2451544.75;
	for (let n = 0; n < 24; n++) {
		const hour = planetaryHour(rise + (n + 0.5) / 24, [rise, rise + 1], [rise + 0.5]);
		const result = chart64(positions, 270, hour);
		assert.equal(result.day, 0);
		assert.equal(result.current, n % 7);
		if (!n) assert.equal(result.marks[0], 'Day · Hour · Ruler');
	}
});
test('unknown birth location drops all marks and keeps planet table', () => {
	const a = chart64(positions, null, null);
	assert.ok(a.marks.every((v) => v === ''));
	assert.equal(a.cells.length, 8);
	assert.deepEqual(a.longitudes, [60, 50, 40, 0, 30, 20, 10]);
	assert.equal(a.cells[4][0], 'Sun');
});
test('each rising sign maps back to its own traditional ruler', () => {
	const names = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
	names.forEach((name, i) => {
		const a = chart64(positions, i * 30, null);
		assert.ok(values64[3][a.ruler].includes(name));
	});
	assert.equal(chart64(positions, 360, null).ruler, 2);
	assert.equal(chart64(positions, -1, null).ruler, 1);
});
test('all 56 cells reachable by keyboard with reversible wrapping', () => {
	let i = 49;
	const seen = new Set();
	for (let r = 0; r < 8; r++) {
		for (let c = 0; c < 7; c++) {
			seen.add(i);
			const j = move64(i, 'ArrowRight');
			assert.equal(move64(j, 'ArrowLeft'), i);
			i = j;
		}
		const j = move64(i, 'ArrowDown');
		assert.equal(move64(j, 'ArrowUp'), i);
		i = j;
	}
	assert.equal(i, 49);
	assert.equal(seen.size, 56);
});

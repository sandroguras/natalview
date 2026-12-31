import assert from 'node:assert/strict';
import test from 'node:test';
import { csv18, planetRows18 } from './publishing.mjs';
test('CSV quotes commas, protects formulas and ignores private chart data', () => {
	const csv = csv18([
		{
			title: 'Chart "A"',
			caption: 'x,y',
			cells: [
				[' +CMD', ' =2+3', '@foo', 'z'],
				['-2', 'test\nline']
			],
			name: 'not included',
			data: { bd: 'not included' }
		}
	]);
	assert.doesNotMatch(csv, /not included/);
	assert.ok(csv.includes('"Chart ""A""","x,y"'));
	assert.ok(csv.includes(`"'+CMD","'=2+3","'@foo · z"`));
	assert.ok(csv.includes(`"'-2","test line"`));
	assert.equal(csv.trim().split('\r\n').length, 3);
});
test('planet rows include longitude and motion only where known', () => {
	const points = [{ lon: 31.5, speed: -0.5 }];
	const names = ['Moon'],
		signs = ['Aries', 'Taurus'];
	assert.deepEqual(planetRows18(points, [4], names, signs, false), [
		['Moon', '31.500000°', 'Taurus', 'House 4', 'Retrograde']
	]);
	assert.deepEqual(planetRows18(points, null, names, signs, true), [['Moon', '31.500000°', 'Taurus']]);
});

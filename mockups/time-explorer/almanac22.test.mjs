import test from 'node:test';
import assert from 'node:assert/strict';
import { longCount22, civil22 } from './almanac22.mjs';
test('Long Count carries across each period and matches the calendar reference', () => {
	assert.equal(longCount22('2026-12-30'), '13.0.14.4.2');
	assert.equal(longCount22('2012-12-20'), '12.19.19.17.19');
	assert.equal(longCount22('2012-12-21'), '13.0.0.0.0');
});
test('civil date and Long Count follow the selected zone at UTC midnight', () => {
	const ms = Date.UTC(2026, 11, 30, 0, 15);
	assert.equal(civil22(ms, 'Asia/Tokyo'), '2026-12-30');
	assert.equal(longCount22(civil22(ms, 'America/New_York')), '13.0.14.4.1');
});
import { almanac22 } from './almanac22.mjs';
test('phase markers follow the local date and preserve the exact timestamp for navigation', () => {
	const ms = Date.UTC(2026, 11, 30, 2);
	const noon = Date.UTC(2026, 11, 29, 20);
	const html = almanac22({
		ms,
		zone: 'America/Los_Angeles',
		id: 'gregory',
		dates: [{ id: 'gregory', name: 'Gregorian', text: '29 December 2026' }],
		month: {
			title: 'December',
			prev: 0,
			next: 2 * ms,
			days: [{ ms: noon, iso: '2026-12-29', day: 29, weekday: 2 }]
		},
		disc: () => '',
		moon: () => 0,
		events: [{ ms, name: 'Phase', angle: 90, time: '18:00' }],
		lo: 1,
		hi: ms
	});
	assert.match(html, /aria-pressed="true" aria-label="2026-12-29 · Phase"/);
	assert.ok(html.includes('data-visit22="' + noon + '"'));
	assert.ok(html.includes('data-visit22="' + ms + '"'));
	assert.equal(html.match(/disabled/g).length, 2);
});

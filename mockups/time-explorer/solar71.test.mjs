import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { archive71, first71, last71, midnight71, reportDay71, iso71 } from './solar71.mjs';
const db = archive71(readFileSync(new URL('./groups71.bin', import.meta.url)));
const day = Date.UTC(2000, 0, 1) / 86400000;
test('opening and closing reports are dated independently', () => {
	const closing = reportDay71(day, false);
	assert.equal(iso71(closing), '2000-01-02');
	const report = db.read(closing);
	assert.equal(report.title, '29 spots in 4 groups');
	assert.equal(report.groups[0].id, '8810');
	assert.equal(report.groups[0].area, 270);
	assert.ok(Math.abs(Math.hypot(report.groups[0].x, report.groups[0].y) - 0.701) < 1e-8);
	assert.ok(report.groups[0].x > 0 && report.groups[0].y < 0);
	assert.equal(report.cells.length, 5);
	assert.equal(db.read(reportDay71(day, true)).groups.length, 6);
	assert.equal(reportDay71(midnight71 - 1, false), midnight71 - 1);
	assert.equal(db.read(midnight71 - 1).groups[0].count, null);
});
test('absent observations stay distinct from quiet days', () => {
	assert.equal(db.read(first71).state, 'Missing report');
	assert.equal(db.read(first71 - 1).state, 'Outside archive');
	assert.equal(db.read(last71 + 1).state, 'Outside archive');
	assert.equal(db.read(last71).state, 'Reported');
	assert.equal(db.read(Date.UTC(2009, 0, 1) / 86400000).state, 'No groups recorded');
});
test('wings are chronological and cover only the surrounding eleven years each way', () => {
	const h = db.wings(day);
	assert.ok(h.length > 10000 && h[0].dt < -10.9 && h.at(-1).dt > 10.9);
	assert.ok(h.every((x, i) => x.day !== day && Math.abs(x.dt) <= 11 && (!i || x.day >= h[i - 1].day)));
	assert.ok(db.wings(first71).every((x) => x.dt > 0));
});

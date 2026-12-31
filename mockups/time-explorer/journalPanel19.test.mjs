import test from 'node:test';
import assert from 'node:assert/strict';
import { nearby19 } from './journalPanel19.mjs';

test('timeline picks every nearby observation, nearest first without changing the journal order', () => {
	const records = [110, 102, 100, 98, 90, 89].map((time) => ({ time }));
	assert.deepEqual(
		nearby19(records, 100, 10).map((r) => r.time),
		[100, 102, 98, 110, 90]
	);
	assert.equal(records[0].time, 110);
	assert.deepEqual(nearby19(records, 70, 10), []);
});

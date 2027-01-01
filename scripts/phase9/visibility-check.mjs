import assert from 'node:assert/strict';
import Explorer from './node-explorer.mjs';
import { helio53 } from '../../mockups/time-explorer/twilight53.mjs';
const sw = new Explorer();
const first = 2451544.5;
for (const [id, lat] of [
	['alCMa', 51.5],
	['alCMa', 30],
	['alCMa', -34],
	['alTau', 30],
	['alBoo', 51.5]
]) {
	for (const evening of [false, true]) {
		const at = (t) => helio53(sw, t, [0, lat, 0], { id }, evening);
		const event = at(first);
		assert(event && event.start < event.peak && event.peak < event.end);
		const again = at(event.end + 1);
		assert(again && again.peak - event.peak > 350 && again.peak - event.peak < 380);
		assert.equal(event.trail[0].alt > event.trail.at(-1).alt, evening);
	}
}
for (const [id, lat] of [
	['alLyr', 51.5],
	['alCMa', 80],
	['missing', 30]
])
	for (const evening of [false, true]) assert.equal(helio53(sw, first, [0, lat, 0], { id }, evening), null);

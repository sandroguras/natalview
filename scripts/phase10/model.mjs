import { Compact } from '../phase8/engine.mjs';
export { deltaTSeconds, heliocentricState, lunarIllumination, siderealTimeDeg } from '../phase8/engine.mjs';
export function combine(core, extra) {
	const cut = 1220056;
	if (core.length !== 1333516 || (extra && extra.length !== 924102)) throw Error('Invalid table size');

	const bytes = new Uint8Array(core.length + extra.length);
	bytes.set(core.subarray(0, cut));
	bytes.set(extra, cut);
	bytes.set(core.subarray(cut), cut + extra.length);
	return bytes;
}
export function createModel(core, extra) {
	return extra ? new Compact(combine(core, extra)) : new Compact(core, 1220056);
}

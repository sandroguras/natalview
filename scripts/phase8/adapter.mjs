// Injected only in the migration rehearsal. No fallback is permitted here.
import { readFileSync } from 'node:fs';
import { bodyPosition, initEphemeris as load } from './engine.mjs';
export {
	bodyPosition,
	deltaTSeconds,
	houseData,
	nextEclipse,
	equatorialPosition,
	heliocentricState,
	lunarIllumination,
	siderealTimeDeg
} from './engine.mjs';
let pending;
export function initEphemeris() {
	return (pending ??= load(readFileSync('.cache/sky8.bin')).catch((error) => {
		pending = undefined;
		throw error;
	}));
}
export { initEphemeris as initCharts, initEphemeris as initNatal };
export const positionsFor = () => bodyPosition;
export async function preparePositionsFor() {
	await initEphemeris();
	return bodyPosition;
}

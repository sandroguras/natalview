import { bodyPosition, initEphemeris as load } from '../phase8/engine.mjs';
export {
	bodyPosition,
	deltaTSeconds,
	houseData,
	nextEclipse,
	equatorialPosition,
	heliocentricState,
	lunarIllumination,
	siderealTimeDeg
} from '../phase8/engine.mjs';
const digest = '83a8d9edf2f78cbfa87bf641e3c9ee8344a32ca4e77b8aef2bd83ab9a4220e6e';
async function initialize() {
	let bytes;
	if (import.meta.env.SSR) {
		const { default: encoded } = await import('./server-data.mjs');
		bytes = Buffer.from(encoded, 'base64');
	} else {
		const early = globalThis.natalSkyDownload;
		delete globalThis.natalSkyDownload;
		const buffer = await early;
		if (buffer) bytes = new Uint8Array(buffer);
		else {
			const response = await fetch('/sky-' + digest + '.bin');
			if (!response.ok) throw Error('Ephemeris download failed');
			bytes = new Uint8Array(await response.arrayBuffer());
		}
	}
	const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (v) =>
		v.toString(16).padStart(2, '0')
	).join('');
	if (actual !== digest) throw Error('Ephemeris integrity failure');
	await load(bytes);
}
let pending;
export function initEphemeris() {
	return (pending ??= initialize().catch((error) => {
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

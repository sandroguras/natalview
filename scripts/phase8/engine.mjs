import { unpack } from './unpack.mjs';
import { Model, names } from '../phase6/model.mjs';
import { table, boundaries } from '../phase7/table.mjs';
import { deltaTSeconds } from '../phase7/engine.mjs';
import { equator, latitudes } from './latitude.mjs';
import { stations, wrap } from './patches.mjs';
export { names, deltaTSeconds };
export { heliocentricState, lunarIllumination, siderealTimeDeg } from '../phase7/sky.mjs';
function range(tt) {
	let p = 0;
	while (tt >= boundaries[p + 1]) p++;
	if (!Number.isFinite(tt) || p >= 6 || tt < boundaries[0]) throw RangeError('Unsupported date');
	return p;
}
// Blend overlapping samples for 30 days, including the derivative of the weight.
function across(tt, id, at, angle) {
	const p = range(tt),
		edge = p > 0 && tt - boundaries[p] < 15 ? p : p < 5 && boundaries[p + 1] - tt < 15 ? p + 1 : 0;
	if (!edge) return at(tt, id, p);
	const a = at(tt, id, edge - 1),
		b = at(tt, id, edge);
	const u = (tt - boundaries[edge] + 15) / 30,
		w = u * u * (3 - 2 * u);
	if (!angle) return a + (b - a) * w;
	const d = wrap(b.lon - a.lon);
	return { lon: (a.lon + w * d + 360) % 360, speed: a.speed + w * (b.speed - a.speed) + (d * u * (1 - u)) / 5 };
}
export class Compact extends Model {
	constructor(bytes, coreEnd) {
		const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
		const a = coreEnd ?? 8 + header.getUint32(0, true),
			b = coreEnd ?? a + header.getUint32(4, true);
		const lon = table(bytes.subarray(8, a), unpack, coreEnd ? 4 : 6),
			fix = stations(bytes.subarray(b), lon);
		super(undefined, undefined, (tt, id) => fix(tt, id, across(tt, id, lon, true)));
		const lat = coreEnd
			? () => {
					throw Error('Map data not initialised');
				}
			: latitudes(bytes.subarray(a, b));
		this.latitude = (tt, id) => across(tt, id, lat, false);
	}
	julianTT(jd) {
		return jd + deltaTSeconds(jd) / 86400;
	}
	sky(tt, id) {
		if (!Number.isInteger(id) || id < 0 || id > 9) throw RangeError('Unsupported sky body');
		return equator(tt, this.grid(tt, id).lon, this.latitude(tt, id));
	}
}
let model;
export async function initEphemeris(bytes) {
	model ??= new Compact(bytes);
}
export const equatorialPosition = (jd, name) => model.sky(model.julianTT(jd), names.indexOf(name));
export const bodyPosition = (jd, name, zodiac) => model.bodyPosition(jd, name, zodiac);
export const houseData = (jd, lat, lon, system, zodiac) => model.houseData(jd, lat, lon, system, zodiac);
export const nextEclipse = (jd, body) => model.nextEclipse(jd, body);

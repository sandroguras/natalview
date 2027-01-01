import { Model, names } from '../phase6/model.mjs';
import { table } from './table.mjs';
import { DeltaT_EspenakMeeus } from 'astronomy-engine';
import { toTT } from 'sizuste-ephemeris/motion';
import metadata from 'sizuste-ephemeris/data/natal.json' with { type: 'json' };
import { equatorialPosition as skyPosition } from './sky.mjs';
export function equatorialPosition(jd, name) {
	return skyPosition(jd, name, bodyPosition(jd, name, 'tropical').lon);
}
export { heliocentricState, lunarIllumination, siderealTimeDeg } from './sky.mjs';
export { names };
const { start, end, leaps, historical } = metadata;
const clock = { start, end, leaps, historical };
const forecast = (jd) => DeltaT_EspenakMeeus(jd - 2451545);
const before = historical[0] - forecast(start);
const after = 42.184 + leaps.length - forecast(end);
// Match the pinned UTC convention in range. Blend to the extrapolated
// UT model over 50 years to prevent a clock jump inside a return search.
export function deltaTSeconds(jd) {
	if (jd >= start && jd < end) return (toTT(clock, jd) - jd) * 86400;
	const edge = jd < start ? start : end;
	const weight = Math.max(0, 1 - Math.abs(jd - edge) / 18262.5);
	return forecast(jd) + (jd < start ? before : after) * weight;
}
export class Compact extends Model {
	constructor(bytes) {
		super(undefined, undefined, table(bytes));
	}
	julianTT(jd) {
		return jd + deltaTSeconds(jd) / 86400;
	}
}
let model;
export async function initEphemeris(bytes) {
	if (model) return;
	if (!bytes) throw Error('Load the Phase 7 table first');
	model = new Compact(bytes);
}
export const bodyPosition = (jd, name, zodiac) => model.bodyPosition(jd, name, zodiac);
export const houseData = (jd, lat, lon, system, zodiac) => model.houseData(jd, lat, lon, system, zodiac);
export const nextEclipse = (jd, body) => model.nextEclipse(jd, body);

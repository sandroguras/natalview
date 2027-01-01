import {
	AstroTime,
	GeoVector,
	Rotation_EQJ_ECT,
	RotateVector,
	SphereFromVector,
	Rotation_ECT_EQD,
	VectorFromSphere,
	EquatorFromVector,
	Spherical
} from 'astronomy-engine';
import { planets } from '../phase6/model.mjs';
export const scale = 20; // residual units per arcsecond
export function latitude(tt, id) {
	const t = AstroTime.FromTerrestrialTime(tt - 2451545);
	return SphereFromVector(RotateVector(Rotation_EQJ_ECT(t), GeoVector(planets[id], t, true))).lat;
}
export function equator(tt, lon, lat) {
	const t = AstroTime.FromTerrestrialTime(tt - 2451545);
	const eq = EquatorFromVector(RotateVector(Rotation_ECT_EQD(t), VectorFromSphere(new Spherical(lat, lon, 1), t)));
	return { ra: eq.ra * 15, dec: eq.dec };
}
// Uniform-grid Lagrange interpolation, with the derivative in sample units.
export function polynomial(values, k, x, left, right) {
	let value = 0,
		rate = 0;
	for (let i = left; i <= right; i++) {
		let weight = 1,
			slope = 0;
		for (let j = left; j <= right; j++)
			if (i !== j) {
				slope = (slope * (x - j) + weight) / (i - j);
				weight *= (x - j) / (i - j);
			}
		value += values[k + i] * weight;
		rate += values[k + i] * slope;
	}
	return { value, rate };
}
export function latitudes(bytes) {
	const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	let pos = 0;
	const rows = Array.from({ length: 60 }, () => {
		const start = data.getUint32(pos, true) / 2,
			step = bytes[pos + 4],
			n = data.getUint16(pos + 5, true),
			size = data.getUint32(pos + 7, true);
		pos += 11;
		const row = { start, step, n, offset: pos, end: pos + size };
		pos += size;
		return row;
	});
	if (pos !== bytes.length) throw RangeError('Invalid latitude table');
	return (tt, id, period) => {
		const row = rows[period * 10 + id];
		if (!row.values) {
			let cursor = row.offset,
				sum = 0;
			const values = new Int16Array(row.n);
			for (let i = 0; i < values.length; i++) {
				let d = data.getInt8(cursor++);
				if (d === -128) {
					d = data.getInt16(cursor, true);
					cursor += 2;
				}
				values[i] = sum += d;
			}
			if (cursor !== row.end) throw RangeError('Invalid latitude block');
			row.values = values;
		}
		const u = (tt - row.start) / row.step,
			k = Math.floor(u);
		if (k < 3 || k + 4 >= row.n) throw RangeError('Latitude outside coverage');
		return latitude(tt, id) + polynomial(row.values, k, u - k, -3, 4).value / (3600 * scale);
	};
}

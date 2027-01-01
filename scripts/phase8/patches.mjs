import { polynomial } from './latitude.mjs';
export const wrap = (x) => ((x + 540) % 360) - 180;
export function stations(bytes, base) {
	const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	const ranges = Array.from({ length: 10 }, () => []);
	let offset = 0;
	while (offset < bytes.length) {
		const tag = bytes[offset++],
			id = tag & 127,
			jd = data.getUint32(offset, true) / 2;
		offset += 4;
		if (id < 2 || id > 9 || jd < 2415000 || jd > 2488500) throw RangeError('Invalid station');
		ranges[id].push({ jd, offset, fitted: !!(tag & 128) });
		offset += 26;
	}
	if (offset !== bytes.length) throw RangeError('Truncated station');
	return (tt, id, point) => {
		if (id < 2 || id > 9) return point;
		const list = ranges[id];
		let lo = 0,
			hi = list.length;
		while (lo < hi) {
			const mid = (lo + hi) >>> 1;
			if (list[mid].jd < tt - 3) lo = mid + 1;
			else hi = mid;
		}
		const row = list[lo];
		if (!row || Math.abs(tt - row.jd) >= 3) return point;
		if (row.fitted) {
			// Phase 12. Evaluate the fitted longitude and its derivative together.
			const x = tt - row.jd,
				r = Math.abs(x);
			if (r >= 1.125) return point;
			const at = row.offset;
			let value = data.getInt16(at + 24, true) / 1e10,
				rate = 0;
			for (let j = 5; j >= 0; j--) {
				rate = rate * x + value;
				value = value * x + (j ? data.getInt32(at + 4 * j, true) / 1e10 : data.getUint32(at, true) / 1e7);
			}
			const d = wrap(value - point.lon);
			const s = Math.min(1, (1.125 - r) * 2),
				w = s * s * (3 - 2 * s);
			point.lon = (point.lon + w * d + 360) % 360;
			point.speed += w * (rate - point.speed) - Math.sign(x) * 12 * s * (1 - s) * d;
			return point;
		}
		// Reconstruct only approached stations, keeping raw corrections on cold load.
		if (!row.values) {
			const values = new Float64Array(13);
			row.lon = base(row.jd, id).lon;
			for (let i = 0; i < 13; i++) {
				const d = data.getInt16(row.offset + i * 2, true);
				values[i] = wrap(base(row.jd + i - 6, id).lon - row.lon) + d / 1e7;
			}
			row.values = values;
		}
		const x = tt - row.jd,
			k = Math.floor(x);
		const { value, rate } = polynomial(row.values, 6 + k, x - k, -3, 4);
		const d = wrap(row.lon + value - point.lon);
		const s = Math.min(1, (3 - Math.abs(x)) / 2),
			w = s * s * (3 - 2 * s);
		point.lon = (point.lon + w * d + 360) % 360;
		point.speed += w * (rate - point.speed) - Math.sign(x) * 3 * s * (1 - s) * d;
		return point;
	};
}

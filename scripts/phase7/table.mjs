import { interpolator } from '../phase6/grid.mjs';
export const boundaries = [2378496.5, 2415020.5, 2451544.5, 2488434.5, 2524228.5, 2561117.5, 2597642.5];
export function table(bytes, unpack, periods = 6) {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	let offset = 0;
	const rows = Array.from({ length: 15 * periods }, (_, index) => {
		const start = view.getUint32(offset, true) / 2,
			length = view.getUint16(offset + 4, true),
			step = bytes[offset + 6],
			order = bytes[offset + 7],
			size = view.getUint32(offset + 8, true);
		const id = index % 15;
		const fine = index >= 15 && index < 45 && id >= 3 && id < 10;
		if (
			length < 9000 ||
			length > 38000 ||
			step !== (id === 1 ? 1 : id === 2 || fine ? 2 : 4) ||
			order !== (id === 1 || id === 2 ? 6 : 4) ||
			size < (unpack ? Math.ceil(length / 16) : length) ||
			size > length * 5
		)
			throw RangeError('Invalid row');
		offset += 12;
		const begin = offset;
		offset += size;
		return { start, step, order, length, begin, end: offset, samples: null };
	});
	if (offset !== bytes.length) throw RangeError('Invalid table length');
	function decode(row) {
		const { begin, end, length, order } = row;
		let cursor = begin;
		const samples = new Int32Array(length);
		if (unpack) cursor = unpack(bytes, row, samples);
		else
			for (let j = 0; j < length; j++) {
				let code = 0,
					shift = 0,
					b;
				do {
					if (cursor >= end || shift > 28) throw RangeError('Corrupt sample');
					b = bytes[cursor++];
					code |= (b & 127) << shift;
					shift += 7;
				} while (b >= 128);
				samples[j] = (code >>> 1) ^ -(code & 1);
			}
		if (cursor !== end) throw RangeError('Corrupt row');
		for (let p = 0; p < order; p++) {
			let value = samples[0];
			for (let j = 1; j < length; j++) {
				value += samples[j];
				if (value >= 360000000) value -= 360000000;
				else if (value < 0) value += 360000000;
				samples[j] = value;
			}
		}
		return samples;
	}
	return interpolator((tt, index, selected) => {
		let period = 0;
		while (tt >= boundaries[period + 1]) period++;
		if (period >= 6 || tt < boundaries[0] || !Number.isFinite(tt) || index < 0 || index >= 15)
			throw RangeError('Unsupported epoch or body');
		const row = rows[(selected ?? period) * 15 + index];
		if (!row) throw RangeError('Extended ephemeris not initialised');
		row.samples ??= decode(row);
		return row;
	});
}

export function unpack(bytes, row, samples) {
	let cursor = row.begin;
	for (let i = 0; i < samples.length; i += 16) {
		const width = bytes[cursor++],
			stop = Math.min(i + 16, samples.length);
		if (width > 30 || cursor + Math.ceil((width * (stop - i)) / 8) > row.end)
			throw RangeError('Invalid packed group');
		const mask = (1 << width) - 1;
		let bits = 0,
			word = 0;
		for (let j = i; j < stop; j++) {
			while (bits < width) {
				word += bytes[cursor++] * (1 << bits);
				bits += 8;
			}
			const code = word & mask;
			samples[j] = (code >>> 1) ^ -(code & 1);
			word = bits > 32 ? Math.floor(word / (1 << width)) : word >>> width;
			bits -= width;
		}
	}
	return cursor;
}

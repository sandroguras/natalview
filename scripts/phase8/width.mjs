// Preserve all Phase 7 quantized differences. Nearby values share a bit width.
export function packWidths(input) {
	const chunks = [];
	let cursor = 0;
	while (cursor < input.length) {
		const header = Buffer.from(input.subarray(cursor, cursor + 12));
		const count = header.readUInt16LE(4);
		cursor += 12;
		const end = cursor + header.readUInt32LE(8);
		const out = [];
		for (let i = 0; i < count; i += 16) {
			const values = [];
			let width = 0;
			for (let j = i; j < Math.min(i + 16, count); j++) {
				let value = 0,
					shift = 0;
				do {
					if (cursor >= end || shift > 28) throw Error('Invalid difference');
					value |= (input[cursor] & 127) << shift;
					shift += 7;
				} while (input[cursor++] >= 128);
				width = Math.max(width, 32 - Math.clz32(value));
				values.push(value);
			}
			out.push(width);
			let word = 0,
				bits = 0;
			for (const value of values) {
				word += value * 2 ** bits;
				bits += width;
				while (bits >= 8) {
					out.push(word & 255);
					word = Math.floor(word / 256);
					bits -= 8;
				}
			}
			if (bits) out.push(word);
		}
		if (cursor !== end) throw Error('Unexpected row length');
		header.writeUInt32LE(out.length, 8);
		chunks.push(header, Buffer.from(out));
	}
	return Buffer.concat(chunks);
}

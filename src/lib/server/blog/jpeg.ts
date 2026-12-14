/** The size a JPEG says it has, or null when the bytes are not a whole JPEG: one cut short has no end mark. */
export function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
	if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let size: { width: number; height: number } | null = null;
	let at = 2;
	while (at + 4 <= bytes.length) {
		if (bytes[at] !== 0xff) return null;
		const marker = bytes[at + 1];
		// Any number of 0xff may stand before a marker.
		if (marker === 0xff) {
			at++;
			continue;
		}
		// The frame header (SOF0 to SOF15, without the three that mean something else) holds the size.
		if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
			if (at + 9 > bytes.length) return null;
			const height = view.getUint16(at + 5);
			const width = view.getUint16(at + 7);
			size = width && height ? { width, height } : null;
		}
		// From here on it is the picture itself, up to the end mark.
		if (marker === 0xda)
			return Buffer.from(bytes.subarray(at + 2)).includes(Buffer.from([0xff, 0xd9])) ? size : null;
		if (marker === 0xd9) return null;
		at += 2 + view.getUint16(at + 2);
	}
	return null;
}

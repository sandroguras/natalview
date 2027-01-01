// A chart shares interpolation weights across every body on the same time grid.
// Differentiate the basis directly to keep stationary speeds well conditioned.
export function grid(bytes) {
	const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let offset = 0;
	const read = () => {
		const n = data.getInt32(offset, true);
		offset += 4;
		return n;
	};
	const rows = Array.from({ length: 30 }, () => {
		const start = read() / 2,
			step = read(),
			length = read();
		if (length < 9000 || length > 38000 || ![1, 2, 4].includes(step)) throw RangeError('Invalid grid');
		if (offset + length * 4 > bytes.length) throw RangeError('Truncated row');
		const samples = new Int32Array(length);
		for (let i = 0; i < length; i++) {
			const j = offset + i;
			const code =
				bytes[j] | (bytes[j + length] << 8) | (bytes[j + 2 * length] << 16) | (bytes[j + 3 * length] << 24);
			samples[i] = (code >>> 1) ^ -(code & 1);
		}
		offset += 4 * length;
		for (let p = 0; p < 3; p++)
			for (let i = 1; i < length; i++) samples[i] = (samples[i] + samples[i - 1] + 360000000) % 360000000;
		return { start, step, samples };
	});
	if (offset !== bytes.length) throw RangeError('Invalid grid size');
	return interpolator((tt, index) => rows[index + (tt < 2451545 ? 0 : 15)]);
}
export function interpolator(row) {
	const cache = new Map();
	return (tt, id, period) => {
		const index = id < 10 ? id : id === 15 ? 10 : id - 6;
		const { start, step, samples } = row(tt, index, period);
		let basis = cache.get(start * 10 + step);
		if (basis?.tt !== tt) {
			const x = (tt - start) / step;
			const k = Math.floor(x);
			const weights = [],
				rates = [];
			for (let i = -5; i <= 6; i++) {
				let w = 1,
					r = 0;
				for (let j = -5; j <= 6; j++)
					if (j !== i) {
						const d = x - k - j;
						r = (r * d + w) / (i - j);
						w = (w * d) / (i - j);
					}
				weights.push(w);
				rates.push(r / step);
			}
			basis = { tt, k, weights, rates };
			cache.set(start * 10 + step, basis);
		}
		const { k, weights, rates } = basis;
		if (k < 5 || k + 6 >= samples.length) throw RangeError('Outside dense grid');
		const base = samples[k];
		let lon = base,
			speed = 0;
		for (let i = 0; i < 12; i++) {
			const d = ((samples[k + i - 5] - base + 540000000) % 360000000) - 180000000;
			lon += weights[i] * d;
			speed += rates[i] * d;
		}
		return { lon: (lon / 1e6 + 360) % 360, speed: speed / 1e6 };
	};
}

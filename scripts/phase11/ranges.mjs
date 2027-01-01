import { polynomial } from '../phase8/latitude.mjs';
// The Moon uses 1/8 km per unit. Solar coordinates use 1/128 km.
const au = 149597870.7,
	count = 109568;
export function corrections(bytes) {
	if (bytes.length !== 130124) throw Error('Invalid DE440s range table');
	const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	const moon = new Int16Array(count),
		sun = Array.from({ length: 3 }, () => new Int16Array(count / 16));
	let offset = 0;
	for (const series of [moon, ...sun]) {
		for (let i = 0; i < 3; i++) {
			series[i] = data.getInt16(offset, true);
			offset += 2;
		}
		for (let i = 3; i < series.length; i++)
			series[i] = data.getInt8(offset++) + 3 * series[i - 1] - 3 * series[i - 2] + series[i - 3];
	}
	// Fade to the analytical solution near the limits. Include the weight's derivative.
	function adjust(tt, values, step) {
		const day = tt - 2396768,
			edge = Math.min(day, count - day);
		if (edge <= 80) return { value: 0, rate: 0 };
		const u = day / step,
			k = Math.floor(u);
		const { value, rate } = polynomial(values, k, u - k, -3, 4);
		const s = Math.min(1, (edge - 80) / 365),
			w = s * s * (3 - 2 * s);
		const dw = (Math.sign(count / 2 - day) * 6 * s * (1 - s)) / 365;
		return { value: (value * w) / (8 * au), rate: ((rate * w) / step + value * dw) / (8 * au) };
	}
	return {
		distance(tt) {
			return adjust(tt, moon, 1).value;
		},
		solar(tt, state) {
			for (let i = 0; i < 3; i++) {
				const d = adjust(tt, sun[i], 16);
				state[i] += d.value / 16;
				state[i + 3] += d.rate / 16;
			}
			return state;
		}
	};
}

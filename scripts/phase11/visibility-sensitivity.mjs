// Change one modelling assumption at a time and report how far the Sirius peaks move.
// This is a diagnostic. It does not select or fit coefficients.
import { readFileSync } from 'node:fs';
import Explorer from '../phase10/node-explorer.mjs';

const sw = new Explorer();
const geo = [0, 51.5, 0];
const source = readFileSync(new URL('../phase9/visibility.mjs', import.meta.url), 'utf8');
const baseline = {};
const cases = {
	baseline: [],
	'veil from layered extinction': [
		['const through = fade(k.total * skyMass(alt))', 'const through = fade(dimming(k, alt))']
	],
	'eye uses its more sensitive pathway': [['sky < 1500', 'sky < 1645']],
	'no seasonal aerosol term': [['(1 + 0.33 * Math.sign(lat) * sin(sunRa))', '1']],
	'aerosol -20%': [['let haze =\n\t\t0.1 *', 'let haze =\n\t\t0.08 *']],
	'aerosol +20%': [['let haze =\n\t\t0.1 *', 'let haze =\n\t\t0.12 *']],
	'no refraction': [['(bend * 1.02)', '(0 * 1.02)']],
	'previous separate gas and haze curves': [
		[
			'(k.gas + k.haze) * airMass(alt)',
			'k.gas / (sin(alt) + 0.0286 * Math.exp(-10.5 * sin(alt))) + k.haze / (sin(alt) + 0.0123 * Math.exp(-24.5 * sin(alt)))'
		]
	],
	'twilight fades 5% faster': [['32.5 - sun -', '32.5 - 1.05 * sun -']],
	'twilight fades 5% slower': [['32.5 - sun -', '32.5 - 0.95 * sun -']]
};
for (const [name, edits] of Object.entries(cases)) {
	let code = source;
	for (const [from, to] of edits) {
		if (!code.includes(from)) throw new Error(`Missing edit point for ${name}`);
		code = code.replace(from, () => to);
	}
	const { heliacal } = await import('data:text/javascript,' + encodeURIComponent(code));
	const offsets = [2, 1].map((event) => {
		const found = heliacal(sw, 2451544.5, geo, [1013.25, 15, 40, 0], [36, 1], ',alCMa', event);
		baseline[event] ??= found[1];
		const days = found[1] - baseline[event];
		return `${event === 2 ? 'dusk' : 'dawn'} ${(days * 86400).toFixed(0)} s`;
	});
	console.log(name.padEnd(40), offsets.join(', '));
}

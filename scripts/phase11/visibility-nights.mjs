// Print the nightly visibility margin around each Sirius season boundary in London, 2000.
import { readFileSync } from 'node:fs';
import Explorer from '../phase10/node-explorer.mjs';

const sw = new Explorer();
const geo = [0, 51.5, 0];
const air = [1013.25, 15, 40, 0];
const source = readFileSync(new URL('../phase9/visibility.mjs', import.meta.url), 'utf8');
const probe = source.replace(
	'if (margin(peak) <= 0) return null;',
	'globalThis.nights.push([index, moonlight, peak, margin(peak)]);\n$&'
);
if (probe === source) throw new Error('Probe point missing from visibility.mjs');
const { heliacal } = await import('data:text/javascript,' + encodeURIComponent(probe));
console.log('V magnitude', sw.fixstar2_mag(',alCMa'));
for (const event of [2, 1]) {
	globalThis.nights = [];
	console.log(event === 2 ? 'Last dusk' : 'First dawn', heliacal(sw, 2451544.5, geo, air, [36, 1], ',alCMa', event));
	for (const [index, moonlight, t, margin] of globalThis.nights.slice(-12)) {
		const altitude = (v) => sw.azalt(t, 0, geo, 0, 15, v).trueAltitude.toFixed(3);
		console.log(
			index,
			moonlight ? 'moon' : 'dark',
			t.toFixed(5),
			'margin',
			margin.toFixed(4),
			'Sun',
			altitude(sw.calc_ut(t, 0, 2)),
			'star',
			altitude(sw.fixstar2_ut(',alCMa', t, 2))
		);
	}
}

import stations from '../phase7/stations.json' with { type: 'json' };
import more from '../phase8/heldout.json' with { type: 'json' };
import { targets } from '../phase7/source.mjs';
import { existsSync, writeFileSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
export async function sample(id, list, file) {
	if (!existsSync(file)) {
		const q = new URLSearchParams({
			format: 'json',
			COMMAND: "'" + targets[id] + "'",
			OBJ_DATA: 'NO',
			EPHEM_TYPE: 'OBSERVER',
			CENTER: "'500@399'",
			TIME_TYPE: 'TT',
			QUANTITIES: "'31'",
			ANG_FORMAT: 'DEG',
			EXTRA_PREC: 'YES',
			CSV_FORMAT: 'YES',
			CAL_FORMAT: 'JD',
			TLIST: list.join(',')
		});
		const { result, error } = await (await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + q)).json();
		const data = result?.split('$$SOE')[1]?.split('$$EOE')[0];
		if (!data) throw Error(error || result?.slice(0, 200));
		const rows = data
			.trim()
			.split('\n')
			.map((line) => {
				const a = line
					.split(',')
					.map((x) => x.trim())
					.filter(Boolean);
				return [+a[0], +a.at(-2)];
			});
		assert.equal(rows.length, list.length);
		assert(rows.every(([jd, l], i) => Math.abs(jd - list[i]) < 1e-7 && l >= 0 && l < 360));
		writeFileSync(file, JSON.stringify(rows));
	}
	return JSON.parse(readFileSync(file));
}
if (import.meta.main) {
	const result = [];
	for (let id = 2; id <= 9; id++) {
		const epochs = [
			...stations.filter((s) => s.id === id).map((s) => s.jd),
			...more.filter((s) => s[0] === id).map((s) => s[1])
		];
		assert.equal(epochs.length, 24);
		for (let k = 0; k < 24; k += 4) {
			const file = '.cache/fit9-' + id + '-' + k + '.json';
			const list = epochs
				.slice(k, k + 4)
				.flatMap((jd) => Array.from({ length: 15 }, (_, i) => +(jd + (i - 7) / 8).toFixed(8)))
				.sort((a, b) => a - b);
			const rows = await sample(id, list, file);
			for (const jd of epochs.slice(k, k + 4)) {
				const values = rows.filter(([t]) => Math.abs(t - jd) < 0.9).map((r) => r[1]);
				assert.equal(values.length, 15);
				result.push([id, jd, ...values]);
			}
		}
		console.log(id);
	}
	writeFileSync('.cache/reference9.json', JSON.stringify(result));
}

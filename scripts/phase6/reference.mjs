// Separate, simultaneous epochs for a chart-level comparison. No model
// generator reads this file. The source grids are midnight only.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const cache = '.cache/common-';
const targets = [10, 301, 199, 299, 499, 599, 699, 799, 899, 999, '2060;', '1;', '2;', '3;', '4;'];
const result = [];
for (const target of targets) {
	const file = cache + 'natal-test-' + target + '.json';
	if (!existsSync(file)) {
		const query = new URLSearchParams({
			format: 'json',
			COMMAND: "'" + target + "'",
			CENTER: "'500@399'",
			EPHEM_TYPE: 'OBSERVER',
			TIME_TYPE: 'TT',
			QUANTITIES: "'31'",
			OBJ_DATA: 'NO',
			CAL_FORMAT: 'JD',
			ANG_FORMAT: 'DEG',
			EXTRA_PREC: 'YES',
			CSV_FORMAT: 'YES',
			START_TIME: "'1800-02-13 10:37'",
			STOP_TIME: "'2198-12-31'",
			STEP_SIZE: "'373 d'"
		});
		const response = await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + query);
		if (!response.ok) throw Error(String(response.status));
		const { result: text, error } = await response.json();
		const block = text?.split('$$SOE')[1]?.split('$$EOE')[0];
		if (!block) throw Error(error ?? text?.slice(0, 400));
		const rows = block
			.trim()
			.split('\n')
			.map((line) => {
				const fields = line
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean);
				const jd = Number(fields[0]),
					lon = Number(fields.at(-2));
				assert.ok(lon >= 0 && lon < 360 && Number.isFinite(jd));
				return [jd, lon];
			});
		writeFileSync(file, JSON.stringify(rows));
	}
	const rows = JSON.parse(readFileSync(file));
	for (const [i, [jd, lon]] of rows.entries()) {
		result[i] ??= { jd, longitudes: [] };
		assert.equal(jd, result[i].jd);
		result[i].longitudes.push(lon);
	}
}
assert.ok(result.every((row) => row.longitudes.length === targets.length));
console.log(result.length);
writeFileSync(cache + 'natal-test.json', JSON.stringify(result));

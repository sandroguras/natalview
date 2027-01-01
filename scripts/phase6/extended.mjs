// JPL geocentric apparent longitude Q31, TT. The extra days pad the interpolation stencil.
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const table = [];
for (const id of [2060, 1, 2, 3, 4]) {
	const file = '.cache/minor-' + id + '.json';
	if (!existsSync(file)) {
		const params = new URLSearchParams({
			format: 'json',
			COMMAND: "'" + id + ";'",
			CENTER: "'500@399'",
			EPHEM_TYPE: 'OBSERVER',
			TIME_TYPE: 'TT',
			QUANTITIES: "'31'",
			OBJ_DATA: 'NO',
			CAL_FORMAT: 'JD',
			ANG_FORMAT: 'DEG',
			EXTRA_PREC: 'YES',
			CSV_FORMAT: 'YES',
			START_TIME: "'1799-01-01'",
			STOP_TIME: "'2401-01-01'",
			STEP_SIZE: "'10 d'"
		});
		const response = await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + params);
		const { result, error } = await response.json();
		const data = result?.split('$$SOE')[1]?.split('$$EOE')[0];
		if (!data) throw Error(error || result.slice(0, 550));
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
		writeFileSync(file, JSON.stringify(rows));
	}
	const rows = JSON.parse(readFileSync(file));
	console.log(id, rows.length, rows[0][0], rows.at(-1)[0]);
	for (const [i, [jd, lon]] of rows.entries()) {
		assert.equal(jd, rows[0][0] + 10 * i);
		assert(lon >= 0 && lon < 360);
		table.push(Math.round(lon * 1e6));
	}
}
writeFileSync('.cache/minor.bin', new Uint8Array(Int32Array.from(table).buffer));

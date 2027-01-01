import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const ids = [10, 301, 199, 299, 499, 599, 699, 799, 899, 999, '2060;', '1;', '2;', '3;', '4;'];
const buffer = [];
for (const start of [1799, 2100]) {
	for (const [i, id] of ids.entries()) {
		const step = i === 1 ? 1 : i === 2 ? 2 : 4;
		const file = '.cache/table-' + start + '-' + id + '.json';
		if (!existsSync(file)) {
			const params = new URLSearchParams({
				format: 'json',
				COMMAND: "'" + id + "'",
				CENTER: "'500@399'",
				EPHEM_TYPE: 'OBSERVER',
				TIME_TYPE: 'TT',
				QUANTITIES: "'31'",
				OBJ_DATA: 'NO',
				CAL_FORMAT: 'JD',
				ANG_FORMAT: 'DEG',
				EXTRA_PREC: 'YES',
				CSV_FORMAT: 'YES',
				START_TIME:
					"'" + (start === 1799 && i >= 8 ? (i === 8 ? '1800-01-02' : '1800-01-04') : start + '-01-01') + "'",
				STOP_TIME: "'" + (start === 1799 ? 1901 : 2199) + "-06-01'",
				STEP_SIZE: "'" + step + " d'"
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
		console.log(start, id, step, rows.length);
		const header = Buffer.alloc(12);
		header.writeInt32LE(rows[0][0] * 2, 0);
		header.writeInt32LE(step, 4);
		header.writeInt32LE(rows.length, 8);
		buffer.push(header);
		const values = rows.map(([jd, lon], k) => {
			assert.equal(jd, rows[0][0] + k * step);
			assert(lon >= 0 && lon < 360);
			return Math.round(lon * 1e6);
		});
		// Modular third differences concentrate the high byte planes around zero.
		for (let p = 0; p < 3; p++)
			for (let j = values.length - 1; j > 0; j--)
				values[j] = ((values[j] - values[j - 1] + 540000000) % 360000000) - 180000000;
		// Group bytes of equal significance and zigzag signed differences.
		for (let plane = 0; plane < 4; plane++)
			buffer.push(Buffer.from(values.map((v) => ((v << 1) ^ (v >> 31)) >>> (8 * plane))));
	}
}
writeFileSync('.cache/dense.bin', Buffer.concat(buffer));

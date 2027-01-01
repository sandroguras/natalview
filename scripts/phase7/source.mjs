import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('.cache', { recursive: true });
export const targets = [10, 301, 199, 299, 499, 599, 699, 799, 899, 999, '2060;', '1;', '2;', '3;', '4;'];
export const periods = [1799, 1899, 1999, 2100, 2198, 2299];
export const file = (year, id) => '.cache/table-' + year + '-' + id + '.json';
export const target = (year, i) => (year >= 2198 && i >= 4 && i <= 9 ? i : targets[i]);
export async function query(id, from, to, step, path, latitude = false) {
	if (!existsSync(path)) {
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
			START_TIME: "'" + from + "'",
			STOP_TIME: "'" + to + "'",
			STEP_SIZE: "'" + step + " d'"
		});
		const response = await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + params);
		const { result, error } = await response.json();
		const data = result?.split('$$SOE')[1]?.split('$$EOE')[0];
		if (!data) throw Error(error || result.slice(0, 350));
		const rows = data
			.trim()
			.split('\n')
			.map((line) => {
				const a = line
					.split(',')
					.map((x) => x.trim())
					.filter(Boolean);
				return latitude ? [+a[0], +a.at(-2), +a.at(-1)] : [+a[0], +a.at(-2)];
			});
		assert(rows.length > 1 && rows.every(([jd, lon], k) => jd === rows[0][0] + step * k && lon >= 0 && lon < 360));
		writeFileSync(path, JSON.stringify(rows));
	}
	return JSON.parse(readFileSync(path));
}
if (import.meta.main) {
	for (const [p, year] of periods.entries())
		for (let i = 0; i < 15; i++) {
			const id = target(year, i);
			const first = year === 1799 && i >= 8 ? (i === 8 ? '1800-01-02' : '1800-01-04') : year + '-01-01';
			const last = [1901, 2001, 2102, 2199, 2301, 2401][p] + '-06-01';
			const rows = await query(id, first, last, i === 1 ? 1 : i === 2 ? 2 : 4, file(year, id));
			console.log(year, id, rows.length);
		}
	for (let i = 0; i < 15; i++)
		await query(target(2198, i), '2199-01-07 15:47', '2399-12-31', 349, '.cache/late7-' + i + '.json');
}

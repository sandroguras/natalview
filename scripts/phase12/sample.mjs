import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

import { createModel } from '../phase10/model.mjs';
import { targets } from '../phase7/source.mjs';
import { core } from './prior.mjs';
const hourly = process.argv.includes('--hourly');
const validation = hourly || process.argv.includes('--validation');
const used = validation ? JSON.parse(readFileSync('scripts/phase12/dense.json')) : [];
const model = createModel(core);
const checks = [];
for (const id of [5, 6, 7, 8, 9, 4, 3, 2]) {
	const centers = new Set();
	for (let k = 1220056; k < core.length; k += 31) if (core[k] === id) centers.add(core.readUInt32LE(k + 1) / 2);
	const sorted = [...centers].sort((a, b) => a - b);
	const pool = sorted.filter((t) => !used.some(([body, jd]) => body === id && Math.abs(jd - t) < 2));
	const dates = validation
		? Array.from({ length: 32 }, (_, i) => {
				const t = pool[Math.floor(((i + 0.5) * pool.length) / 32)];
				let a = t - 0.7,
					b = t + 0.7;
				const speed = (x) => model.grid(x, id).speed;
				const sign = speed(a);
				assert(sign * speed(b) < 0);
				for (let n = 0; n < 25; n++) {
					const m = (a + b) / 2;
					if (sign * speed(m) > 0) a = m;
					else b = m;
				}
				const t0 = (a + b) / 2;
				return +(hourly ? (Math.floor(t0 * 24) + 0.5) / 24 : t0).toFixed(8);
			})
		: sorted;
	const offsets = validation
		? [...Array.from({ length: 15 }, (_, i) => (i - 7) / 8), -0.1, -0.05, 0.05, 0.1].sort((a, b) => a - b)
		: Array.from({ length: 16 }, (_, i) => (i - 7.5) / 4);
	const times = dates.flatMap((t) => offsets.map((x) => +(t + x).toFixed(8)));
	if (validation) assert(times.every((t) => Math.abs(t * 8 - Math.round(t * 8)) > 1e-7));

	for (let k = 0; k < times.length; k += 8000) {
		const batch = times.slice(k, k + 8000),
			file =
				(hourly ? '.cache/hourly12-' : validation ? '.cache/validation12-' : '.cache/phase12-') +
				id +
				'-' +
				k +
				'.json';
		if (existsSync(file)) continue;
		const form = new FormData();
		form.append('format', 'json');
		form.append(
			'input',
			new Blob([
				[
					'!$$SOF',
					"COMMAND='" + targets[id] + "'",
					"OBJ_DATA='NO'",
					"EPHEM_TYPE='OBSERVER'",
					"CENTER='500@399'",
					"TIME_TYPE='TT'",
					"QUANTITIES='31'",
					"ANG_FORMAT='DEG'",
					"EXTRA_PREC='YES'",
					"CSV_FORMAT='YES'",
					"CAL_FORMAT='JD'",
					'TLIST=' + batch.map((t) => "'" + t + "'").join('\n')
				].join('\n') + '\n'
			]),
			'input.txt'
		);
		const r = await fetch('https://ssd.jpl.nasa.gov/api/horizons_file.api', { method: 'POST', body: form });
		const { result, error } = await r.json();
		const body = result?.split('$$SOE')[1]?.split('$$EOE')[0];
		if (!body) throw Error(error || result?.slice(0, 350));
		const rows = body
			.trim()
			.split('\n')
			.map((line) => {
				const v = line
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean);
				return [+v[0], +v.at(-2)];
			});
		assert(
			rows.length === batch.length &&
				rows.every(([t, x], i) => Math.abs(t - batch[i]) < 1e-7 && x >= 0 && x < 360)
		);
		writeFileSync(file, JSON.stringify(rows));
		console.log(id, k, rows.length);
	}
	if (validation) {
		const rows = JSON.parse(readFileSync((hourly ? '.cache/hourly12-' : '.cache/validation12-') + id + '-0.json'));
		dates.forEach((t, i) => checks.push([id, t, ...rows.slice(19 * i, 19 * (i + 1)).map((r) => r[1])]));
	}
}
if (validation)
	writeFileSync(hourly ? 'scripts/phase12/hourly.json' : 'scripts/phase12/validation.json', JSON.stringify(checks));

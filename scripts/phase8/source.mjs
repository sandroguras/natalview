import { query, periods, target } from '../phase7/source.mjs';
import assert from 'node:assert/strict';
export const path = (p, i) => '.cache/p8-' + p + '-' + i + '.json';
export const spacing = (i) => [4, 1, 2, 3, 4, 5, 6, 7, 7, 7][i];
if (import.meta.main) {
	for (const [p, year] of periods.entries())
		for (let i = 0; i < 10; i++) {
			const first = p === 0 && i >= 8 ? '1800-01-04' : year + '-01-01';
			const last = [1901, 2001, 2102, 2199, 2301, 2401][p] + '-06-01';
			const data = await query(target(year, i), first, last, spacing(i), path(p, i), true);
			assert(data.every((r) => Math.abs(r[2]) < 90));
			console.log(p, i, data.length);
		}
	for (const i of [8, 9]) await query(i, '1799-11-09', '1800-01-01', 7, path('edge', i), true);
}

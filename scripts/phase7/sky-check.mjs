const phase12 = process.argv.includes('--phase12');
const phase9 = phase12 || process.argv.includes('--phase9');
const phase8 = phase9 || process.argv.includes('--phase8');
const version = phase12 ? 12 : phase9 ? 9 : phase8 ? 8 : 7;
const { Compact } = await import(phase8 ? '../phase8/engine.mjs' : './engine.mjs');
import { SetDeltaTFunction } from 'astronomy-engine';
import { heliocentricState, lunarIllumination, siderealTimeDeg, names } from './engine.mjs';
import { targets } from './source.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { equatorialPosition } from './sky.mjs';
const model = new Compact(readFileSync('.cache/sky' + version + '.bin'));
const swiss = new Swiss();
await swiss.initSwissEph();
SetDeltaTFunction((ut) => swiss.deltat(ut + 2451545) * 86400);
const result = {};
const wrap = (x) => ((x + 540) % 360) - 180;
function stats(values) {
	assert(values.length && values.every(Number.isFinite));
	const a = values.sort((x, y) => x - y);
	return { n: a.length, median: a[Math.floor(a.length / 2)], p95: a[Math.ceil(0.95 * a.length) - 1], max: a.at(-1) };
}
const separation = (ra, dec, x, y) => Math.hypot(wrap(ra - x) * Math.cos((dec * Math.PI) / 180), dec - y) * 3600;
const combined = [],
	errors = [],
	baseline = [],
	phase = [],
	rotation = [],
	positions = [],
	velocities = [];
for (const [id, target] of targets.slice(0, 10).entries()) {
	const path = '.cache/sky7-' + target + '.json';
	if (!existsSync(path)) {
		const params = new URLSearchParams({
			format: 'json',
			COMMAND: "'" + target + "'",
			CENTER: "'500@399'",
			EPHEM_TYPE: 'OBSERVER',
			TIME_TYPE: 'TT',
			QUANTITIES: "'2'",
			OBJ_DATA: 'NO',
			CAL_FORMAT: 'JD',
			ANG_FORMAT: 'DEG',
			EXTRA_PREC: 'YES',
			CSV_FORMAT: 'YES',
			START_TIME: "'1800-05-19 09:31'",
			STOP_TIME: "'2198-12-31'",
			STEP_SIZE: "'761 d'"
		});
		const { result, error } = await (await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + params)).json();
		const data = result?.split('$$SOE')[1]?.split('$$EOE')[0];
		if (!data) throw Error(error || result.slice(0, 350));
		const rows = data
			.trim()
			.split('\n')
			.map((line) =>
				line
					.split(',')
					.map((x) => x.trim())
					.filter(Boolean)
					.map(Number)
			);
		assert(rows.every((r) => r.length === 3 && r.every(Number.isFinite)));
		writeFileSync(path, JSON.stringify(rows));
	}
	for (const [tt, ra, dec] of JSON.parse(readFileSync(path))) {
		let jd = tt;
		for (let k = 0; k < 3; k++) jd = tt - swiss.deltat(jd);
		const a = equatorialPosition(jd, names[id]),
			b = swiss.calc(tt, id, 2050);
		const refined = phase8 ? model.sky(tt, id) : equatorialPosition(jd, names[id], model.grid(tt, id).lon);
		combined.push(separation(ra, dec, refined.ra, refined.dec));
		errors.push(separation(ra, dec, a.ra, a.dec));
		baseline.push(separation(ra, dec, b.longitude, b.latitude));
	}
}
// The package wrapper reserves only eight doubles. Supply the documented 20
// and the error string separately when reading the illumination fraction.
function fraction(jd) {
	const m = swiss.SweModule,
		ptr = m._malloc(160 + 256);
	try {
		const result = m.ccall('swe_pheno_ut', 'number', Array(5).fill('number'), [jd, 1, 2, ptr, ptr + 160]);
		assert(result >= 0);
		return m.HEAPF64[ptr / 8 + 1];
	} finally {
		m._free(ptr);
	}
}
for (let jd = 2378500; jd < 2597641; jd += 731) {
	phase.push(Math.abs(lunarIllumination(jd) - fraction(jd)));
	rotation.push(Math.abs(wrap(siderealTimeDeg(jd) - swiss.sidtime(jd) * 15)) * 3600);
	for (const id of [14, 2, 3, 4, 5, 6, 7, 8, 9]) {
		const a = heliocentricState(jd, names[id]),
			b = swiss.calc_ut(jd, id, 2 | 8 | 16 | 256 | 4096);
		positions.push(Math.hypot(...a.position.map((v, i) => v - b[i])));
		velocities.push(Math.hypot(...a.velocity.map((v, i) => v - b[i + 3])));
	}
}
result.jplArcsec = { original: stats(errors), candidate: stats(combined), swiss: stats(baseline) };
result.swissDifferences = {
	phase: stats(phase),
	siderealArcsec: stats(rotation),
	positionAU: stats(positions),
	velocityAUPerDay: stats(velocities)
};
console.log(result);
writeFileSync('.cache/sky-check' + (phase8 ? version : '') + '.json', JSON.stringify(result, null, 2));

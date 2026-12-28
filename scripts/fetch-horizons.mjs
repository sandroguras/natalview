// Fetches reference geocentric ecliptic longitudes from NASA JPL Horizons.
// Run once: node scripts/fetch-horizons.mjs. Output is committed so tests stay offline.
import { writeFile } from 'node:fs/promises';

const INSTANTS = [
	'1900-01-01 12:00',
	'1925-07-15 06:00',
	'1950-03-21 00:00',
	'1969-07-20 20:17',
	'1981-04-01 12:00',
	'1999-08-11 11:03',
	'2000-01-01 12:00',
	'2024-04-08 18:17',
	'2050-06-21 00:00',
	'2099-12-31 23:00'
];
const BODIES = {
	10: 'sun',
	301: 'moon',
	199: 'mercury',
	299: 'venus',
	499: 'mars',
	599: 'jupiter',
	699: 'saturn',
	799: 'uranus',
	899: 'neptune',
	999: 'pluto'
};

// A trailing semicolon selects a numbered small body instead of a planetary barycenter.
const ASTEROIDS = { '1;': 'ceres', '2;': 'pallas', '3;': 'juno', '4;': 'vesta' };
const ASTEROID_INSTANTS = new Set(['2000-01-01 12:00', '2024-04-08 18:17']);

function plusMinute(instant) {
	const d = new Date(instant.replace(' ', 'T') + ':00Z');
	d.setUTCMinutes(d.getUTCMinutes() + 1);
	return d.toISOString().slice(0, 16).replace('T', ' ');
}

const rows = [];
for (const instant of INSTANTS) {
	const targets = ASTEROID_INSTANTS.has(instant) ? { ...BODIES, ...ASTEROIDS } : BODIES;
	for (const [id, body] of Object.entries(targets)) {
		const q = new URLSearchParams({
			format: 'json',
			COMMAND: `'${id}'`,
			OBJ_DATA: 'NO',
			MAKE_EPHEM: 'YES',
			EPHEM_TYPE: 'OBSERVER',
			CENTER: "'500@399'",
			TIME_TYPE: 'UT',
			QUANTITIES: "'31'",
			START_TIME: `'${instant}'`,
			STOP_TIME: `'${plusMinute(instant)}'`,
			STEP_SIZE: "'1 m'",
			ANG_FORMAT: 'DEG',
			EXTRA_PREC: 'YES'
		});
		const res = await fetch(`https://ssd.jpl.nasa.gov/api/horizons.api?${q}`);
		const { result } = await res.json();
		const block = result.split('$$SOE')[1]?.split('$$EOE')[0];
		if (!block) throw new Error(`No ephemeris for ${body} at ${instant}:\n${result.slice(0, 400)}`);
		const first = block.trim().split('\n')[0].trim().split(/\s+/);
		const lon = Number(first[first.length - 2]);
		if (!Number.isFinite(lon)) throw new Error(`Bad row for ${body} at ${instant}: ${first.join(' ')}`);
		rows.push({ instant, body, lon });
	}
}
await writeFile(new URL('../tests/fixtures/horizons.json', import.meta.url), JSON.stringify(rows, null, 1) + '\n');
console.log(`wrote ${rows.length} rows`);

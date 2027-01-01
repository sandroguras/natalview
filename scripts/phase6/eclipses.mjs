import { EclipseEngine } from './eclipse6.mjs';
import maxima from './maxima.json' with { type: 'json' };
import Swiss from 'swisseph-wasm';
import { writeFileSync } from 'node:fs';
const candidate = new EclipseEngine(),
	swiss = new Swiss();
await swiss.initSwissEph();
const result = {};
for (const [type, events] of Object.entries(maxima)) {
	const method = type === 'SE' ? 'sol_eclipse_when_glob' : 'lun_eclipse_when';
	result[type] = {};
	for (const [label, engine] of Object.entries({ candidate, swiss })) {
		const errors = [];
		let missed = 0,
			wrongKind = 0;
		for (const [seconds, kind] of events) {
			const tt = 2451545 + seconds / 86400;
			if (tt < 2415020.5 || tt >= 2488434.5) continue;
			const event = engine[method](tt - 1, 2, 0, 0);
			if (!event || Math.abs(event.tret[0] - tt) > 0.5) {
				missed++;
				continue;
			}
			const ut = event.tret[0];
			const dt = label === 'candidate' ? candidate.deltaTSeconds(ut) : swiss.deltat(ut) * 86400;
			errors.push(Math.abs((ut - tt) * 86400 + dt));
			if (!(event.retFlag & { H: 32, A: 8, P: 16, T: 4, N: 64 }[kind])) wrongKind++;
		}
		errors.sort((a, b) => a - b);
		result[type][label] = {
			matched: errors.length,
			missed,
			wrongKind,
			median: errors[Math.floor(errors.length / 2)],
			p95: errors[Math.ceil(errors.length * 0.95) - 1],
			max: errors.at(-1)
		};
	}
}
console.log(result);
writeFileSync('scripts/phase6/eclipses.json', JSON.stringify(result, null, 2) + '\n');

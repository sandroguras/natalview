// Flat matter + cosmological constant model. H0 in km/s/Mpc, result in Gyr.
export function lookback61(z) {
	if (z == null) return null;
	if (!Number.isFinite(z) || z < 0) throw RangeError('Invalid redshift');
	const matter = 0.31,
		lambda = 1 - matter,
		ratio = Math.sqrt(lambda / matter);
	const hubble = 3.085677581491367e19 / 67.7 / (365.25 * 86400 * 1e9);
	return ((2 * hubble) / (3 * Math.sqrt(lambda))) * (Math.asinh(ratio) - Math.asinh(ratio / (1 + z) ** 1.5));
}
// Only covers GWTC-1 through GWTC-6. GPS−UTC changed at 2017-01-01.
export function parse61(csv) {
	const number = (x) => (x === '' ? null : Number(x));
	return csv
		.trim()
		.split(/\r?\n/)
		.slice(1)
		.map((line) => {
			const [name, run, gps, snr, z, m1, m2, mpc] = line.split(',');
			const ms = Date.UTC(1980, 0, 6) + Math.round((Number(gps) - (Number(gps) < 1167264018 ? 17 : 18)) * 1000);
			return {
				name,
				run,
				ms,
				snr: Number(snr),
				z: number(z),
				m1: number(m1),
				m2: number(m2),
				mpc: number(mpc),
				lookback: lookback61(number(z)),
				hour: (ms % 86400000) / 3600000
			};
		});
}
export function timeline61(rows, birth, now, scope = 'all', min = 0) {
	const year = 365.25 * 86400000;
	const age = Math.max(0, (now - birth) / year);
	const events = rows
		.filter(
			(q) =>
				q.ms >= birth &&
				q.ms <= now &&
				q.snr >= min &&
				(scope === 'all' ||
					scope === q.run ||
					(scope === 'first' && ['O1', 'O2'].includes(q.run)) ||
					(scope === 'third' && q.run.startsWith('O3')) ||
					(scope === 'fourth' && q.run.startsWith('O4')) ||
					(scope === 'known' && q.lookback !== null))
		)
		.map((q) => ({ ...q, age: (q.ms - birth) / year }));
	const strongest = events.reduce((best, q, i) => (best < 0 || q.snr > events[best].snr ? i : best), -1);
	const farthest = events.reduce(
		(best, q, i) => (q.lookback !== null && (best < 0 || q.lookback > events[best].lookback) ? i : best),
		-1
	);
	return { events, age, strongest, farthest, birthHour: (((birth % 86400000) + 86400000) % 86400000) / 3600000 };
}

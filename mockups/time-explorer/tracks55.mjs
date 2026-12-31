// IceCube Collaboration, ICECAT-1, doi:10.7910/DVN/SCRUCD.
// Source columns from Julien Simon's CC BY 4.0 mirror. See README for provenance.
export function ice55(csv) {
	return csv
		.trim()
		.split(/\r?\n/)
		.slice(1)
		.map((line) => {
			const [id, mjd, type, ...columns] = line.split(',');
			const [ra, dec, raPlus, raMinus, decPlus, decMinus, energy, signal] = columns.map(Number);
			if (
				!/^IC\d{6}[A-Z]$/.test(id) ||
				!Number.isFinite(+mjd) ||
				columns.length !== 8 ||
				!columns.every((x) => x !== '' && Number.isFinite(+x)) ||
				ra < 0 ||
				ra >= 360 ||
				Math.abs(dec) > 90 ||
				energy <= 0 ||
				signal < 0 ||
				signal > 1
			)
				throw Error('Invalid IceCube row');
			const jd = +mjd + 2400000.5;
			const utc = new Date(Math.round((jd - 2440587.5) * 86400000)).toISOString();
			return {
				id,
				jd,
				type,
				ra,
				dec,
				raPlus,
				raMinus,
				decPlus,
				decMinus,
				energy,
				signal,
				utc,
				label: utc.slice(0, 10)
			};
		});
}
export function gaps55(a, b) {
	const rad = Math.PI / 180,
		longitude = Math.abs(((a.lon - b.lon + 540) % 360) - 180);
	const h =
		Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
		Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((longitude * rad) / 2) ** 2;
	return { longitude, sky: (2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))))) / rad };
}
export function rank55(events, point, order, after, gold) {
	const metric = order === 'Sky angle' ? 'sky' : 'longitude';
	return events
		.filter((e) => e.jd >= after && (!gold || e.type.endsWith('-gold')))
		.map((e) => ({ ...e, longitude: gaps55(e, point).longitude, sky: gaps55(e.natal, point).sky }))
		.sort((a, b) => {
			if (order === 'Date') return a.jd - b.jd;
			if (order === 'Energy') return b.energy - a.energy || a.jd - b.jd;
			return a[metric] - b[metric] || a.jd - b.jd;
		});
}
export function ray55(sw, t, geo) {
	const v = sw.calc_ut(t, 0, 2);
	const { trueAltitude: alt, azimuth } = sw.azalt(t, 0, geo, 0, 15, v);
	const az = (azimuth + 180) % 360;
	const km = alt < 0 ? -12742 * Math.sin((alt * Math.PI) / 180) : 0;
	return { alt, az, km, au: v[2], relative: 1 / (v[2] * v[2]) };
}

// Compare tropical longitudes at their own epochs, but measure the actual
// angular separation with both vectors in the same birth-date frame.
export function directions55(A, transform, rows, birth) {
	const frame = A.Rotation_EQJ_ECT(birth - 2451545);
	return rows.map((q) => ({
		...q,
		...transform(A.Rotation_EQJ_ECT(q.jd - 2451545), q.ra, q.dec),
		natal: transform(frame, q.ra, q.dec)
	}));
}

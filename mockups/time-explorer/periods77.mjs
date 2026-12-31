// All intervals are half-open. Use one UTC birthday policy with the Time lords pane.
const rulers = [4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6, 5];
const minorYears = [19, 25, 20, 8, 15, 12, 30];
const releasingYears = rulers.map((id, i) => (i === 9 ? 27 : minorYears[id]));
const signOf = (lon) => Math.floor((((lon % 360) + 360) % 360) / 30);
const chaldean = [0, 3, 2, 1, 6, 5, 4];
const firdar = [10, 9, 13, 8, 7, 12, 11, 3, 2];

export function foundation77(sw, birth, geo) {
	const asc = sw.houses_ex(birth, 2, geo[1], geo[0], 'E').ascmc[0];
	const sky = Array.from({ length: 7 }, (_, i) => sw.calc_ut(birth, i, 2));
	const day = sw.azalt(birth, 0, geo, 0, 15, sky[0]).trueAltitude >= 0;
	const delta = (sky[1][0] - sky[0][0]) * (day ? 1 : -1);
	const light = day ? 0 : 1;
	const distance = (i) => (sky[i][0] - sky[light][0] + 360) % 360;
	const order = sky
		.map((_, i) => i)
		.sort((a, b) => distance(a) - distance(b) || Number(b === light) - Number(a === light));
	return { asc: signOf(asc), fortune: signOf(asc + delta), spirit: signOf(asc - delta), day, order };
}

export function periods77({ birth, start, end, chart, birthday, monthDays = 30, nodesAfterMars = false }) {
	const rows = [];
	let id = 0;
	function row(name, sub, minor = false) {
		const segments = [];
		rows.push({ name, sub, minor, segments });
		return (a, b, planet, sign = null, bond = false) => {
			if (b > start && a < end && b > a) segments.push({ id: id++, start: a, end: b, planet, sign, bond });
		};
	}
	const year = row('Profection', 'Ascendant'),
		month = row('Months', 'Profection', true);
	for (let k = 0, a = birth; a < end; k++) {
		const b = birthday(birth, k + 1),
			sign = (chart.asc + k) % 12;
		year(a, b, rulers[sign], sign);
		if (b > start)
			for (let j = 0; j < 12; j++) {
				const s = (sign + j) % 12;
				month(a + ((b - a) * j) / 12, a + ((b - a) * (j + 1)) / 12, rulers[s], s);
			}
		a = b;
	}
	function release(lot, first) {
		const major = row('Releasing', lot),
			minor = row('Months', lot, true);
		for (let a = birth, s = first; a < end; s = (s + 1) % 12) {
			const b = a + releasingYears[s] * monthDays * 12;
			major(a, b, rulers[s], s);
			// After a full circuit, resume opposite the major sign (loosing of the bond).
			if (b > start)
				for (let t = a, j = 0; t < b; j++) {
					const n = (s + j + (j >= 12 ? 6 : 0)) % 12;
					const next = Math.min(b, t + releasingYears[n] * monthDays);
					minor(t, next, rulers[n], n, j === 12);
					t = next;
				}
			a = b;
		}
	}
	release('Spirit', chart.spirit);
	release('Fortune', chart.fortune);
	const major = row('Firdaria', chart.day ? 'Day' : 'Night'),
		minor = row('Sub-period', 'Firdaria', true);
	const sequence = chart.day ? [...chaldean, 7, 8] : [1, 6, 5, 4, 0, 3, 2];
	if (!chart.day) sequence.splice(nodesAfterMars ? 4 : 7, 0, 7, 8);
	for (let age = 0, a = birth, j = 0; a < end; j++) {
		const planet = sequence[j % 9];
		age += firdar[planet];
		const b = birthday(birth, age);
		major(a, b, planet);
		if (planet < 7)
			for (let i = 0; i < 7; i++) {
				minor(a + ((b - a) * i) / 7, a + ((b - a) * (i + 1)) / 7, chaldean[(chaldean.indexOf(planet) + i) % 7]);
			}
		a = b;
	}
	const decade = row('Decennials', 'Sect light'),
		months = row('Months', 'Decennials', true),
		days = row('Days', 'Decennials', true);
	const order = chart.order;
	for (let k = 0, a = birth; a < end; k++) {
		const b = birth + (k + 1) * 129 * monthDays;
		decade(a, b, order[k % 7]);
		if (b > start) {
			let elapsed = 0;
			for (let j = 0; j < 7; j++) {
				const planet = order[(k + j) % 7],
					t = a + elapsed * monthDays;
				elapsed += minorYears[planet];
				months(t, j === 6 ? b : a + elapsed * monthDays, planet);
			}
			// Each 129-day circuit advances its opening lord by one in natal order.
			for (let c = 0; c < 30; c++) {
				let d = c * 129;
				for (let j = 0; j < 7; j++) {
					const planet = order[(k + c + j) % 7],
						t = a + (d * monthDays) / 30;
					d += minorYears[planet];
					days(t, d === 3870 ? b : a + (d * monthDays) / 30, planet);
				}
			}
		}
		a = b;
	}
	return rows;
}

export function window77(time, birth, span, limit) {
	const start = Math.max(birth, Math.min(limit - span, time - span * 0.35)),
		end = Math.min(limit, start + span);
	const ticks = [];
	const date = (t) => new Date(Math.round((t - 2440587.5) * 86400000));
	if (span <= 31) {
		for (let t = Math.ceil(start - 0.5) + 0.5; t < end; t += 5) {
			ticks.push({
				t,
				label: date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
			});
		}
		return { start, end, ticks };
	}
	const unit = span > 735 ? 12 : span > 370 ? 3 : 1;
	const d = date(start);
	d.setUTCDate(1);
	d.setUTCHours(0, 0, 0, 0);
	d.setUTCMonth(Math.floor(d.getUTCMonth() / unit) * unit);
	for (; d <= date(end); d.setUTCMonth(d.getUTCMonth() + unit)) {
		const t = d.getTime() / 86400000 + 2440587.5;
		if (t >= start)
			ticks.push({
				t,
				label:
					unit === 12
						? String(d.getUTCFullYear())
						: d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' })
			});
	}
	return { start, end, ticks };
}

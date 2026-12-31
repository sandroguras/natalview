export const traditions16 = ['Nakshatras', 'Navamsa', 'Vimshottari', 'Drishti', 'Dignities', 'Rashi'];
export const skyViews16 = ['Sky Dome', 'Sky Sphere', 'Horizon', 'Local Space', 'Cartography', 'Rise and set'];
export const zodiacModes16 = { Tropical: null, Lahiri: 1, Raman: 3, 'Fagan-Bradley': 0 };
export function zodiac16(p) {
	if (!p) return 'Tropical';
	const fixed = traditions16.includes(p.kind);
	if (!supports16(p)) return 'Tropical';
	if (Object.hasOwn(zodiacModes16, p.zodiac16) && (!fixed || p.zodiac16 !== 'Tropical')) return p.zodiac16;
	return fixed ? 'Lahiri' : 'Tropical';
}
export function horizontal16(sw, t, geo) {
	return Array.from({ length: 10 }, (_, i) => {
		const a = sw.azalt(t, 0, geo, 0, 15, sw.calc_ut(t, i, 2));
		return { i, alt: a.trueAltitude, az: (a.azimuth + 180) % 360 };
	});
}
export function rise16(sw, t, geo) {
	const events = [];
	for (let i = 0; i < 10; i++)
		for (const [flag, action] of [
			[1, 'rises'],
			[4, 'culminates'],
			[2, 'sets']
		]) {
			const next = sw.rise_trans(t + 1 / 86400, i, '', 2, flag, geo, 0, 15)?.[0];
			if (next > t && next <= t + 1) events.push({ i, action, t: next });
		}
	return events.sort((a, b) => a.t - b.t);
}
export function traditionPanel16(
	p,
	{ core, points, asc, stamp, colors, glyph, names, signNames, mansions, birth, moment, selected, degrees }
) {
	const { signOf, navamsaSign, nakshatraOf, nakshatraLord, findDrishti, dignityOf, currentPeriod, buildDasha } = core;
	const cap = (s) => s[0].toUpperCase() + s.slice(1);
	const label = (i) => (i === 11 ? 'Rahu' : i === 12 ? 'Ketu' : names[i]);
	const mark = (i) =>
		'<b style="color:' +
		(colors[i] || 'var(--metal)') +
		'">' +
		(glyph[i] || (i === 11 ? '☊' : '☋')) +
		' ' +
		label(i) +
		'</b>';
	const bodies = [0, 1, 4, 2, 5, 3, 6, 11, 12];
	const table = bodies.map((i) => ({ i, lon: points[i].lon, id: label(i).toLowerCase() }));
	const row = (i, text) =>
		'<button data-index="' +
		i +
		'" aria-pressed="' +
		(selected === i) +
		'">' +
		mark(i) +
		'<small>' +
		text +
		'</small></button>';
	if (p.kind === 'Vimshottari') {
		const periods = buildDasha(points[1].lon, birth);
		const running = currentPeriod(periods, moment);
		const key = running ? cap(running.maha.lord) + ' · ' + cap(running.antar.lord) : 'Outside birth cycle';
		const button = (q, title) =>
			'<button data-time="' +
			q.startJd +
			'" aria-pressed="' +
			(moment >= q.startJd && moment < q.endJd) +
			'"><b>' +
			title +
			'</b><small>' +
			stamp(q.startJd) +
			'</small></button>';
		return (
			'<h3>' +
			key +
			'</h3><p>Major periods · select a start time</p>' +
			periods
				.map(
					(q) =>
						button(q, cap(q.lord)) +
						(q === running?.maha
							? '<div class="antar16">' + q.antar.map((a) => button(a, cap(a.lord))).join('') + '</div>'
							: '')
				)
				.join('') +
			'<p>Cycle ends ' +
			stamp(periods.at(-1).endJd) +
			'</p>'
		);
	}
	if (p.kind === 'Nakshatras') {
		const describe = (lon) => {
			const n = nakshatraOf(lon);
			return mansions[n.index] + ' · Pada ' + n.pada + ' · ' + cap(nakshatraLord(n.index));
		};
		return (
			'<h3>Birth Moon · ' +
			mansions[nakshatraOf(points[1].lon).index] +
			'</h3>' +
			(asc == null ? '' : '<p>Ascendant · ' + describe(asc) + '</p>') +
			table.map((q) => row(q.i, describe(q.lon))).join('')
		);
	}
	if (p.kind === 'Drishti') {
		const links = findDrishti(Object.fromEntries(table.map((q) => [q.id, signOf(q.lon)])));
		return (
			'<h3>Sign aspects · ' +
			links.length +
			'</h3>' +
			table
				.slice(0, 7)
				.map((q) =>
					row(
						q.i,
						links
							.filter((l) => l.from === q.id)
							.map((l) => cap(l.to) + ' (' + l.count + ')')
							.join(' · ') || 'No occupied target sign'
					)
				)
				.join('')
		);
	}
	if (p.kind === 'Dignities') {
		return (
			'<h3>Birth sign strength</h3>' +
			table
				.slice(0, 7)
				.map((q) => {
					const s = signOf(q.lon);
					return row(
						q.i,
						signNames[s] +
							' · ' +
							({ own: 'Own sign', exalted: 'Exalted', debilitated: 'Debilitated' }[dignityOf(q.id, s)] ||
								'Other sign')
					);
				})
				.join('')
		);
	}
	const nav = p.kind === 'Navamsa',
		index = nav ? navamsaSign : signOf;
	const lagna = asc == null ? null : index(asc);
	const grid = [11, 0, 1, 2, 10, 3, 9, 4, 8, 7, 6, 5]
		.map((j) => {
			const planets = table.filter((q) => index(q.lon) === j);
			return (
				'<div class="cell16"><small>' +
				signNames[j] +
				(lagna === j ? ' · AC' : '') +
				'</small>' +
				planets
					.map(
						(q) =>
							'<button data-index="' +
							q.i +
							'" title="' +
							label(q.i) +
							'" aria-label="' +
							label(q.i) +
							' in ' +
							signNames[j] +
							'" aria-pressed="' +
							(selected === q.i) +
							'" style="color:' +
							(colors[q.i] || 'var(--metal)') +
							'">' +
							(glyph[q.i] || (q.i === 11 ? '☊' : '☋')) +
							'</button>'
					)
					.join('') +
				'</div>'
			);
		})
		.join('');
	return (
		'<div class="square16"><div class="hub16"><strong>' +
		(nav ? 'D9' : 'D1') +
		'</strong>' +
		p.kind +
		'<small>' +
		(lagna == null ? 'No ascendant' : signNames[lagna] + ' rising') +
		'</small></div>' +
		grid +
		'</div>' +
		table.map((q) => row(q.i, signNames[index(q.lon)] + ' · ' + degrees((q.lon * (nav ? 9 : 1)) % 30))).join('')
	);
}
export function supports16(p) {
	return (
		!!p &&
		(traditions16.includes(p.kind) ||
			[
				'Tarot decans',
				'Stars',
				'Wheel',
				'Positions',
				'Connections',
				'Matrix',
				'Transits',
				'3D Chart',
				'90° Dial'
			].includes(p.kind))
	);
}
export const guide16 = [
	'The dome shows bodies above the local horizon. Drag to rotate.',
	'The horizon separates the visible and hidden hemispheres.',
	'Compass direction runs horizontally. The vertical scale shows geometric altitude.',
	'Rays point along each body’s local azimuth, measured clockwise from north.',
	'Select a planet to trace where it rises, sets and crosses the meridian.',
	'Rise, culmination and set times at the chart location. Select a time to preview it.',
	'Each lunar mansion has four quarters called padas. The ruler sets the first Vimshottari period.',
	'The D9 chart divides each sign into nine parts.',
	'The birth Moon determines the initial period. Choose a major or minor period to preview its start.',
	'Sign aspects count inclusively from the occupied sign. Nodes receive aspects.',
	'Classical planets are classified by their birth sign.',
	'The D1 chart places planets in fixed sidereal signs, with the ascendant marked AC.'
];

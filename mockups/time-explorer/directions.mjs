// directions.mjs
const YEAR = 365.2422,
	MAX_AGE = 150,
	SPAN = 10,
	LIMIT = 10,
	NEAREST = 5,
	STEPS = 32;
const ASPECTS = [
	['conjunction', [0]],
	['sextile', [60, 300]],
	['square', [90, 270]],
	['trine', [120, 240]],
	['opposition', [180]]
];
const norm = (x) => ((x % 360) + 360) % 360;
const signed = (x) => norm(x + 180) - 180;
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pad = (n) => String(n).padStart(2, '0');
const degrees = (x) => {
	const minutes = Math.round(x * 60);
	return `${Math.floor(minutes / 60)}°${pad(minutes % 60)}′`;
};

export function directions17({ birth, moment, asc, mc, natal, names, glyph, signs, stamp, selected, position }) {
	const title = '<h3>Solar arc directions</h3>';
	if (!(moment >= birth)) return `${title}<p>Directions begin at birth. Choose a later date.</p>`;
	const last = birth + MAX_AGE * YEAR;
	if (moment > last) return `${title}<p>Directions are shown up to age ${MAX_AGE}. Choose an earlier date.</p>`;

	const birthSun = position(birth, 0).lon;
	const arcAt = (t) => {
		const arc = norm(position(birth + (t - birth) / YEAR, 0).lon - birthSun);
		return arc > 359 ? 0 : arc; // rounding noise just before the birth Sun
	};
	const zodiac = (lon) => {
		const minutes = Math.round(norm(lon) * 60) % 21600;
		return `${degrees((minutes % 1800) / 60)} ${esc(signs[Math.floor(minutes / 1800)])}`;
	};

	const picked = Number.isInteger(selected) && selected >= 0 && selected < 10 ? selected : null;
	const bodies = [...Array(10).keys()].filter((i) => (picked === null || i === picked) && Number.isFinite(natal[i]));
	const targets = [
		[names[0], natal[0]],
		[names[1], natal[1]],
		['AC', asc],
		['MC', mc]
	].filter(([, lon]) => Number.isFinite(lon));

	// Each contact is exact when the arc reaches one fixed value.
	const contacts = bodies.flatMap((body) =>
		targets.flatMap(([target, lon]) =>
			ASPECTS.flatMap(([aspect, offsets]) =>
				offsets.map((offset) => ({
					body,
					need: norm(lon + offset - natal[body]),
					label: `Directed ${esc(glyph[body])} ${esc(names[body])} ${aspect} natal ${esc(target)}`
				}))
			)
		)
	);

	const arc = arcAt(moment);
	const nearest = contacts
		.map((c) => ({ ...c, gap: signed(c.need - arc) }))
		.sort((a, b) => Math.abs(a.gap) - Math.abs(b.gap))
		.slice(0, NEAREST);

	const end = Math.min(moment + SPAN * YEAR, last);
	const endArc = arcAt(end);
	const upcoming = contacts
		.filter((c) => c.need > arc + 1e-9 && c.need <= endArc)
		.sort((a, b) => a.need - b.need || a.body - b.body)
		.slice(0, LIMIT);

	// The Sun never turns retrograde, so the arc only grows and bisection is safe.
	let from = moment,
		previous = null;
	const hits = upcoming.map((c) => {
		if (previous?.need === c.need) return { ...c, time: previous.time };
		let lo = from,
			hi = end;
		for (let i = 0; i < STEPS; i++) {
			const mid = (lo + hi) / 2;
			if (arcAt(mid) < c.need) lo = mid;
			else hi = mid;
		}
		from = lo;
		previous = { need: c.need, time: hi };
		return { ...c, time: hi };
	});

	const phase = (gap) =>
		Math.abs(gap) < 1 / 120 ? 'exact' : `${degrees(Math.abs(gap))} ${gap > 0 ? 'applying' : 'separating'}`;
	const html = [
		title,
		`<p>Current arc <b>${degrees(arc)}</b> at age ${((moment - birth) / YEAR).toFixed(1)}. Every natal position moves forward by this arc.</p>`
	];
	if (picked !== null) {
		// Assumes the parent toggles: pressing the selected index again clears it.
		html.push(
			`<button type="button" data-index="${picked}"><b>Show all planets</b> <small>Now showing directed ${esc(names[picked])} only</small></button>`
		);
	}
	if (targets.length < 4 && !(Number.isFinite(asc) && Number.isFinite(mc))) {
		html.push('<p>Add a birth time and place to include contacts to the angles.</p>');
	}
	html.push('<h3>Nearest contacts now</h3>');
	html.push(
		...nearest.map(
			(c) =>
				`<button type="button" class="direction17" data-index="${c.body}" aria-pressed="${picked === c.body}"><b>${c.label}</b> ${phase(c.gap)}, directed to ${zodiac(natal[c.body] + arc)}</button>`
		)
	);
	if (!nearest.length) html.push('<p>No contacts available.</p>');
	html.push('<h3>Next exact contacts</h3>');
	html.push(
		hits.length
			? '<p>Up to ten dates within ten years, in UTC. Choose one to preview it.</p>'
			: `<p>No exact contacts in the next ten years, or before age ${MAX_AGE}.</p>`
	);
	html.push(
		...hits.map(
			(c) =>
				`<button type="button" data-time="${c.time}"><b>${c.label}</b> <small>${esc(stamp(c.time))} · arc ${degrees(c.need)}</small></button>`
		)
	);
	return html.join('');
}

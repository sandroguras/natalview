// A trial is a relative offset. No source chart is edited or serialized.
export function offset17(value) {
	return Number.isInteger(value) ? Math.max(-120, Math.min(120, value)) : 0;
}

export function closestAngle17(sky, angles, selected) {
	let best;
	for (let i = 0; i < 10; i++) {
		if (selected >= 0 && selected < 10 && selected !== i) continue;
		for (const [axis, lon] of angles.entries()) {
			const distance = Math.abs(((sky[i].lon - lon + 540) % 360) - 180);
			for (const angle of [0, 60, 90, 120, 180]) {
				const orb = Math.abs(distance - angle);
				if (!best || orb < best.orb) best = { i, axis, angle, orb };
			}
		}
	}
	return best;
}

export function trialRows17(birth, value, sky, selected, anglesAt) {
	const offset = offset17(value);
	const offsets = new Set([0, offset]);
	for (let n = -4; n <= 4; n++) offsets.add(offset17(offset + n * 5));
	return [...offsets]
		.sort((a, b) => a - b)
		.map((minutes) => {
			const jd = birth + minutes / 1440;
			const angles = anglesAt(jd);
			return { minutes, jd, angles, contact: closestAngle17(sky, angles, selected) };
		});
}

export function trialPanel17({
	birth,
	moment,
	offset,
	sky,
	selected,
	anglesAt,
	stamp,
	names,
	glyph,
	signs,
	degrees,
	linked
}) {
	if (!anglesAt) return '<p>Add a birth location to compare rising signs and midheavens.</p>';
	const rows = trialRows17(birth, offset, sky, selected, anglesAt);
	const current = rows.find((row) => row.minutes === offset);
	const original = rows.find((row) => row.minutes === 0);
	const label = (n) => (n > 0 ? '+' : '') + n + ' min';
	const angle = (lon) => degrees(lon % 30) + ' ' + signs[Math.floor(lon / 30)];
	const button = (minutes, title) =>
		'<button data-trial="' +
		minutes +
		'" ' +
		(minutes > 120 || minutes < -120 ? 'disabled' : '') +
		'>' +
		title +
		'</button>';
	const axes = ['AC', 'MC'];
	const summary = axes
		.map(
			(axis, i) =>
				'<div><b>' +
				axis +
				'</b> ' +
				angle(original.angles[i]) +
				' → <strong>' +
				angle(current.angles[i]) +
				'</strong></div>'
		)
		.join('');
	const table = rows
		.map(({ minutes, angles, contact }) => {
			const { i, axis, angle, orb } = contact;
			return (
				'<button data-trial="' +
				minutes +
				'" aria-pressed="' +
				(minutes === offset) +
				'"><b>' +
				label(minutes) +
				'</b><small>' +
				glyph[i] +
				' ' +
				names[i] +
				' ' +
				angle +
				'° ' +
				axes[axis] +
				' · ' +
				degrees(orb) +
				' orb</small><small>AC ' +
				degrees(angles[0] % 30) +
				' ' +
				signs[Math.floor(angles[0] / 30)] +
				'</small></button>'
			);
		})
		.join('');
	return (
		'<div class="trial17"><div class="trialHead17"><strong>Trial · ' +
		label(offset) +
		'</strong><small>' +
		stamp(current.jd) +
		'</small></div>' +
		'<div class="steps17">' +
		button(offset - 15, '−15') +
		button(offset - 1, '−1') +
		button(0, 'Reset') +
		button(offset + 1, '+1') +
		button(offset + 15, '+15') +
		'</div>' +
		summary +
		(linked
			? '<p>The trial wheel follows these changes. The original stays fixed.</p>'
			: '<button data-compare17>Compare wheels</button>') +
		'</div><p>Closest transit to either angle · ' +
		stamp(moment) +
		'. Select a candidate to explore it. A close aspect cannot establish a birth time.</p>' +
		table
	);
}

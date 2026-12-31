// Tetrabiblos, Book I, tables on PDF pages 65 and 68. See README for variant choices.
// Ruler initials and lengths in degrees, starting at Aries.
const parse83 = (lines) =>
	lines.map((row) =>
		row.split(' ').map((pair) => [{ M: 2, V: 3, A: 4, J: 5, S: 6 }[pair[0]], Number(pair.slice(1))])
	);
export const tables83 = {
	Egyptian: parse83([
		'J6 V6 M8 A5 S5',
		'V8 M6 J8 S5 A3',
		'M6 J6 V5 A7 S6',
		'A7 V6 M6 J7 S4',
		'J6 V5 S7 M6 A6',
		'M7 V10 J4 A7 S2',
		'S6 M8 J7 V7 A2',
		'A7 V4 M8 J5 S6',
		'J12 V5 M4 S5 A4',
		'M7 J7 V8 S4 A4',
		'M7 V6 J7 A5 S5',
		'V12 J4 M3 A9 S2'
	]),
	Ptolemaic: parse83([
		'J6 V8 M7 A5 S4',
		'V8 M7 J7 S2 A6',
		'M7 J6 V7 A6 S4',
		'A6 M7 J7 V7 S3',
		'S6 M7 V6 J6 A5',
		'M7 V6 J5 S6 A6',
		'S6 V5 M8 J5 A6',
		'A6 V8 J7 M6 S3',
		'J8 V6 M5 S6 A5',
		'V6 M6 J7 S6 A5',
		'S6 M6 V8 J5 A5',
		'V8 J6 M6 A6 S4'
	])
};

export function at83(rows, t) {
	return rows.findIndex((r, i) => t >= r.start && (t < r.end || (i === rows.length - 1 && t === r.end)));
}
export function export83(tracks, direction, key, names, signs, iso) {
	const rows = [
		[
			'Table',
			'Rotation',
			'Key',
			'Sign',
			'From °',
			'To °',
			'Ruler',
			'Start UTC',
			'End UTC',
			'Start arc °',
			'End arc °'
		]
	];
	for (const [table, periods] of Object.entries(tracks)) {
		for (const r of periods)
			rows.push([
				table,
				direction,
				key,
				signs[r.sign],
				r.from,
				r.to,
				names[r.ruler],
				iso(r.start),
				iso(r.end),
				r.arcStart.toFixed(6),
				r.arcEnd.toFixed(6)
			]);
	}
	return rows;
}

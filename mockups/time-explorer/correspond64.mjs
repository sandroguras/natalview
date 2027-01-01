export const order64 = [6, 5, 4, 0, 3, 2, 1];
export const labels64 = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
export const steps64 = ['Form', 'Weekday', 'Metal', 'Domicile', 'Tarot', 'Magic square', 'Emblem'];
const signs64 = [
	'Aries',
	'Taurus',
	'Gemini',
	'Cancer',
	'Leo',
	'Virgo',
	'Libra',
	'Scorpio',
	'Sagittarius',
	'Capricorn',
	'Aquarius',
	'Pisces'
];
const rulers64 = [2, 4, 5, 6, 3, 5, 4, 2, 1, 0, 0, 1];
export const values64 = [
	['Cube', 'Tetrahedron', 'Dodecahedron', 'Solar disc', 'Icosahedron', 'Octahedron', 'Crescent'],
	['Saturday', 'Thursday', 'Tuesday', 'Sunday', 'Friday', 'Wednesday', 'Monday'],
	['Lead', 'Tin', 'Iron', 'Gold', 'Copper', 'Mercury', 'Silver'],
	labels64.map((_, i) => signs64.filter((_, k) => rulers64[k] === i).join(' · ')),
	[
		'XXI · The World',
		'X · Wheel of Fortune',
		'XVI · The Tower',
		'XIX · The Sun',
		'III · The Empress',
		'I · The Magician',
		'II · The High Priestess'
	],
	labels64.map((_, i) => {
		const n = i + 3;
		return n + ' × ' + n + ' · Each line totals ' + (n * (n * n + 1)) / 2;
	}),
	labels64.map((name, i) => name + ' · Trace 1 to ' + (i + 3) ** 2 + ' on the square')
];
export function chart64(longitudes, asc, hour) {
	const ruler = Number.isFinite(asc) ? rulers64[Math.floor((((asc % 360) + 360) % 360) / 30)] : -1;
	const current = hour ? order64.indexOf(hour.planet) : -1;
	// Work backwards from this hour to the local sunrise, including the pre-dawn hours.
	const day = current >= 0 ? (current + 28 - (hour.number - 1)) % 7 : -1;
	const marks = labels64.map((_, i) =>
		[i === day ? 'Day' : '', i === current ? 'Hour' : '', i === ruler ? 'Ruler' : ''].filter(Boolean).join(' · ')
	);
	const positions = order64.map((i) => longitudes[i]);
	const cells = [
		['Planet', 'Longitude °', 'Roles', ...steps64],
		...labels64.map((name, i) => [name, positions[i].toFixed(4), marks[i], ...values64.map((v) => v[i])])
	];
	return { ruler, day, current, marks, longitudes: positions, cells };
}
export function move64(cell, key) {
	const col = cell % 7,
		row = (Math.floor(cell / 7) + 1) % 8;
	if (key === 'ArrowLeft') return cell - col + ((col + 6) % 7);
	if (key === 'ArrowRight') return cell - col + ((col + 1) % 7);
	if (key === 'ArrowUp' || key === 'ArrowDown') return ((row + (key === 'ArrowUp' ? 6 : 0)) % 8) * 7 + col;
	return cell;
}

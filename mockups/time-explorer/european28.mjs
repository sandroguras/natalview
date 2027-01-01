// european28.mjs
// Traditional square horoscope as a standalone SVG string.
// Planets are siblings of the houses, not children, because buttons must not nest.
// Each planet carries data-in-house28 so a click can still be traced to its house.

const O = 10,
	A = 140,
	M = 240,
	B = 340,
	E = 470;

const TRIANGLES = [
	[
		[O, M],
		[A, A],
		[A, B]
	], // 1 left
	[
		[O, M],
		[O, E],
		[A, B]
	],
	[
		[O, E],
		[M, E],
		[A, B]
	],
	[
		[M, E],
		[A, B],
		[B, B]
	], // 4 bottom
	[
		[M, E],
		[E, E],
		[B, B]
	],
	[
		[E, E],
		[E, M],
		[B, B]
	],
	[
		[E, M],
		[B, B],
		[B, A]
	], // 7 right
	[
		[E, M],
		[E, O],
		[B, A]
	],
	[
		[E, O],
		[M, O],
		[B, A]
	],
	[
		[M, O],
		[B, A],
		[A, A]
	], // 10 top
	[
		[M, O],
		[O, O],
		[A, A]
	],
	[
		[O, O],
		[O, M],
		[A, A]
	]
];

const THEME = { ink: '#2b2620', metal: '#b08d4c', bg: '#fbf7ee', line: '#cdb98f' };
const FONT = "Georgia, 'Times New Roman', 'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', serif";
const COLOR = /^(#[\da-f]{3,8}|[a-z]+|(rgb|hsl)a?\([\d\s.,%/]+\))$/i;
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const PAD = 6;
const BAND = 9;

const f = (n) => +n.toFixed(2);
const esc = (v) =>
	String(v ?? '')
		.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
		.replace(/[&<>"']/g, (c) => ENTITIES[c]);
// Force text presentation so zodiac and planet symbols never become emoji.
const symbol = (v) => esc(v).replace(/([\u2600-\u27bf])[\ufe0e\ufe0f]?/g, '$1\ufe0e');
const paint = (v, fallback) => (COLOR.test(String(v ?? '')) ? String(v) : fallback);

/** Horizontal extent of a triangle at height y. */
function span(poly, y) {
	const xs = [];
	poly.forEach(([x1, y1], k) => {
		const [x2, y2] = poly[(k + 1) % 3];
		if (y < Math.min(y1, y2) || y > Math.max(y1, y2)) return;
		if (y1 === y2) xs.push(x1, x2);
		else xs.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1));
	});
	return [Math.min(...xs), Math.max(...xs)];
}

/** Padded extent available to a whole row between two heights. */
function rowSpan(poly, y1, y2) {
	const [a, b] = [span(poly, y1), span(poly, y2)];
	return [Math.max(a[0], b[0]) + PAD, Math.min(a[1], b[1]) - PAD];
}

/** Label sits at the widest height; planets use the largest cells that fit. */
function layout(poly, count) {
	const [top, middle, bottom] = poly.map((p) => p[1]).sort((a, b) => a - b);
	const centroidY = (top + middle + bottom) / 3;
	const labelY = Math.min(Math.max(middle, top + 15), bottom - 15);
	const [left, right] = rowSpan(poly, labelY - BAND, labelY + BAND);
	const label = { x: (left + right) / 2, y: labelY };

	for (let size = 26; size >= 8; size--) {
		const rows = [];
		const add = (y) => {
			const [l, r] = rowSpan(poly, y, y + size);
			const capacity = Math.floor((r - l) / size);
			if (capacity > 0) rows.push({ y, mid: (l + r) / 2, capacity });
		};
		for (let y = labelY - BAND - size; y >= top; y -= size) add(y);
		for (let y = labelY + BAND; y + size <= bottom; y += size) add(y);
		if (rows.reduce((sum, row) => sum + row.capacity, 0) < count) continue;

		const distance = (row) => Math.abs(row.y + size / 2 - centroidY);
		rows.sort((a, b) => distance(a) - distance(b));
		let remaining = count;
		for (const row of rows) {
			row.used = Math.min(row.capacity, remaining);
			remaining -= row.used;
		}
		const slots = rows
			.sort((a, b) => a.y - b.y)
			.flatMap((row) =>
				Array.from({ length: row.used }, (_, k) => ({
					x: row.mid + (k - (row.used - 1) / 2) * size,
					y: row.y + size / 2
				}))
			);
		return { label, size, slots };
	}
	throw new RangeError(`Too many planets for one house: ${count}`);
}

function centered(value, y, max, width, color, extra = '') {
	let chars = Array.from(String(value ?? ''));
	const limit = Math.floor(width / (9 * 0.56));
	if (chars.length > limit) chars = [...chars.slice(0, limit - 1), '…'];
	const size = Math.min(max, width / (Math.max(chars.length, 1) * 0.56));
	return `<text x="240" y="${y}" text-anchor="middle" font-size="${f(size)}" fill="${color}"${extra}>${symbol(chars.join(''))}</text>`;
}

function compass(cx, cy, color) {
	const points = Array.from({ length: 16 }, (_, k) => {
		const radius = k % 2 ? 4 : k % 4 ? 10 : 17;
		const angle = (k * Math.PI) / 8;
		return `${f(cx + radius * Math.sin(angle))},${f(cy - radius * Math.cos(angle))}`;
	}).join(' ');
	return (
		`<g aria-hidden="true" fill="none" stroke="${color}" stroke-width="0.8">` +
		`<circle cx="${cx}" cy="${cy}" r="12.5" opacity="0.55"/>` +
		`<polygon points="${points}" fill="${color}" fill-opacity="0.22" stroke-linejoin="round"/>` +
		`<circle cx="${cx}" cy="${cy}" r="1.6" fill="${color}"/></g>`
	);
}

function planetMark(planet, slot, size, n, selected, colors) {
	const on = String(selected) !== '-1' && String(planet.i) === String(selected);
	const { x, y } = slot;
	const color = paint(planet.color, colors.ink);
	const name = `${esc(planet.name)}${planet.retro ? ', retrograde' : ''}, house ${n}`;
	const halo = on
		? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(size * 0.48)}" fill="${colors.metal}" fill-opacity="0.2" stroke="${colors.metal}" stroke-width="1.2"/>`
		: '';
	const retro = planet.retro
		? `<text data-retro28="" x="${f(x + size * 0.37)}" y="${f(y - size * 0.12)}" font-size="${f(size * 0.34)}" text-anchor="middle" fill="${color}">℞</text>`
		: '';
	return (
		`<g data-planet28="${esc(planet.i)}" data-in-house28="${n}" role="button" tabindex="0" aria-label="${name}" aria-pressed="${on}" cursor="pointer">` +
		`<rect x="${f(x - size / 2)}" y="${f(y - size / 2)}" width="${size}" height="${size}" fill="none" pointer-events="all"/>${halo}` +
		`<text x="${f(x - (planet.retro ? size * 0.08 : 0))}" y="${f(y + size * 0.25)}" font-size="${f(size * 0.72)}" text-anchor="middle" fill="${color}">${symbol(planet.glyph)}</text>${retro}</g>`
	);
}

export function european28({ houses = [], active = -1, selected = -1, theme = {}, title = '', subtitle = '' } = {}) {
	const colors = Object.fromEntries(
		Object.entries(THEME).map(([key, fallback]) => [key, paint(theme?.[key], fallback)])
	);
	const { ink, metal, bg, line } = colors;
	const byNumber = new Map(houses.map((house) => [Number(house.n), house]));
	const houseLayer = [];
	const planetLayer = [];
	let outline = '';

	TRIANGLES.forEach((poly, index) => {
		const n = index + 1;
		const { cusp = '', planets = [] } = byNumber.get(n) ?? {};
		const on = Number(active) === n;
		const { label, size, slots } = layout(poly, planets.length);
		const points = poly.map((p) => p.join(',')).join(' ');
		const names = planets.map((p) => `${p.name}${p.retro ? ' retrograde' : ''}`).join(', ');
		const aria = [`House ${n}`, cusp && `cusp ${cusp}`, names || 'no planets'].filter(Boolean).join(', ');
		const cuspSize = Math.min(11, 80 / (Math.max(Array.from(String(cusp)).length, 1) * 0.6));

		houseLayer.push(
			`<g data-house28="${n}" role="button" tabindex="0" aria-label="${esc(aria)}" aria-pressed="${on}" cursor="pointer">` +
				`<polygon points="${points}" fill="${bg}" stroke="${line}" stroke-width="1" stroke-linejoin="round"/>` +
				(on ? `<polygon points="${points}" fill="${metal}" fill-opacity="0.16"/>` : '') +
				`<text x="${f(label.x)}" y="${f(label.y + 4)}" text-anchor="middle" font-size="${f(cuspSize)}" fill="${ink}">` +
				`<tspan font-size="13" font-weight="700" fill="${metal}">${n}</tspan>` +
				`<tspan dx="6">${symbol(cusp)}</tspan></text></g>`
		);
		planets.forEach((planet, k) => planetLayer.push(planetMark(planet, slots[k], size, n, selected, colors)));
		if (on)
			outline = `<polygon points="${points}" fill="none" stroke="${metal}" stroke-width="2" stroke-linejoin="round" pointer-events="none"/>`;
	});

	const name = [title, subtitle].filter(Boolean).join(', ') || 'Horoscope';
	const frame = (at, side, width) =>
		`<rect x="${at}" y="${at}" width="${side}" height="${side}" fill="none" stroke="${metal}" stroke-width="${width}" pointer-events="none"/>`;

	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="100%" preserveAspectRatio="xMidYMid meet" style="display:block;width:100%;height:auto" role="group" aria-label="${esc(name)}" font-family="${FONT}">` +
		`<rect width="480" height="480" fill="${bg}"/>` +
		houseLayer.join('') +
		frame(5, 470, 0.7) +
		frame(O, E - O, 1.4) +
		frame(A, B - A, 1.4) +
		frame(A + 5, B - A - 10, 0.7) +
		outline +
		compass(240, 196, metal) +
		centered(title, 251, 24, 170, ink) +
		centered(subtitle, 275, 12, 170, ink, ' opacity="0.75"') +
		planetLayer.join('') +
		'</svg>'
	);
}

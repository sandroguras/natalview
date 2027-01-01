// squares27.mjs
const FONT = "Inter, 'Helvetica Neue', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const ABBR = {
	sun: 'Su',
	moon: 'Mo',
	mercury: 'Me',
	venus: 'Ve',
	mars: 'Ma',
	jupiter: 'Ju',
	saturn: 'Sa',
	uranus: 'Ur',
	neptune: 'Ne',
	pluto: 'Pl',
	rahu: 'Ra',
	ketu: 'Ke',
	'north node': 'Ra',
	'true node': 'Ra',
	'mean node': 'Ra',
	'south node': 'Ke',
	chiron: 'Ch',
	lilith: 'Li'
};
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);
const num = (value) => Number(Number(value).toFixed(2));
const points = (poly) => poly.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');

function abbreviation({ name, glyph }) {
	const key = String(name ?? '')
		.trim()
		.toLowerCase();
	if (Object.hasOwn(ABBR, key)) return ABBR[key];
	const latin = key.replace(/[^a-z]/g, '').slice(0, 2);
	return latin ? latin[0].toUpperCase() + latin.slice(1) : String(glyph ?? '?');
}

function label(x, y, size, fill, content, extra = '') {
	return `<text x="${num(x)}" y="${num(y)}" font-size="${num(size)}" fill="${esc(fill)}" ${extra}>${content}</text>`;
}

function planetStack(bodies, [cx, cy], shape, selected, theme, labelRows) {
	if (!bodies.length) return '';
	const { perRow, fontSize } = labelRows(bodies.length, shape);
	const columns = Math.max(1, Math.floor(perRow) || 1);
	const rows = Math.ceil(bodies.length / columns);
	const stepX = fontSize * 2;
	const stepY = fontSize * 1.25;
	return bodies
		.map((body, index) => {
			const row = Math.floor(index / columns);
			const inRow = Math.min(columns, bodies.length - row * columns);
			const x = cx + ((index % columns) - (inRow - 1) / 2) * stepX;
			const y = cy + (row - (rows - 1) / 2) * stepY;
			const chosen = body.i === selected;
			const pill = chosen
				? `<rect x="${num(x - stepX / 2 + 0.5)}" y="${num(y - stepY / 2)}" width="${num(stepX - 1)}" height="${num(stepY)}" rx="3" fill="${esc(theme.metal)}" fill-opacity="0.2" stroke="${esc(theme.metal)}" stroke-width="1"/>`
				: '';
			const retro = body.retro
				? `<tspan font-size="${num(fontSize * 0.62)}" dy="${num(-fontSize * 0.3)}">R</tspan>`
				: '';
			return (
				pill +
				label(
					x,
					y + fontSize * 0.35,
					fontSize,
					body.color || theme.ink,
					esc(abbreviation(body)) + retro,
					`text-anchor="middle" font-weight="${chosen ? 800 : 600}" data-planet27="${esc(body.i)}"`
				)
			);
		})
		.join('');
}

function southCentre(division, rising, theme) {
	const { ink, metal, line } = theme;
	const middle = 'text-anchor="middle"';
	return `<g data-centre27="" pointer-events="none">
<polygon points="150,80 220,150 150,220 80,150" fill="${esc(metal)}" fill-opacity="0.05" stroke="${esc(metal)}" stroke-width="1"/>
<polygon points="150,88 212,150 150,212 88,150" fill="none" stroke="${esc(line)}" stroke-width="0.7"/>
${label(150, 119, 7, metal, division === 'D1' ? 'RASHI' : 'NAVAMSA', `${middle} letter-spacing="1"`)}
${label(150, 143, 23, ink, division, `${middle} font-family="${SERIF}"`)}
${label(150, 163, 11, ink, rising === null ? 'Rising' : esc(rising), `${middle} font-weight="600"`)}
${label(150, 175, 7.5, metal, rising === null ? 'unknown' : 'rising', middle)}
</g>`;
}

export function square27({
	north,
	lagna = null,
	division,
	signs,
	planets = [],
	selected = null,
	activeSign = -1,
	theme,
	core
}) {
	const validLagna = Number.isInteger(lagna) && lagna >= 0 && lagna < 12;
	if (north && !validLagna) throw new RangeError('A north chart needs a lagna from 0 to 11');
	if (lagna !== null && !validLagna) throw new RangeError('Lagna must be null or 0 to 11');
	if (division !== 'D1' && division !== 'D9') throw new RangeError('Division must be D1 or D9');
	const { metal, bg, line } = theme;
	let activePoly = null;

	const cells = Array.from({ length: 12 }, (_, index) => {
		const sign = north ? (lagna + index) % 12 : index;
		const isLagna = sign === lagna;
		const active = sign === activeSign;
		const bodies = planets.filter((body) => body.sign === sign);
		let poly, centre, shape, heading;
		if (north) {
			const house = core.NORTH_HOUSES[index];
			const [nx, ny] = house.number;
			({ poly, centre, shape } = house);
			heading = label(nx, ny + 3, 9, metal, sign + 1, 'text-anchor="middle" font-weight="600"');
			// Opposite the sign number, so the two marks never share a spot.
			if (isLagna)
				heading += label(
					2 * centre[0] - nx,
					2 * centre[1] - ny + 3,
					8,
					metal,
					'AC',
					'text-anchor="middle" font-weight="800"'
				);
		} else {
			const [x, y] = core.SOUTH_CELLS[sign].map((cell) => cell * 75);
			poly = [
				[x, y],
				[x + 75, y],
				[x + 75, y + 75],
				[x, y + 75]
			];
			centre = [x + 37.5, y + 44];
			shape = 'corner';
			heading = label(x + 7, y + 14, 8.5, metal, esc(String(signs[sign]).slice(0, 3)), 'font-weight="600"');
			if (isLagna) heading += label(x + 68, y + 14, 8, metal, 'AC', 'text-anchor="end" font-weight="800"');
		}
		if (active) activePoly = poly;
		const house = lagna === null ? '' : `, house ${((sign - lagna + 12) % 12) + 1}`;
		const names = bodies.map(
			(body) => `${body.name}${body.retro ? ' retrograde' : ''}${body.i === selected ? ' (selected)' : ''}`
		);
		const aria = `${signs[sign]}${house}${isLagna ? ', ascendant' : ''}: ${names.join(', ') || 'no planets'}`;
		return `<g data-sign27="${sign}" role="button" tabindex="0" aria-label="${esc(aria)}" aria-pressed="${active}" cursor="pointer">
<polygon points="${points(poly)}" fill="${esc(metal)}" fill-opacity="${active ? 0.2 : isLagna ? 0.1 : 0}" stroke="${esc(line)}" stroke-width="1" stroke-linejoin="round"/>
${heading}${planetStack(bodies, centre, shape, selected, theme, core.labelRows)}</g>`;
	}).join('\n');

	// Drawn last, so neighbouring cells cannot cover the highlight.
	const outline = activePoly
		? `<polygon data-active27="" points="${points(activePoly)}" fill="none" stroke="${esc(metal)}" stroke-width="2.5" stroke-linejoin="round" pointer-events="none"/>`
		: '';
	const title = `${north ? 'North' : 'South'} Indian ${division} chart`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300" style="display:block;width:100%;height:auto" role="group" aria-label="${title}" font-family="${FONT}">
<rect width="300" height="300" fill="${esc(bg)}"/>
${cells}
${north ? '' : southCentre(division, lagna === null ? null : signs[lagna], theme)}
<rect x="1" y="1" width="298" height="298" fill="none" stroke="${esc(metal)}" stroke-width="1.5" pointer-events="none"/>
${outline}
</svg>`;
}

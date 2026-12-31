// report18.mjs
const W = 2200,
	MARGIN = 100,
	GAP = 60,
	HEADER = 280,
	FOOTER = 130,
	PAD = 44;
const TITLE_LH = 56,
	CAPTION_LH = 40,
	ROW_LH = 44,
	INDENT = 30;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const THEMES = {
	dark: { page: '#0b1530', panel: '#111e40', ink: '#f6efdc', soft: '#b9c0d4', gold: '#d9b66a', rule: '#34436b' },
	light: { page: '#faf5e9', panel: '#fffdf6', ink: '#14213f', soft: '#56607a', gold: '#8f6a1f', rule: '#dccfae' }
};

/** Tile rectangles and page size for 1-4 tiles; the third of three spans the full width. */
export function grid18(count) {
	if (!Number.isInteger(count) || count < 1 || count > 4) throw new RangeError('report18 needs 1 to 4 items');
	const full = W - 2 * MARGIN,
		half = (full - GAP) / 2,
		h = count === 1 ? 1640 : 1240;
	const tiles = Array.from({ length: count }, (_, i) => ({
		x: MARGIN + (i % 2) * (half + GAP),
		y: HEADER + Math.floor(i / 2) * (h + GAP),
		w: count === 1 || (count === 3 && i === 2) ? full : half,
		h
	}));
	return { width: W, height: tiles[count - 1].y + h + FOOTER, tiles };
}

/** Splits a tile into title, body and caption boxes that never overlap. */
export function tileLayout18(tile, titleLines, captionLines) {
	const x = tile.x + PAD,
		w = tile.w - 2 * PAD,
		end = tile.y + tile.h - PAD;
	const title = { x, y: tile.y + PAD + 44, w, h: titleLines * TITLE_LH };
	const caption = { x, y: end - captionLines * CAPTION_LH, w, h: captionLines * CAPTION_LH };
	const y = title.y + title.h + 48;
	return { title, caption, body: { x, y, w, h: (captionLines ? caption.y - 48 : end) - y } };
}

/** Centres a source in a box at its own aspect; never enlarges it, so charts stay sharp. */
export function contain18(sw, sh, box) {
	if (!(sw > 0 && sh > 0)) return null;
	const scale = Math.min(1, box.w / sw, box.h / sh);
	const w = Math.max(1, Math.round(sw * scale)),
		h = Math.max(1, Math.round(sh * scale));
	return { x: Math.round(box.x + (box.w - w) / 2), y: Math.round(box.y + (box.h - h) / 2), w, h };
}

/** Word wrap that breaks overlong words and adds an ellipsis when lines are dropped. */
export function wrap18(text, width, measure, max = Infinity) {
	const lines = [];
	let line = '';
	for (const word of String(text ?? '')
		.trim()
		.split(/\s+/)) {
		const next = line ? `${line} ${word}` : word;
		if (measure(next) <= width) {
			line = next;
			continue;
		}
		if (line) lines.push(line);
		line = '';
		for (const ch of word) {
			if (line && measure(line + ch) > width) {
				lines.push(line);
				line = '';
			}
			line += ch;
		}
	}
	lines.push(line);
	if (lines.length <= max) return lines;
	const kept = lines.slice(0, max),
		last = Array.from(kept[max - 1]);
	while (last.length && measure(`${last.join('')}…`) > width) last.pop();
	kept[max - 1] = `${last.join('').trimEnd()}…`;
	return kept;
}

/** Wraps rows and keeps what fits, reserving the last slot for the truncation notice. */
export function planRows18(rows, width, height, lineHeight, measure) {
	const all = rows.flatMap((row) => wrap18(row, width, measure).map((text, i) => ({ text, first: i === 0 })));
	const capacity = Math.max(1, Math.floor(height / lineHeight));
	const lines = all.length > capacity ? all.slice(0, capacity - 1) : all;
	return { lines, hidden: all.length - lines.length };
}

function rule(ctx, x, y, w, color) {
	ctx.fillStyle = color;
	ctx.fillRect(x, y, w, 2);
}

function brand(ctx, x, y, theme) {
	ctx.save();
	ctx.translate(x, y);
	ctx.strokeStyle = ctx.fillStyle = theme.gold;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.arc(0, 0, 44, 0, Math.PI * 2);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(0, -32);
	for (const [px, py] of [
		[32, 0],
		[0, 32],
		[-32, 0],
		[0, -32]
	])
		ctx.quadraticCurveTo(0, 0, px, py);
	ctx.fill();
	ctx.rotate(-0.5);
	ctx.beginPath();
	ctx.ellipse(0, 0, 64, 20, 0, 0, Math.PI * 2);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(64, 0, 8, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

export function report18(items, { dark = false, document } = {}) {
	const { width, height, tiles } = grid18(Array.isArray(items) ? items.length : 0);
	for (const { canvas: chart, rows } of items) {
		if (chart ? rows?.length : !Array.isArray(rows)) throw new TypeError('Each item needs either a canvas or rows');
	}
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Canvas 2D is unavailable');
	const theme = dark ? THEMES.dark : THEMES.light;
	const measure = (text) => ctx.measureText(text).width;
	const put = (text, x, y, font, color, align = 'left') => {
		ctx.font = font;
		ctx.fillStyle = color;
		ctx.textAlign = align;
		ctx.fillText(text, x, y);
	};
	ctx.textBaseline = 'alphabetic';
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';
	ctx.fillStyle = theme.page;
	ctx.fillRect(0, 0, width, height);
	brand(ctx, MARGIN + 66, 130, theme);
	put('NatalView', MARGIN + 160, 158, `84px ${SERIF}`, theme.ink);
	put(
		items.length === 1 ? '1 view' : `${items.length} views`,
		width - MARGIN,
		154,
		`30px ${SANS}`,
		theme.soft,
		'right'
	);
	rule(ctx, MARGIN, 226, width - 2 * MARGIN, theme.gold);

	items.forEach((item, i) => {
		const tile = tiles[i],
			inner = tile.w - 2 * PAD;
		const titleFont = `44px ${SERIF}`,
			captionFont = `28px ${SANS}`,
			rowFont = `28px ${SANS}`;
		ctx.font = titleFont;
		const title = wrap18(item.title?.trim() || 'Untitled', inner, measure, 2);
		ctx.font = captionFont;
		const caption = item.caption?.trim() ? wrap18(item.caption, inner, measure, 3) : [];
		const box = tileLayout18(tile, title.length, caption.length),
			{ body } = box;
		ctx.fillStyle = theme.panel;
		ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
		ctx.strokeStyle = theme.rule;
		ctx.lineWidth = 2;
		ctx.strokeRect(tile.x + 1, tile.y + 1, tile.w - 2, tile.h - 2);
		put(String(i + 1).padStart(2, '0'), body.x, tile.y + PAD + 24, `24px ${SANS}`, theme.gold);
		title.forEach((t, n) => put(t, body.x, box.title.y + n * TITLE_LH + 42, titleFont, theme.ink));
		rule(ctx, body.x, box.title.y + box.title.h + 20, inner, theme.rule);
		if (caption.length) rule(ctx, body.x, box.caption.y - 24, inner, theme.rule);
		caption.forEach((t, n) => put(t, body.x, box.caption.y + n * CAPTION_LH + 30, captionFont, theme.soft));
		if (item.canvas) {
			const fit = contain18(item.canvas.width, item.canvas.height, body);
			if (fit) ctx.drawImage(item.canvas, fit.x, fit.y, fit.w, fit.h);
			else put('Chart unavailable', body.x, body.y + 32, rowFont, theme.soft);
			return;
		}
		ctx.font = rowFont;
		const plan = planRows18(item.rows.length ? item.rows : ['No entries'], inner - INDENT, body.h, ROW_LH, measure);
		plan.lines.forEach(({ text, first }, n) => {
			const y = body.y + n * ROW_LH;
			if (first && text) {
				ctx.fillStyle = theme.gold;
				ctx.fillRect(body.x, y + 18, 8, 8);
			}
			put(text, body.x + INDENT, y + 32, rowFont, theme.ink);
		});
		if (plan.hidden)
			put(
				`+ ${plan.hidden} more ${plan.hidden === 1 ? 'line' : 'lines'} not shown`,
				body.x + INDENT,
				body.y + plan.lines.length * ROW_LH + 32,
				`italic ${rowFont}`,
				theme.gold
			);
	});
	return canvas;
}

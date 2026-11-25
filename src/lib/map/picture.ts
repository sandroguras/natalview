/**
 * The map as a picture to download or share: the map as on screen under a title, the best places under it, the
 * site's address at the foot. Two formats, as the charts have: tall (4:5) and square for Instagram.
 */
export interface MapPicture {
	/** The theme: "Love". */
	theme: string;
	/** Under it: "Places that suit you" (or, for two, "Places for you two"). */
	title: string;
	/** Over the title, in small capitals: "Astrocartography". */
	brand: string;
	/** The best places, one line each: "Russia: Oryol, Moscow, Tula". */
	places: string[];
	/** Who is who on a map for two: "¹ Leo · ² Anna". */
	legend?: string;
	dark: boolean;
}

const COLORS = {
	dark: { bg: '#0c0a12', bg2: '#15111d', ink: '#efe6d4', dim: '#a2967f', metal: '#cda85f', line: '#3a3145' },
	light: { bg: '#efe6d3', bg2: '#e7dcc5', ink: '#221a12', dim: '#6b5d49', metal: '#7c2d1a', line: '#c9b99a' }
};
const SERIF = "'Cormorant Garamond', Georgia, serif";
const SANS = "'Instrument Sans', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
	c.beginPath();
	c.moveTo(x + r, y);
	c.arcTo(x + w, y, x + w, y + h, r);
	c.arcTo(x + w, y + h, x, y + h, r);
	c.arcTo(x, y + h, x, y, r);
	c.arcTo(x, y, x + w, y, r);
	c.closePath();
}

/** Text cut to a width, with an ellipsis. */
function fit(c: CanvasRenderingContext2D, text: string, width: number): string {
	if (c.measureText(text).width <= width) return text;
	let t = text;
	while (t.length > 1 && c.measureText(`${t}…`).width > width) t = t.slice(0, -1);
	return `${t.trimEnd()}…`;
}

function draw(snap: HTMLCanvasElement, p: MapPicture, w: number, h: number, rows: number): HTMLCanvasElement {
	const k = p.dark ? COLORS.dark : COLORS.light;
	const out = document.createElement('canvas');
	out.width = w;
	out.height = h;
	const c = out.getContext('2d')!;
	const bg = c.createLinearGradient(0, 0, w, h);
	bg.addColorStop(0, k.bg);
	bg.addColorStop(1, k.bg2);
	c.fillStyle = bg;
	c.fillRect(0, 0, w, h);
	const pad = 64;
	c.textBaseline = 'alphabetic';
	// The site's name, and what the picture is.
	c.fillStyle = k.ink;
	c.font = `400 40px ${SERIF}`;
	c.fillText('Natal', pad, pad + 32);
	const nw = c.measureText('Natal').width;
	c.fillStyle = k.metal;
	c.font = `italic 400 40px ${SERIF}`;
	c.fillText('View', pad + nw, pad + 32);
	c.font = `600 17px ${SANS}`;
	c.textAlign = 'right';
	c.fillText(p.brand.toUpperCase().split('').join(' '), w - pad, pad + 26);
	c.textAlign = 'left';
	c.fillStyle = k.ink;
	c.font = `500 58px ${SERIF}`;
	c.fillText(fit(c, p.theme, w - pad * 2), pad, pad + 118);
	c.fillStyle = k.dim;
	c.font = `400 24px ${SANS}`;
	c.fillText(fit(c, p.legend ? `${p.title} · ${p.legend}` : p.title, w - pad * 2), pad, pad + 158);
	// The map, filling its frame (cut at the sides or top and bottom as needed).
	const top = pad + 190, listH = rows * 40 + (rows ? 28 : 0), bottom = h - pad - 40 - listH;
	const fw = w - pad * 2, fh = bottom - top;
	const s = Math.max(fw / snap.width, fh / snap.height);
	const sw = fw / s, sh = fh / s;
	c.save();
	roundRect(c, pad, top, fw, fh, 22);
	c.clip();
	c.drawImage(snap, (snap.width - sw) / 2, (snap.height - sh) / 2, sw, sh, pad, top, fw, fh);
	c.restore();
	roundRect(c, pad, top, fw, fh, 22);
	c.strokeStyle = k.line;
	c.lineWidth = 2;
	c.stroke();
	// The best places.
	c.font = `500 26px ${SANS}`;
	p.places.slice(0, rows).forEach((line, i) => {
		const y = bottom + 50 + i * 40;
		c.fillStyle = k.metal;
		c.fillText(`${i + 1}`, pad, y);
		c.fillStyle = k.ink;
		c.fillText(fit(c, line, fw - 40), pad + 36, y);
	});
	c.fillStyle = k.metal;
	c.font = `500 22px ${SANS}`;
	c.textAlign = 'right';
	c.fillText('natalview.com', w - pad, h - pad + 8);
	return out;
}

const png = (canvas: HTMLCanvasElement) =>
	new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('map picture'))), 'image/png'));

/** Both formats, as PNG. */
export async function buildMapPictures(snap: HTMLCanvasElement, p: MapPicture): Promise<{ tall: Blob; instagram: Blob }> {
	// The site's fonts are on the page already; wait for them so the canvas draws with them.
	await Promise.all([`400 40px ${SERIF}`, `italic 400 40px ${SERIF}`, `500 58px ${SERIF}`, `400 24px ${SANS}`, `500 26px ${SANS}`, `600 17px ${SANS}`].map((f) => document.fonts.load(f))).catch(() => {});
	const [tall, instagram] = await Promise.all([png(draw(snap, p, 1080, 1350, 3)), png(draw(snap, p, 1080, 1080, 2))]);
	return { tall, instagram };
}

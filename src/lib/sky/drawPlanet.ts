import type { PlanetKind } from './starfield';

/** Light comes from the upper left, like a lamp over an engraving. */
const LIGHT: [number, number] = [-0.62, -0.5];

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, tilt: number, front: boolean) {
	ctx.beginPath();
	// Front half is the lower arc of the tilted ellipse.
	ctx.ellipse(x, y, rx, ry, tilt, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
	ctx.stroke();
}

function hatchShadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
	ctx.save();
	// Shadow = the disc minus a lit disc shifted toward the light: clip to the planet, then cut the lit part out.
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.clip();
	ctx.beginPath();
	ctx.rect(x - 2 * r, y - 2 * r, 4 * r, 4 * r);
	ctx.arc(x + LIGHT[0] * r * 0.55, y + LIGHT[1] * r * 0.55, r * 1.05, 0, Math.PI * 2);
	ctx.clip('evenodd');
	const step = Math.max(2.2, r / 9);
	ctx.lineWidth = Math.max(0.5, r / 90);
	ctx.beginPath();
	for (let d = -2 * r; d <= 2 * r; d += step) {
		ctx.moveTo(x + d - r, y - r);
		ctx.lineTo(x + d + r, y + r);
	}
	ctx.stroke();
	ctx.restore();
}

function bands(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, at: number[]) {
	ctx.beginPath();
	for (const k of at) {
		const yy = y + k * r;
		const half = Math.sqrt(Math.max(0, r * r - (k * r) ** 2));
		ctx.moveTo(x - half, yy);
		ctx.quadraticCurveTo(x, yy + r * 0.06, x + half, yy);
	}
	ctx.stroke();
}

function craters(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spots: [number, number, number][]) {
	ctx.beginPath();
	for (const [dx, dy, s] of spots) {
		ctx.moveTo(x + dx * r + s * r, y + dy * r);
		ctx.arc(x + dx * r, y + dy * r, s * r, 0, Math.PI * 2);
	}
	ctx.stroke();
}

/** Draws a planet as a line engraving in `ink` over a disc of `paper`, so it hides the stars behind it. */
export function drawPlanet(
	ctx: CanvasRenderingContext2D,
	kind: PlanetKind,
	x: number,
	y: number,
	r: number,
	ink: string,
	paper: string,
	alpha: number
): void {
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.strokeStyle = ink;
	ctx.lineCap = 'round';
	const line = Math.max(0.7, r / 60);

	const ringed = kind === 'saturn' || kind === 'uranus';
	const tilt = kind === 'saturn' ? -0.38 : 1.35;
	const rx = r * (kind === 'saturn' ? 2.15 : 1.6);
	const ry = r * (kind === 'saturn' ? 0.5 : 0.28);
	if (ringed) {
		ctx.lineWidth = line;
		ring(ctx, x, y, rx, ry, tilt, false);
		if (kind === 'saturn') ring(ctx, x, y, rx * 0.82, ry * 0.82, tilt, false);
	}

	// Opaque disc in the page colour hides the stars and the back of the ring.
	ctx.globalAlpha = 1;
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.fillStyle = paper;
	ctx.fill();
	ctx.globalAlpha = alpha;

	ctx.save();
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.clip();
	ctx.lineWidth = line * 0.8;
	ctx.globalAlpha = alpha * 0.75;
	if (kind === 'jupiter') {
		bands(ctx, x, y, r, [-0.62, -0.38, -0.12, 0.18, 0.42, 0.66]);
		ctx.beginPath();
		ctx.ellipse(x + r * 0.32, y + r * 0.3, r * 0.17, r * 0.09, 0, 0, Math.PI * 2);
		ctx.stroke();
	} else if (kind === 'saturn') bands(ctx, x, y, r, [-0.5, -0.2, 0.25, 0.55]);
	else if (kind === 'neptune') {
		bands(ctx, x, y, r, [-0.35, 0.4]);
		ctx.beginPath();
		ctx.ellipse(x - r * 0.25, y - r * 0.05, r * 0.15, r * 0.08, -0.2, 0, Math.PI * 2);
		ctx.stroke();
	} else if (kind === 'uranus') bands(ctx, x, y, r, [-0.15, 0.2]);
	else if (kind === 'mars') craters(ctx, x, y, r, [[-0.3, -0.2, 0.12], [0.25, 0.3, 0.09], [0.1, -0.45, 0.07], [-0.05, 0.55, 0.06]]);
	else if (kind === 'mercury') craters(ctx, x, y, r, [[-0.35, -0.1, 0.1], [0.2, -0.35, 0.08], [0.3, 0.25, 0.12], [-0.15, 0.45, 0.07], [0.45, -0.05, 0.05]]);
	else if (kind === 'venus') bands(ctx, x, y, r, [-0.4, -0.05, 0.3]);
	ctx.restore();

	ctx.globalAlpha = alpha * 0.9;
	hatchShadow(ctx, x, y, r);

	ctx.globalAlpha = alpha;
	ctx.lineWidth = line * 1.3;
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.stroke();

	if (ringed) {
		ctx.lineWidth = line;
		ring(ctx, x, y, rx, ry, tilt, true);
		if (kind === 'saturn') ring(ctx, x, y, rx * 0.82, ry * 0.82, tilt, true);
	}
	ctx.restore();
}

/** `color` at zero alpha. The canvas normalises any CSS colour to `#rrggbb` (or `rgba(…)` if not opaque). */
function clearOf(ctx: CanvasRenderingContext2D, color: string): string {
	ctx.fillStyle = color;
	const c = String(ctx.fillStyle);
	const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c);
	if (hex) return `rgba(${parseInt(hex[1], 16)}, ${parseInt(hex[2], 16)}, ${parseInt(hex[3], 16)}, 0)`;
	return c.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, 'rgba($1,$2,$3, 0)');
}

const SYMBOL_FONT = "'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', 'DejaVu Sans', serif";

/**
 * The planet's astrological glyph in the middle of its disc, so a passing planet reads as that planet and not as
 * a plain circle. A soft patch of `paper` under it clears the bands and hatching. Skipped while the planet is too
 * small for the glyph to read.
 */
export function drawPlanetGlyph(
	ctx: CanvasRenderingContext2D,
	glyph: string,
	x: number,
	y: number,
	r: number,
	ink: string,
	paper: string,
	alpha: number
): void {
	if (r < 7) return;
	ctx.save();
	const patch = ctx.createRadialGradient(x, y, 0, x, y, r * 0.72);
	patch.addColorStop(0, paper);
	patch.addColorStop(0.7, paper);
	// Fade to the paper colour itself at zero alpha: plain 'transparent' is transparent black and leaves a grey rim.
	patch.addColorStop(1, clearOf(ctx, paper));
	ctx.globalAlpha = Math.min(1, alpha * 2.2);
	ctx.fillStyle = patch;
	ctx.beginPath();
	ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
	ctx.fill();
	ctx.globalAlpha = alpha;
	ctx.fillStyle = ink;
	ctx.font = `${Math.round(r * 0.95)}px ${SYMBOL_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(glyph, x, y + r * 0.04);
	ctx.restore();
}

// The map's view: which part of the world shows, and how screen points map to it.
//
// The map is drawn in degrees: x = longitude, y = −latitude, from MAP_TOP (north) to MAP_BOTTOM (south). The world
// is drawn three times side by side (x − 360, x, x + 360), so the view can pan across the 180° meridian without an
// edge; its centre's x is kept within −180…180.

import type { GeoPoint, MapLine } from '$lib/astro/lines';

/** The map's northern and southern edges, as y (−latitude). */
export const MAP_TOP = -78;
export const MAP_BOTTOM = 60;
export const MAP_HEIGHT = MAP_BOTTOM - MAP_TOP;
/** Zoom: 1 shows the map's whole height; at most this many times closer. */
export const MAX_ZOOM = 16;

export interface View {
	/** The centre, in map units (x = longitude, y = −latitude). */
	cx: number;
	cy: number;
	/** 1 fits the map's height in the box. */
	zoom: number;
}

export interface Box {
	width: number;
	height: number;
}

const wrap = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;

/** Screen pixels per map unit. On a box wider than the whole world at zoom 1, the world's width fits instead. */
export function scale(view: View, box: Box): number {
	const fitHeight = box.height / MAP_HEIGHT;
	const fitWidth = box.width / 360;
	return Math.max(fitHeight, fitWidth) * view.zoom;
}

/** A view kept inside the map: zoom within its range, never showing past the north or south edge. */
export function clampView(view: View, box: Box): View {
	const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom));
	const k = scale({ ...view, zoom }, box);
	const half = box.height / k / 2;
	const cy = half * 2 >= MAP_HEIGHT ? MAP_TOP + MAP_HEIGHT / 2 : Math.min(MAP_BOTTOM - half, Math.max(MAP_TOP + half, view.cy));
	return { cx: wrap(view.cx), cy, zoom };
}

/** The whole map's height, centred on a longitude. */
export const worldView = (lon = 0): View => ({ cx: wrap(lon), cy: MAP_TOP + MAP_HEIGHT / 2, zoom: 1 });

/** The SVG viewBox for a view. */
export function viewBox(view: View, box: Box): string {
	const k = scale(view, box);
	const w = box.width / k;
	const h = box.height / k;
	return `${view.cx - w / 2} ${view.cy - h / 2} ${w} ${h}`;
}

/** The map point under a screen point (pixels from the box's top left). */
export function toMap(view: View, box: Box, px: number, py: number): { x: number; y: number } {
	const k = scale(view, box);
	return { x: view.cx + (px - box.width / 2) / k, y: view.cy + (py - box.height / 2) / k };
}

/** Zooms by `factor` keeping the map point under the screen point (px, py) where it is. */
export function zoomAt(view: View, box: Box, factor: number, px: number, py: number): View {
	const before = toMap(view, box, px, py);
	const zoomed = clampView({ ...view, zoom: view.zoom * factor }, box);
	const k = scale(zoomed, box);
	return clampView({ zoom: zoomed.zoom, cx: before.x - (px - box.width / 2) / k, cy: before.y - (py - box.height / 2) / k }, box);
}

/** Moves the view by a drag of (dx, dy) screen pixels. */
export function panBy(view: View, box: Box, dx: number, dy: number): View {
	const k = scale(view, box);
	return clampView({ ...view, cx: view.cx - dx / k, cy: view.cy - dy / k }, box);
}

/** The view centred on a place, at least `zoom` close. */
export function viewOn(p: GeoPoint, box: Box, zoom: number): View {
	return clampView({ cx: p.lon, cy: -p.lat, zoom }, box);
}

/** Distance from (x, y) to the segment a–b, all in map units. */
function segmentDistance(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
	const dx = bx - ax;
	const dy = by - ay;
	const len2 = dx * dx + dy * dy;
	const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
	return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
}

/**
 * The line nearest to a map point, if one is within `maxUnits` (map units) of it; `lines` are the ones shown. The
 * point's longitude is tried on all three copies of the world.
 */
export function nearestLine(lines: MapLine[], x: number, y: number, maxUnits: number): MapLine | null {
	let best: MapLine | null = null;
	let bestD = maxUnits;
	const xs = [wrap(x), wrap(x) - 360, wrap(x) + 360];
	for (const line of lines) {
		for (const run of line.runs) {
			for (let i = 1; i < run.length; i++) {
				const a = run[i - 1];
				const b = run[i];
				for (const px of xs) {
					// A quick box check before the exact distance.
					if (px < Math.min(a.lon, b.lon) - bestD || px > Math.max(a.lon, b.lon) + bestD) continue;
					const d = segmentDistance(px, y, a.lon, -a.lat, b.lon, -b.lat);
					if (d < bestD) {
						bestD = d;
						best = line;
					}
				}
			}
		}
	}
	return best;
}

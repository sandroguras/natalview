import type { ExpressionSpecification, Map as MLMap, StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { LineKind, MapLine, MapPlanet } from '$lib/astro/lines';
import { lineId, lineKey, type LineId } from './places';
import { GROUPS, T } from './timeline';

/**
 * The astrocartography map: MapLibre draws the world (from our own basemap file, read with range requests, so no map
 * service sees anything), the soft glow on fitting countries, the lines (traced by a laser through a line gradient)
 * and the picked city's outline. A canvas over it draws what lives in screen pixels: the laser's tip, the stars at
 * fitting cities, sparks along the lines, and the line labels, placed clear of each other, the stars, the other lines
 * and the map's own place names. The motion follows the wheel's (timeline.ts).
 */

export type Projection = 'mercator' | 'globe';
export interface ThemeStar {
	id: number;
	name: string;
	code: string;
	lat: number;
	lon: number;
	score: number;
	/** When it ignites, ms after `show` (its row in the table lands then). */
	born: number;
}
export interface ThemeCountry {
	code: string;
	/** 0…1: how well it suits, against the best. */
	strength: number;
	born: number;
}
export interface ThemeShow {
	keys: LineId[];
	stars: ThemeStar[];
	countries: ThemeCountry[];
	/** The world view's centre longitude. */
	lon: number;
}
export interface PickShow {
	/** A ranked city's id (its star flares), or null for a place that was looked up. */
	id: number | null;
	name: string;
	/** Its country, kept softly lit. */
	code: string | null;
	lat: number;
	lon: number;
	/** The lines drawn for it. */
	lit: LineId[];
	/** Each line's distance from it in km, as the panel says it: a dotted line shows it from 20 to 700 km. */
	dist?: Partial<Record<LineId, number>>;
	/** Its outline as [lon, lat], closed; null draws a small circle. */
	outline: [number, number][] | null;
}
export interface EngineOptions {
	/** A tap on a star (the city's id) or on a lit country (its code). */
	onPick: (code: string, id?: number) => void;
	glyph: (planet: MapPlanet) => string;
	short: (kind: LineKind) => string;
	/** A distance as written in the page's language ("120 km"). */
	km?: (km: number) => string;
	reduced: boolean;
	/** Where the basemap and its glyphs are served. */
	data?: string;
	/** The page's language: the basemap's place names in it where it has them. */
	locale?: string;
	/** The names of the map and its own buttons, in the page's language. */
	controls: { map: string; zoomIn: string; zoomOut: string; credit: string };
	projection?: Projection;
}
export interface Engine {
	setLines(lines: MapLine[], second?: MapLine[]): void;
	show(t: ThemeShow): void;
	pick(p: PickShow): void;
	unpick(lon: number): void;
	/** No theme: the world, empty (the form's map). */
	clear(): void;
	setProjection(p: Projection): void;
	readonly projection: Projection;
	/** Settles once the first world is drawn (or the map is gone), so other big downloads can wait their turn. */
	readonly drawn: Promise<void>;
	/** The map as on screen (the world, the lines, the stars and labels), for a picture. */
	snapshot(): Promise<HTMLCanvasElement>;
	destroy(): void;
}

type LonLat = [number, number];
const R = Math.PI / 180;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeInOutSine = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2;
const mercY = (lat: number) =>
	Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * R) / 2)) / (2 * Math.PI);
const CLEAR = 'rgba(0,0,0,0)';
const trace = (color: string, f: number): ExpressionSpecification =>
	f >= 1
		? ['step', ['line-progress'], color, 0, color]
		: ['step', ['line-progress'], color, Math.max(1e-4, f), CLEAR];

/** A spline through the points (Catmull-Rom), `k` points per segment: curves stay round at city zoom. */
function smooth(p: LonLat[], k: number): LonLat[] {
	const out: LonLat[] = [p[0]];
	for (let i = 0; i < p.length - 1; i++) {
		const a = p[Math.max(0, i - 1)],
			b = p[i],
			c = p[i + 1],
			d = p[Math.min(p.length - 1, i + 2)];
		for (let j = 1; j <= k; j++) {
			const t = j / k,
				t2 = t * t,
				t3 = t2 * t;
			const at = (m: 0 | 1) =>
				0.5 *
				(2 * b[m] +
					(-a[m] + c[m]) * t +
					(2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 +
					(-a[m] + 3 * b[m] - 3 * c[m] + d[m]) * t3);
			out.push([at(0), at(1)]);
		}
	}
	return out;
}

/** A line as paths of [lon, lat], north to south, joined across the 180° meridian, dense enough for the globe. */
export function linePaths(l: MapLine): LonLat[][] {
	let runs = l.runs.map((r) => r.map((p): LonLat => [p.lon, p.lat]));
	if (runs[0][0][1] < runs.at(-1)!.at(-1)![1]) {
		runs = runs.reverse().map((r) => r.reverse());
	}
	const parts: LonLat[][] = [];
	for (const r of runs) {
		const prev = parts.at(-1);
		const end = prev?.at(-1);
		if (prev && end && Math.abs(Math.abs(end[0]) - 180) < 1e-6 && Math.abs(end[1] - r[0][1]) < 1e-6) {
			const shift = end[0] - r[0][0];
			prev.push(...r.slice(1).map(([x, y]): LonLat => [x + shift, y]));
		} else parts.push(r.slice());
	}
	return parts.map((p) => {
		if (p.length > 2) return smooth(p, 4);
		// A meridian: one point per degree, so the globe bends it.
		const [[x, y0], [, y1]] = p;
		const n = Math.ceil(Math.abs(y1 - y0));
		return Array.from({ length: n + 1 }, (_, i): LonLat => [x, y0 + ((y1 - y0) * i) / n]);
	});
}

/** Cumulative length along a path in Mercator units (what MapLibre's line-progress measures). */
function measure(path: LonLat[]): number[] {
	const d = [0];
	for (let i = 1; i < path.length; i++)
		d.push(d[i - 1] + Math.hypot((path[i][0] - path[i - 1][0]) / 360, mercY(path[i][1]) - mercY(path[i - 1][1])));
	return d;
}
function along(path: LonLat[], d: number[], f: number): LonLat {
	const target = f * d.at(-1)!;
	let i = 1;
	while (i < d.length - 1 && d[i] < target) i++;
	const t = (target - d[i - 1]) / (d[i] - d[i - 1] || 1);
	return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t];
}

/** The basemap's colours in the site's two themes. */
const PALETTE = {
	dark: {
		space: '#060509',
		sea: '#13101f',
		land: '#26213a',
		border: '#4a4260',
		state: '#332d46',
		river: '#181525',
		label: '#a59ab8',
		halo: '#13101f',
		fit: '#cda85f',
		atmo: '#2a2440'
	},
	light: {
		space: '#e4d8bf',
		sea: '#f6f0e3',
		land: '#ddd0b6',
		border: '#bba98a',
		state: '#cfc0a2',
		river: '#ebe2cf',
		label: '#5d503d',
		halo: '#f6f0e3',
		fit: '#b0761f',
		atmo: '#efe4cf'
	}
};
type Palette = (typeof PALETTE)['dark'];
const PLACES: ExpressionSpecification = ['<=', ['get', 'rank'], ['step', ['zoom'], 1, 4, 3, 5, 5, 6, 7, 7, 9]];
const placeSize = (scale: number): ExpressionSpecification => [
	'interpolate',
	['linear'],
	['zoom'],
	3.5,
	10 * scale,
	9,
	13 * scale
];
const skyOf = (c: Palette) => ({
	'sky-color': c.space,
	'horizon-color': c.atmo,
	'fog-color': c.atmo,
	'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 4, 0.6, 6, 0] as ExpressionSpecification
});

/** Who made the map's data. */
const CREDIT = '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>';

function baseStyle(c: Palette, data: string, projection: Projection, locale: string): StyleSpecification {
	return {
		version: 8,
		glyphs: `${data}fonts/{fontstack}/{range}.pbf`,
		projection: { type: projection },
		sky: skyOf(c),
		sources: {
			base: {
				type: 'vector',
				url: `pmtiles://${data}basemap.pmtiles`,
				promoteId: { countries: 'code' },
				attribution: CREDIT
			},
			world: {
				type: 'geojson',
				data: {
					type: 'Feature',
					properties: {},
					geometry: {
						type: 'Polygon',
						coordinates: [
							[
								[-180, -86],
								[180, -86],
								[180, 86],
								[-180, 86],
								[-180, -86]
							]
						]
					}
				}
			}
		},
		layers: [
			{ id: 'space', type: 'background', paint: { 'background-color': c.space } },
			{ id: 'sea', type: 'fill', source: 'world', paint: { 'fill-color': c.sea } },
			{ id: 'land', type: 'fill', source: 'base', 'source-layer': 'land', paint: { 'fill-color': c.land } },
			{ id: 'islands', type: 'fill', source: 'base', 'source-layer': 'islands', paint: { 'fill-color': c.land } },
			{
				id: 'countries',
				type: 'fill',
				source: 'base',
				'source-layer': 'countries',
				paint: { 'fill-color': c.fit, 'fill-opacity': ['coalesce', ['feature-state', 'glow'], 0] }
			},
			{ id: 'lakes', type: 'fill', source: 'base', 'source-layer': 'lakes', paint: { 'fill-color': c.sea } },
			{
				id: 'rivers',
				type: 'line',
				source: 'base',
				'source-layer': 'rivers',
				minzoom: 4,
				paint: { 'line-color': c.river, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.4, 9, 1.4] }
			},
			{
				id: 'states',
				type: 'line',
				source: 'base',
				'source-layer': 'states',
				minzoom: 4,
				paint: { 'line-color': c.state, 'line-width': 0.7, 'line-dasharray': [3, 2] }
			},
			{
				id: 'borders',
				type: 'line',
				source: 'base',
				'source-layer': 'borders',
				paint: { 'line-color': c.border, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 8, 1.3] }
			},
			{
				id: 'places',
				type: 'symbol',
				source: 'base',
				'source-layer': 'places',
				minzoom: 3.5,
				filter: PLACES,
				layout: {
					'symbol-sort-key': ['get', 'rank'],
					'text-field': ['coalesce', ['get', `name_${locale}`], ['get', 'name']],
					'text-font': ['Noto Sans Regular'],
					'text-size': placeSize(1),
					'text-padding': 4
				},
				paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.2 }
			}
		]
	};
}

interface Line {
	key: LineId;
	/** The second person's line (on a map for two): drawn as a double line, labelled ². */
	second: boolean;
	planet: MapPlanet;
	kind: LineKind;
	paths: LonLat[][];
	main: LonLat[];
	d: number[];
	color: string;
	/** In the theme: drawn at the world view. */
	inTheme: boolean;
	win: { start: number; dur: number };
	v: number;
	retrace: { start: number; dur: number; f0: number; f1: number } | null;
	drawn: number;
}
interface Star {
	c: ThemeStar;
	rest: boolean;
	sz: number;
	born: number;
	glint: number;
	tw: number;
	v: number;
}
interface Country {
	code: string;
	level: number;
	born: number;
	v: number;
	shown: number;
}
interface Box {
	c: [number, number];
	t: [number, number];
	n: [number, number];
	hw: number;
	hh: number;
}
interface Label extends Box {
	L: Line;
}
interface Spark {
	L: Line;
	born: number;
	life: number;
	speed: number;
	s0: number;
}

export async function createEngine(box: HTMLElement, opts: EngineOptions): Promise<Engine> {
	const [ml, { Protocol }] = await Promise.all([import('maplibre-gl'), import('pmtiles')]);
	ml.setWorkerUrl(workerUrl);
	// One worker reads the tiles: the basemap is small, and a second one would be a second download and more memory
	// on a phone. Only before the first map is made (a later engine finds the pool already there).
	try {
		if (ml.getWorkerCount() !== 1) ml.setWorkerCount(1);
	} catch {}
	const protocol = new Protocol();
	ml.addProtocol('pmtiles', protocol.tile);
	const data = new URL(opts.data ?? '/data/map/', location.href).href;
	const reduced = opts.reduced;
	let proj: Projection = opts.projection ?? 'mercator';
	const theme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
	let pal = PALETTE[theme()];

	const map: MLMap = new ml.Map({
		container: box,
		style: baseStyle(pal, data, proj, opts.locale ?? 'en'),
		center: [20, 25],
		zoom: 1,
		minZoom: -1,
		maxZoom: 13,
		attributionControl: false,
		locale: {
			'Map.Title': opts.controls.map,
			'NavigationControl.ZoomIn': opts.controls.zoomIn,
			'NavigationControl.ZoomOut': opts.controls.zoomOut,
			'AttributionControl.ToggleAttribution': opts.controls.credit
		},
		dragRotate: false,
		pitchWithRotate: false,
		touchPitch: false,
		renderWorldCopies: true
	});
	map.touchZoomRotate.disableRotation();
	map.keyboard.disableRotation();
	map.addControl(new ml.NavigationControl({ showCompass: false }), 'bottom-right');
	// The library greys "−" out by an exact comparison, which rounding misses on the globe and on a wide flat map.
	const zoomOut = box.querySelector<HTMLButtonElement>('.maplibregl-ctrl-zoom-out');
	map.on('zoom', () => {
		if (!zoomOut) return;
		zoomOut.disabled = map.getZoom() - map.getMinZoom(true) < 0.001;
		zoomOut.setAttribute('aria-disabled', String(zoomOut.disabled));
	});
	// The buttons hold a picked city where it stands on screen: its view takes in its lines too, so it is off the middle,
	// and two presses of "+" on the middle lost it. Zooming out past a region, it comes back to the middle.
	const cityOnScreen = (): [number, number] | undefined => {
		const q = picked && screen(picked.lon, picked.lat);
		return picked && q && q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H ? [picked.lon, picked.lat] : undefined;
	};
	const zoomBy =
		(step: 1 | -1): MLMap['zoomIn'] =>
		(options, data) => {
			const now = map.getZoom(),
				zoom = now + step;
			const city = step > 0 || now > 5 ? cityOnScreen() : undefined;
			// Not `around`: on the globe the library moves the city first and zooms after, so in one step (reduced motion)
			// the city was lost. The end view is worked out first instead.
			const view = city
				? map.calculateAnchoredCameraOptions({
						anchorLocation: city,
						anchorScreenPoint: map.project(city),
						zoom
					})
				: { zoom };
			return map.easeTo({ ...options, ...view }, data);
		};
	map.zoomIn = zoomBy(1);
	map.zoomOut = zoomBy(-1);
	// The credit starts folded. The library opens it once it has something to say: told here it says it at once, where
	// the map's source speaks up later, and then it stayed open. Folding by hand takes "open" away too, which screen
	// readers go by.
	map.addControl(new ml.AttributionControl({ compact: true, customAttribution: CREDIT }), 'bottom-left');
	const credit = box.querySelector('.maplibregl-ctrl-attrib');
	const foldCredit = () => {
		credit?.classList.remove('maplibregl-compact-show');
		credit?.removeAttribute('open');
	};
	map.on('drag', foldCredit);
	const controls = box.querySelector<HTMLElement>('.maplibregl-control-container');
	/**
	 * The map moves under a finger or the mouse only while it shows lines. Before that it is the empty form's picture,
	 * as the natal wheel is: a swipe or the mouse wheel over it scrolls the page instead of turning the globe, the
	 * cursor is not a hand, and there are no buttons on it.
	 */
	const interactive = (on: boolean) => {
		for (const h of [
			map.dragPan,
			map.scrollZoom,
			map.touchZoomRotate,
			map.doubleClickZoom,
			map.keyboard,
			map.boxZoom
		]) {
			if (on) h.enable();
			else h.disable();
		}
		map.getCanvasContainer().classList.toggle('maplibregl-interactive', on);
		map.getCanvas().tabIndex = on ? 0 : -1;
		if (controls) controls.hidden = !on;
		foldCredit();
	};
	interactive(false);
	const canvas = document.createElement('canvas');
	canvas.className = 'map-overlay';
	canvas.setAttribute('aria-hidden', 'true');
	box.appendChild(canvas);
	const ctx = canvas.getContext('2d')!;
	// Overlay coordinates use sixteenths of a rem, keeping the labels, collision boxes and
	// touch targets together. Only MapLibre and the canvas backing store use screen pixels.
	let scale = 1;
	let W = 1,
		H = 1,
		dpr = 1;
	const resize = () => {
		const r = box.getBoundingClientRect();
		scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
		dpr = Math.min(2, devicePixelRatio || 1) * scale;
		W = r.width / scale;
		H = r.height / scale;
		canvas.width = Math.round(W * dpr);
		canvas.height = Math.round(H * dpr);
		canvas.style.width = `${r.width}px`;
		canvas.style.height = `${r.height}px`;
	};
	const sizer = new ResizeObserver(() => {
		const previousScale = scale;
		resize();
		map.resize();
		if (ready && previousScale !== scale) {
			map.setLayoutProperty('places', 'text-size', placeSize(scale));
			for (const L of all.values()) {
				map.setPaintProperty(`ln-${L.key}`, 'line-width', (L.second ? 1.25 : 2) * scale);
				if (L.second) map.setPaintProperty(`ln-${L.key}`, 'line-gap-width', 2.5 * scale);
			}
		}
		labelled = false;
		// At the world view the world fits the new box (a phone's map is shorter on the form than over the places).
		if (!picked && !map.isMoving()) map.jumpTo({ zoom: worldZoom() });
	});
	sizer.observe(box);
	resize();

	// Colours from the page (the planets', the site's ink and fonts), read again when the theme changes.
	let colors = { ink: '', sea: '', core: '', sans: '', fit: '' };
	const readColors = () => {
		const s = getComputedStyle(box);
		colors = {
			ink: s.getPropertyValue('--ink').trim(),
			sea: pal.sea,
			core: s.getPropertyValue('--laser-core').trim() || '#fff',
			sans: s.getPropertyValue('--sans').trim(),
			fit: pal.fit
		};
		for (const L of all.values()) L.color = s.getPropertyValue(`--p-${L.planet}`).trim();
	};

	let t0 = performance.now(),
		clock = 0,
		last = 0,
		raf = 0,
		dead = false;
	/** Whether any of the map is on screen: the overlay's animation (stars, sparks) only runs while it is. */
	let onScreen = true;
	/** One frame drawn as if every animation had finished (lines drawn, labels faded in): a resting map's picture. */
	let settledFrame = false;
	const all = new Map<LineId, Line>();
	/** Two people's lines on the map: the labels say whose (¹ ²). */
	let pair = false;
	let stars: Star[] = [],
		countries: Country[] = [],
		sparks: Spark[] = [],
		placed: Label[] = [];
	let picked: PickShow | null = null;
	let outline: { ring: LonLat[]; centre: LonLat; name: string; start: number } | null = null;
	/** From the picked place to the nearest point of each of its lines. */
	let connectors: { key: LineId; q: LonLat }[] = [];
	let nextSpark = 3,
		nextGlint = 4,
		labelsAt = Infinity,
		labelled = false,
		relabel = false,
		ready = false,
		flight = 0;
	let placedAt = 0,
		placedSig = '';
	const now = () => performance.now() - t0;
	/** setPaintProperty for a property named at run time. */
	const setPaint = (layer: string, prop: string, value: unknown) =>
		(map.setPaintProperty as (l: string, p: string, v: unknown) => void).call(map, layer, prop, value);
	// Paint as last sent, so an unchanged value is not sent again (each change makes MapLibre redraw).
	let painted = new Map<string, string>();
	const paint = (layer: string, prop: string, value: unknown) => {
		const k = `${layer}|${prop}`,
			v = JSON.stringify(value);
		if (painted.get(k) === v || !map.getLayer(layer)) return;
		painted.set(k, v);
		setPaint(layer, prop, value);
	};

	// A point on screen, or null where the globe hides it; `margin` (degrees) also hides what sits that near its rim.
	const hidden = (lon: number, lat: number) => {
		// MapLibre's own test, the one its markers use (not public API: without it nothing is hidden).
		const tr = (
			map as unknown as {
				_camera?: { transform?: { isLocationOccluded?: (l: { lng: number; lat: number }) => boolean } };
			}
		)._camera?.transform;
		return tr?.isLocationOccluded ? tr.isLocationOccluded({ lng: lon, lat }) : false;
	};
	const screen = (lon: number, lat: number, margin = 0): [number, number] | null => {
		// A line joined across the 180° meridian runs past ±180: take the copy of the point nearest the view's centre.
		lon -= 360 * Math.round((lon - map.getCenter().lng) / 360);
		if (proj === 'globe' && map.getZoom() < 7) {
			if (hidden(lon, lat)) return null;
			if (margin) {
				const c = map.getCenter();
				const v = (lo: number, la: number) => [
					Math.cos(la * R) * Math.cos(lo * R),
					Math.cos(la * R) * Math.sin(lo * R),
					Math.sin(la * R)
				];
				const cv = v(c.lng, c.lat),
					pv = v(lon, lat),
					d = cv[0] * pv[0] + cv[1] * pv[1] + cv[2] * pv[2];
				const u = pv.map((x, i) => x - d * cv[i]),
					n = Math.hypot(...u);
				if (n > 1e-9) {
					const a = Math.acos(Math.max(-1, Math.min(1, d))) + margin * R;
					const q = cv.map((x, i) => Math.cos(a) * x + (Math.sin(a) * u[i]) / n);
					if (hidden(Math.atan2(q[1], q[0]) / R, Math.asin(Math.max(-1, Math.min(1, q[2]))) / R)) return null;
				}
			}
		}
		const p = map.project([lon, lat]);
		return [p.x / scale, p.y / scale];
	};
	const worldPx = () => (512 * 2 ** map.getZoom()) / scale;
	const worldZoom = () =>
		Math.log2(scale * (proj === 'globe' ? (1.04 * Math.min(W, H) * Math.PI) / 512 : Math.max(W / 512, H / 400)));
	// The whole world to begin with (the globe filling the box), now that its size is known.
	map.jumpTo({ zoom: worldZoom() });

	/** A smooth zoom-out-and-in flight (van Wijk & Nuij, as MapLibre's flyTo), 1.5–3.4 s; none with reduced motion. */
	const RHO = 1.7;
	function flyTo(center: LonLat, zoom: number) {
		if (reduced) return void map.jumpTo({ center, zoom });
		const c0 = map.getCenter(),
			z0 = map.getZoom(),
			ws = 512 * 2 ** z0;
		const merc = (lon: number, lat: number) => [((lon + 180) / 360) * ws, -mercY(lat) * ws];
		const a = merc(c0.lng, c0.lat),
			b = merc(center[0], center[1]);
		let dx = Math.abs(b[0] - a[0]);
		dx = Math.min(dx, ws - dx);
		const u1 = Math.hypot(dx, b[1] - a[1]),
			w0 = Math.max(W, H) * scale,
			w1 = w0 / 2 ** (zoom - z0);
		let S: number;
		if (u1 < 1) S = Math.abs(Math.log(w1 / w0)) / RHO;
		else {
			const r = (i: 0 | 1) => {
				const w = i ? w1 : w0;
				const bb = (w1 * w1 - w0 * w0 + (i ? -1 : 1) * RHO ** 4 * u1 * u1) / (2 * w * RHO * RHO * u1);
				return Math.log(Math.sqrt(bb * bb + 1) - bb);
			};
			S = (r(1) - r(0)) / RHO;
		}
		map.flyTo({
			center,
			zoom,
			curve: RHO,
			duration: Math.max(1500, Math.min(3400, 1000 * S * 0.85)),
			essential: true
		});
	}

	// The basemap's names inside the picked city's outline step aside: ours is written there.
	const placesFilter = (): ExpressionSpecification =>
		outline && picked
			? ['all', PLACES, ['!', ['within', { type: 'Polygon', coordinates: [outline.ring] }]]]
			: PLACES;

	function addLayers() {
		painted = new Map();
		readColors();
		for (const L of all.values()) {
			const src = `ln-${L.key}`;
			if (map.getSource(src)) continue;
			map.addSource(src, {
				type: 'geojson',
				lineMetrics: true,
				data: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: L.paths } }
			});
			map.addLayer({
				id: `ag-${L.key}`,
				type: 'line',
				source: src,
				layout: { 'line-cap': 'round', 'line-join': 'round' },
				paint: { 'line-color': L.color, 'line-width': 6, 'line-blur': 5, 'line-opacity': 0 }
			});
			// The second person's line: two thin lines side by side.
			const width = L.second
				? { 'line-width': 1.25 * scale, 'line-gap-width': 2.5 * scale }
				: { 'line-width': 2 * scale };
			map.addLayer({
				id: `ln-${L.key}`,
				type: 'line',
				source: src,
				layout: { 'line-cap': 'round', 'line-join': 'round' },
				paint: { ...width, 'line-opacity': 0, 'line-gradient': trace(CLEAR, 1) }
			});
			L.drawn = -1;
		}
		if (!map.getSource('outline')) {
			const none = { type: 'FeatureCollection' as const, features: [] };
			map.addSource('outline', { type: 'geojson', lineMetrics: true, data: none });
			map.addSource('outline-area', { type: 'geojson', data: none });
			map.addLayer({
				id: 'outline-fill',
				type: 'fill',
				source: 'outline-area',
				paint: { 'fill-color': pal.fit, 'fill-opacity': 0 }
			});
			map.addLayer({
				id: 'outline-glow',
				type: 'line',
				source: 'outline',
				layout: { 'line-join': 'round', 'line-cap': 'round' },
				paint: { 'line-color': pal.fit, 'line-width': 10, 'line-blur': 8, 'line-opacity': 0 }
			});
			map.addLayer({
				id: 'outline-line',
				type: 'line',
				source: 'outline',
				layout: { 'line-join': 'round' },
				paint: { 'line-width': 1.25, 'line-opacity': 0, 'line-gradient': trace(CLEAR, 1) }
			});
		}
		setOutlineData();
		map.setFilter('places', placesFilter());
		for (const co of countries) co.shown = -1;
	}
	function setOutlineData() {
		if (!map.getSource('outline')) return;
		const none = { type: 'FeatureCollection' as const, features: [] };
		const ring = outline?.ring;
		(map.getSource('outline') as import('maplibre-gl').GeoJSONSource).setData(
			ring ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring } } : none
		);
		(map.getSource('outline-area') as import('maplibre-gl').GeoJSONSource).setData(
			ring ? { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } } : none
		);
	}
	map.on('style.load', () => {
		ready = true;
		if (scale !== 1) map.setLayoutProperty('places', 'text-size', placeSize(scale));
		addLayers();
	});

	// The site's theme switch: the basemap's colours follow, in place.
	const themeWatch = new MutationObserver(() => {
		const next = PALETTE[theme()];
		if (next === pal) return;
		pal = next;
		if (!ready) return;
		const set: [string, string, string][] = [
			['space', 'background-color', pal.space],
			['sea', 'fill-color', pal.sea],
			['land', 'fill-color', pal.land],
			['islands', 'fill-color', pal.land],
			['countries', 'fill-color', pal.fit],
			['lakes', 'fill-color', pal.sea],
			['rivers', 'line-color', pal.river],
			['states', 'line-color', pal.state],
			['borders', 'line-color', pal.border],
			['places', 'text-color', pal.label],
			['places', 'text-halo-color', pal.halo],
			['outline-fill', 'fill-color', pal.fit],
			['outline-glow', 'line-color', pal.fit]
		];
		for (const [layer, prop, value] of set) setPaint(layer, prop, value);
		map.setSky(skyOf(pal));
		// The new theme's custom properties apply once the attribute has changed; read them on the next frame.
		requestAnimationFrame(() => {
			readColors();
			for (const L of all.values()) {
				map.setPaintProperty(`ag-${L.key}`, 'line-color', L.color);
				L.drawn = -1;
			}
			painted.delete('outline-line|line-gradient');
			labelled = false;
		});
	});
	themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

	/** A birth's lines, and a second person's for a map for two. */
	function setLines(lines: MapLine[], second: MapLine[] = []) {
		interactive(true);
		if (ready) {
			for (const L of all.values()) {
				map.removeLayer(`ln-${L.key}`);
				map.removeLayer(`ag-${L.key}`);
				map.removeSource(`ln-${L.key}`);
			}
		}
		all.clear();
		pair = second.length > 0;
		for (const [who, list] of [
			[0, lines],
			[1, second]
		] as const) {
			for (const l of list) {
				const paths = linePaths(l);
				const main = paths.reduce((a, b) => (b.length > a.length ? b : a));
				const key = lineId(lineKey(l), who);
				all.set(key, {
					key,
					second: who === 1,
					planet: l.planet,
					kind: l.kind,
					paths,
					main,
					d: measure(main),
					color: '',
					inTheme: false,
					win: { start: Infinity, dur: T.LINE_DUR },
					v: 0,
					retrace: null,
					drawn: -1
				});
			}
		}
		readColors();
		if (ready) addLayers();
	}

	function reset() {
		flight++;
		t0 = performance.now();
		clock = 0;
		picked = null;
		outline = null;
		sparks = [];
		placed = [];
		labelled = false;
		nextSpark = 3;
		nextGlint = 5;
		if (ready) {
			setOutlineData();
			map.setFilter('places', PLACES);
		}
		for (const co of countries)
			if (ready) map.setFeatureState({ source: 'base', sourceLayer: 'countries', id: co.code }, { glow: 0 });
	}

	function show(t: ThemeShow) {
		reset();
		const starts = new Map<LineId, number>();
		const straight = t.keys.filter((k) => /-(mc|ic)$/.test(k)),
			curved = t.keys.filter((k) => !/-(mc|ic)$/.test(k));
		straight.forEach((k, i) => starts.set(k, T.LINE_START + i * GROUPS.STAGGER));
		curved.forEach((k, i) =>
			starts.set(k, T.LINE_START + (straight.length ? GROUPS.CURVES_AFTER : 0) + i * GROUPS.STAGGER)
		);
		for (const L of all.values()) {
			L.inTheme = starts.has(L.key);
			L.win = { start: starts.get(L.key) ?? Infinity, dur: T.LINE_DUR };
			L.v = L.inTheme ? 1 : 0;
			L.retrace = null;
			L.drawn = -1;
		}
		const end = t.keys.length ? Math.max(...starts.values()) + T.LINE_DUR : T.LINE_START;
		// One star per neighbourhood at the world view (the best); the others show when their city is picked.
		const sorted = [...t.stars].sort((a, b) => b.score - a.score);
		const kept: ThemeStar[] = [];
		const best = sorted[0]?.score ?? 1;
		stars = sorted.map((c) => {
			const rest = !kept.some((k) => Math.hypot((k.lon - c.lon) * Math.cos(c.lat * R), k.lat - c.lat) < 1.8);
			if (rest) kept.push(c);
			return {
				c,
				rest,
				sz: 0.75 + 0.55 * Math.min(1, c.score / best),
				born: rest ? c.born : Infinity,
				glint: -1e9,
				tw: Math.random() * 6,
				v: rest ? 1 : 0
			};
		});
		countries = t.countries.map((c) => ({
			code: c.code,
			level: 0.1 + 0.22 * c.strength,
			born: c.born,
			v: 1,
			shown: -1
		}));
		labelsAt = end;
		map.jumpTo({ center: [t.lon, 25], zoom: worldZoom() });
	}

	function clear() {
		interactive(false);
		reset();
		for (const L of all.values()) {
			L.inTheme = false;
			L.v = 0;
		}
		stars = [];
		countries = [];
		labelsAt = Infinity;
		map.jumpTo({ center: [20, 25], zoom: worldZoom() });
	}

	/** A city picked: a flight into it, as from space; on landing its lines re-drawn, its outline traced, its star flaring. */
	function pick(p: PickShow) {
		const k = Math.cos(p.lat * R);
		const ring: LonLat[] =
			p.outline ??
			Array.from({ length: 49 }, (_, i): LonLat => {
				const a = (i / 48) * 2 * Math.PI;
				return [p.lon + (0.09 * Math.cos(a)) / k, p.lat + 0.09 * Math.sin(a)];
			});
		const xs = ring.map((q) => q[0]),
			ys = ring.map((q) => q[1]);
		let A = 0,
			cx = 0,
			cy = 0;
		for (let i = 0; i < ring.length - 1; i++) {
			const [x1, y1] = ring[i],
				[x2, y2] = ring[i + 1],
				c = x1 * y2 - x2 * y1;
			A += c;
			cx += (x1 + x2) * c;
			cy += (y1 + y2) * c;
		}
		const centre: LonLat = Math.abs(A) > 1e-12 ? [cx / (3 * A), cy / (3 * A)] : [p.lon, p.lat];
		// The view: the outline and the nearest stretch of each of its lines, zooming out up to 16 times for them.
		const pad = Math.min(W, H) * scale * 0.2;
		const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
		const fit = (b: number[]) =>
			map.cameraForBounds(
				[
					[b[0], b[1]],
					[b[2], b[3]]
				],
				{ padding: pad }
			);
		let cam = fit(bounds);
		const zCity = cam?.zoom ?? 10;
		const near = p.lit
			.flatMap((key) => {
				const L = all.get(key);
				if (!L) return [];
				// The nearest point of the line: on the segments around its nearest vertex, in a flat frame around the place
				// (degrees, longitude scaled), each segment taken in the place's copy of the world.
				let q: LonLat | null = null,
					bd = Infinity;
				const local = (pt: LonLat): [number, number] => [
					(pt[0] - p.lon - 360 * Math.round((pt[0] - p.lon) / 360)) * k,
					pt[1] - p.lat
				];
				for (const path of L.paths) {
					for (let i = 1; i < path.length; i++) {
						const [ax, ay] = local(path[i - 1]),
							[bx, by] = local(path[i]);
						if (Math.abs(bx - ax) > 90) continue;
						const dx = bx - ax,
							dy = by - ay,
							len2 = dx * dx + dy * dy;
						const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
						const nx = ax + t * dx,
							ny = ay + t * dy,
							dd = Math.hypot(nx, ny);
						if (dd < bd) {
							bd = dd;
							q = [p.lon + nx / k, p.lat + ny];
						}
					}
				}
				return q ? [{ key, q, d: bd }] : [];
			})
			.sort((a, b) => a.d - b.d);
		// The view takes in each line's nearest stretch, nearest first (a far one only as far as a continent's width).
		for (const { q } of near) {
			const b = [
				Math.min(bounds[0], q[0]),
				Math.min(bounds[1], q[1]),
				Math.max(bounds[2], q[0]),
				Math.max(bounds[3], q[1])
			];
			const next = fit(b);
			if (!next || next.zoom === undefined || next.zoom < Math.min(zCity - 7, 3)) break;
			bounds.splice(0, 4, ...b);
			cam = next;
		}
		picked = p;
		connectors = near.map(({ key, q }) => ({ key, q }));
		outline = { ring, centre, name: p.name, start: Infinity };
		for (const L of all.values()) L.retrace = null;
		if (ready) {
			setOutlineData();
			paint('outline-fill', 'fill-opacity', 0);
			paint('outline-line', 'line-opacity', 0);
			paint('outline-glow', 'line-opacity', 0);
			// Our own name goes inside the outline, so the basemap's label for the city steps aside.
			map.setFilter('places', placesFilter());
		}
		placed = [];
		labelled = false;
		labelsAt = Infinity;
		const at = now(),
			my = ++flight;
		// On landing (only if this pick still stands: another pick or "All places" stops the flight midway).
		map.once('moveend', () => {
			if (my !== flight || dead) return;
			const land = now();
			[...all.values()]
				.filter((L) => p.lit.includes(L.key))
				.forEach((L, i) => {
					// The laser re-draws the stretch of the line that is on screen.
					let f0 = 1,
						f1 = 0;
					for (let j = 0; j <= 2000; j++) {
						const f = j / 2000,
							q = screen(...along(L.main, L.d, f));
						if (q && q[0] >= 0 && q[0] <= W && q[1] >= 0 && q[1] <= H) {
							f0 = Math.min(f0, f);
							f1 = Math.max(f1, f);
						}
					}
					L.retrace = f1 > f0 ? { start: land - 200 + i * T.RETRACE_GAP, dur: T.RETRACE_DUR, f0, f1 } : null;
				});
			for (const st of stars)
				if (st.c.id === p.id) {
					if (st.born > at) st.born = land - 300;
					else st.glint = land;
				}
			if (outline) outline.start = land - 100;
			labelsAt = land + 400;
		});
		const center = cam?.center ? ml.LngLat.convert(cam.center) : null;
		flyTo(center ? [center.lng, center.lat] : [p.lon, p.lat], Math.min(cam?.zoom ?? 10, 12.5));
	}

	function unpick(lon: number) {
		flight++;
		picked = null;
		outline = null;
		placed = [];
		labelled = false;
		labelsAt = now() + 1800;
		for (const L of all.values()) L.retrace = null;
		if (ready) {
			setOutlineData();
			map.setFilter('places', PLACES);
		}
		flyTo([lon, 25], worldZoom());
	}

	function setProjection(p: Projection) {
		proj = p;
		map.setProjection({ type: p });
		if (!picked) map.jumpTo({ zoom: worldZoom() });
		placed = [];
		labelled = false;
	}

	// Taps: the star nearest the finger (16 px), else a lit country under it (only at the world view).
	map.on('click', (e) => {
		let best: ThemeStar | null = null,
			bd = 16;
		for (const st of stars)
			if (st.v > 0.5) {
				const q = screen(st.c.lon, st.c.lat);
				if (!q) continue;
				const d = Math.hypot(q[0] - e.point.x / scale, q[1] - e.point.y / scale);
				if (d < bd) {
					bd = d;
					best = st.c;
				}
			}
		if (best) return opts.onPick(best.code, best.id);
		if (picked) return;
		const f = map
			.queryRenderedFeatures(e.point, { layers: ['countries'] })
			.find((x) => countries.some((co) => co.code === x.id && co.shown > 0.05));
		if (f) opts.onPick(String(f.id));
	});
	map.on('movestart', () => {
		placed = [];
		labelled = false;
	});
	map.on('moveend', () => {
		if (now() > labelsAt - 1) placeLabels();
	});
	// Once the map has settled (tiles drawn, its own names placed), place the labels once more against those names.
	map.on('idle', () => {
		if (relabel && labelled) placeLabels(true);
	});
	const drawn = new Promise<void>((done) => {
		map.once('load', () => done());
		map.once('remove', () => done());
	});

	/** Labels along their lines, clear of the stars, of the other lines, of the outline, of names and of each other. */
	function placeLabels(settled = false) {
		relabel = !settled;
		placed = [];
		if (!ready || !map.areTilesLoaded()) {
			labelsAt = now() + 150;
			return;
		}
		const shown = [...all.values()].filter((L) => (picked ? picked.lit.includes(L.key) : L.inTheme));
		const segs = new Map<LineId, [[number, number], [number, number]][]>();
		for (const L of shown) {
			const list: [[number, number], [number, number]][] = [];
			for (const path of L.paths) {
				let prev: [number, number] | null = null;
				for (const [lon, lat] of path) {
					const q = screen(lon, lat, 18);
					if (prev && q && Math.abs(q[0] - prev[0]) < W) list.push([prev, q]);
					prev = q;
				}
			}
			segs.set(L.key, list);
		}
		const starPx: [number, number, number][] = [];
		for (const st of stars) {
			if (!(picked ? st.c.id === picked.id : st.rest)) continue;
			const q = screen(st.c.lon, st.c.lat);
			if (q) starPx.push([q[0], q[1], 6 * st.sz + 4]);
		}
		if (picked && picked.id === null) {
			const q = screen(picked.lon, picked.lat);
			if (q) starPx.push([q[0], q[1], 12]);
		}
		const local = (b: Box, q: [number, number]) => [
			(q[0] - b.c[0]) * b.t[0] + (q[1] - b.c[1]) * b.t[1],
			(q[0] - b.c[0]) * b.n[0] + (q[1] - b.c[1]) * b.n[1]
		];
		const corners = (b: Box) =>
			[
				[1, 1],
				[1, -1],
				[-1, -1],
				[-1, 1]
			].map(([u, v]) => [
				b.c[0] + b.t[0] * b.hw * u + b.n[0] * b.hh * v,
				b.c[1] + b.t[1] * b.hw * u + b.n[1] * b.hh * v
			]);
		const hits = (b: Box, a: [number, number], c: [number, number], pad: number) => {
			const p0 = local(b, a),
				p1 = local(b, c),
				d = [p1[0] - p0[0], p1[1] - p0[1]];
			let lo = 0,
				hi = 1;
			for (const [pp, qq] of [
				[-d[0], p0[0] + b.hw + pad],
				[d[0], b.hw + pad - p0[0]],
				[-d[1], p0[1] + b.hh + pad],
				[d[1], b.hh + pad - p0[1]]
			]) {
				if (pp === 0) {
					if (qq < 0) return false;
					continue;
				}
				const r = qq / pp;
				if (pp < 0) {
					if (r > hi) return false;
					if (r > lo) lo = r;
				} else {
					if (r < lo) return false;
					if (r < hi) hi = r;
				}
			}
			return true;
		};
		const overlap = (A: Box, B: Box) => {
			for (const ax of [A.t, A.n, B.t, B.n]) {
				const pa = corners(A).map((q) => q[0] * ax[0] + q[1] * ax[1]),
					pb = corners(B).map((q) => q[0] * ax[0] + q[1] * ax[1]);
				if (Math.max(...pa) + 2 < Math.min(...pb) || Math.max(...pb) + 2 < Math.min(...pa)) return false;
			}
			return true;
		};
		const disc = globeDisc();
		const outside = (b: Box) =>
			corners(b).some(
				([x, y]) =>
					x < 6 ||
					y < 6 ||
					x > W - 6 ||
					y > H - 6 ||
					(x > W - 64 && y > H - 130) ||
					(x < 56 && y > H - 56) ||
					(disc && Math.hypot(x - disc.x, y - disc.y) > disc.r - 8)
			);
		// The basemap's own place names.
		ctx.font = `400 12px ${colors.sans}`;
		const names: Box[] = map.getLayer('places')
			? map.queryRenderedFeatures({ layers: ['places'] }).flatMap((f) => {
					const g = f.geometry;
					if (g.type !== 'Point') return [];
					const q = screen(g.coordinates[0], g.coordinates[1]);
					return q
						? [
								{
									c: q,
									t: [1, 0] as [number, number],
									n: [0, 1] as [number, number],
									hw: ctx.measureText(String(f.properties.name)).width / 2 + 2,
									hh: 8
								}
							]
						: [];
				})
			: [];
		// The picked city's name (where the last frame wrote it).
		if (cityName) names.push({ c: [cityName.x, cityName.y], t: [1, 0], n: [0, 1], hw: cityName.w / 2 + 6, hh: 12 });
		// What the page lays over the map's top edge (the legend, the projection button).
		const at = box.getBoundingClientRect();
		for (const el of box.querySelectorAll('.over > *')) {
			const r = el.getBoundingClientRect();
			names.push({
				c: [r.left + r.width / 2 - at.left, r.top + r.height / 2 - at.top],
				t: [1, 0],
				n: [0, 1],
				hw: r.width / 2,
				hh: r.height / 2
			});
		}
		const ringSegs: [[number, number], [number, number]][] = [];
		if (outline) {
			let prev: [number, number] | null = null;
			for (const [lon, lat] of outline.ring) {
				const q = screen(lon, lat);
				if (prev && q) ringSegs.push([prev, q]);
				prev = q;
			}
		}
		for (const L of shown) {
			const lineSegs = segs.get(L.key) ?? [];
			ctx.font = `600 17px ${colors.sans}`;
			const gw = ctx.measureText(opts.glyph(L.planet)).width;
			ctx.font = `600 12px ${colors.sans}`;
			const hw = (gw + ctx.measureText(` ${opts.short(L.kind)}${pair ? '²' : ''}`).width) / 2 + 3,
				hh = 10;
			const want = L.kind === 'mc' ? 0.22 : L.kind === 'ic' ? 0.82 : 0.45;
			const cands: { q: [number, number]; t: [number, number]; n: [number, number] }[] = [];
			for (const [a, b] of lineSegs) {
				const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
				if (len < 0.5) continue;
				for (let i = 0, n = Math.max(1, Math.round(len / 14)); i < n; i++) {
					const f = (i + 0.5) / n,
						q: [number, number] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
					if (q[0] < 20 || q[0] > W - 20 || q[1] < 20 || q[1] > H - 20) continue;
					let t: [number, number] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
					if (t[0] < -1e-6 || (Math.abs(t[0]) < 1e-6 && t[1] > 0)) t = [-t[0], -t[1]];
					cands.push({ q, t, n: [-t[1], t[0]] });
				}
			}
			cands.sort((A, B) => Math.abs(A.q[1] / H - want) - Math.abs(B.q[1] / H - want));
			let best: Label | null = null,
				bestScore = Infinity;
			for (const c of cands.slice(0, 400)) {
				// How far the label could go to each side before meeting another line.
				const room = (side: number) => {
					const dx = c.n[0] * side,
						dy = c.n[1] * side;
					let m = 80;
					for (const [key, list] of segs) {
						if (key === L.key) continue;
						for (const [a, b] of list) {
							const ex = b[0] - a[0],
								ey = b[1] - a[1],
								den = dx * ey - dy * ex;
							if (Math.abs(den) < 1e-9) continue;
							const wx = a[0] - c.q[0],
								wy = a[1] - c.q[1],
								tr = (wx * ey - wy * ex) / den,
								u = (wx * dy - wy * dx) / den;
							if (tr > 0 && tr < m && u >= 0 && u <= 1) m = tr;
						}
					}
					return m;
				};
				for (const { sd, rm } of [1, -1].map((sd) => ({ sd, rm: room(sd) })).sort((x, y) => y.rm - x.rm)) {
					const bx: Box = {
						c: [c.q[0] + c.n[0] * sd * (hh + 3), c.q[1] + c.n[1] * sd * (hh + 3)],
						t: c.t,
						n: c.n,
						hw,
						hh
					};
					if (outside(bx) || placed.some((o) => overlap(bx, o))) continue;
					let bad = 0;
					for (const [x, y, r] of starPx) {
						const lq = local(bx, [x, y]);
						if (Math.abs(lq[0]) < hw + r && Math.abs(lq[1]) < hh + r) bad += 3;
					}
					for (const [key, list] of segs) {
						if (key === L.key) continue;
						if (list.some(([a, b]) => hits(bx, a, b, 3))) bad += 4;
					}
					if (ringSegs.some(([a, b]) => hits(bx, a, b, 3))) bad += 3;
					for (const o of names) if (overlap(bx, o)) bad += 6;
					const score = bad * 1000 + Math.abs(c.q[1] / H - want) * 100 + (rm < 40 ? 20 : 0);
					if (score < bestScore) {
						bestScore = score;
						best = { ...bx, L };
					}
					if (!bad && rm >= 40) break;
				}
				if (bestScore < 40) break;
			}
			if (best) placed.push(best);
		}
		labelsAt = Math.min(labelsAt, now());
		// Fade in again only if the labels moved.
		const sig = placed.map((b) => `${b.L.key}${Math.round(b.c[0])},${Math.round(b.c[1])}`).join('|');
		if (sig !== placedSig) placedAt = now();
		placedSig = sig;
		labelled = true;
	}

	const spawnSpark = () => {
		const done = [...all.values()].filter((L) => L.v > 0.5 && now() > L.win.start + L.win.dur);
		if (!done.length) return;
		const L = done[Math.floor(Math.random() * done.length)];
		sparks.push({
			L,
			born: clock,
			life: 2.5 + Math.random() * 3,
			speed: (110 + Math.random() * 90) * (Math.random() < 0.5 ? -1 : 1),
			s0: Math.random()
		});
	};

	/** On the globe: its disc on screen (the centre, and the farthest point along the meridian that still shows). */
	function globeDisc(): { x: number; y: number; r: number } | null {
		if (proj !== 'globe' || map.getZoom() >= 7) return null;
		const c = map.getCenter(),
			cp = map.project(c),
			dir = c.lat >= 0 ? -1 : 1;
		let lo = 0,
			hi = 100;
		for (let i = 0; i < 16; i++) {
			const m = (lo + hi) / 2;
			if (Math.abs(c.lat + dir * m) <= 90 && !hidden(c.lng, c.lat + dir * m)) lo = m;
			else hi = m;
		}
		const top = map.project([c.lng, c.lat + dir * lo]);
		return { x: cp.x / scale, y: cp.y / scale, r: Math.hypot(top.x - cp.x, top.y - cp.y) / scale };
	}
	/** Where the picked city's name is written this frame (drawn over the dotted lines). */
	let cityName: { x: number; y: number; w: number; a: number } | null = null;
	function frame() {
		if (dead) return;
		cityName = null;
		// Off screen (a phone scrolled down to the table) the loop rests until the map comes back into view.
		raf = onScreen ? requestAnimationFrame(frame) : 0;
		const t = reduced || settledFrame ? Infinity : now();
		const dt = Math.min(0.1, (performance.now() - (last || performance.now())) / 1000);
		last = performance.now();
		clock += dt;
		const ease1 = reduced || settledFrame ? 1 : Math.min(1, dt * 5);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);
		if (!ready) return;
		// Lines: the laser's trace (a line gradient up to the tip), the afterglow, the fade when a city is picked.
		for (const L of all.values()) {
			const target = picked ? (picked.lit.includes(L.key) ? 1 : 0) : L.inTheme ? 1 : 0;
			L.v += (target - L.v) * ease1;
			if (L.v < 0.005 && target === 0) L.v = 0;
			// A line outside the theme (lit for a looked-up place) shows once its re-draw has begun.
			const p = L.inTheme
				? t === Infinity
					? 1
					: easeInOutSine(clamp01((t - L.win.start) / L.win.dur))
				: L.retrace
					? 1
					: 0;
			const rp = L.retrace ? easeInOutSine(clamp01((t - L.retrace.start) / L.retrace.dur)) : 1;
			// While re-drawing, the line shows up to the laser's tip on its on-screen stretch.
			const reF = L.retrace && rp < 1 ? L.retrace.f0 + (L.retrace.f1 - L.retrace.f0) * rp : null;
			const shownP = reF !== null ? Math.round(reF * 4000) / 4000 : Math.round(p * 400) / 400;
			if (shownP !== L.drawn) {
				L.drawn = shownP;
				paint(`ln-${L.key}`, 'line-gradient', trace(L.color, shownP));
			}
			paint(`ln-${L.key}`, 'line-opacity', Math.round((picked ? 1 : 0.85) * L.v * 100) / 100);
			const since = L.retrace ? t - (L.retrace.start + L.retrace.dur) : t - (L.win.start + L.win.dur);
			const glow = t === Infinity || since < 0 || since >= T.AFTERGLOW ? 0 : 1 - since / T.AFTERGLOW;
			paint(`ag-${L.key}`, 'line-opacity', Math.round(glow * 0.8 * L.v * 100) / 100);
			// The laser's tip while it draws.
			const tip = p > 0 && p < 1 ? p : reF !== null && rp > 0 ? reF : null;
			if (tip !== null && L.v > 0.05) {
				const q = screen(...along(L.main, L.d, tip));
				if (q) {
					ctx.globalAlpha = 0.6 * L.v;
					ctx.fillStyle = L.color;
					ctx.shadowColor = L.color;
					ctx.shadowBlur = 12;
					ctx.beginPath();
					ctx.arc(q[0], q[1], 6, 0, 7);
					ctx.fill();
					ctx.shadowBlur = 0;
					ctx.globalAlpha = L.v;
					ctx.fillStyle = colors.core;
					ctx.beginPath();
					ctx.arc(q[0], q[1], 2.2, 0, 7);
					ctx.fill();
				}
			}
		}
		// The picked city: its built-up area lit softly, as a map lights a place (a soft fill, a faint glowing edge),
		// fading in on landing; its name inside.
		if (outline && picked) {
			const fillIn = t === Infinity ? 1 : easeInOutSine(clamp01((t - outline.start) / 700));
			const f = Math.round(fillIn * 100) / 100;
			paint('outline-line', 'line-gradient', trace(pal.fit, 1));
			paint('outline-line', 'line-opacity', Math.round(f * 55) / 100);
			paint('outline-glow', 'line-opacity', Math.round(f * 35) / 100);
			paint('outline-fill', 'fill-opacity', Math.round(f * 22) / 100);
			if (fillIn > 0) {
				// Inside the outline, unless it is a much bigger area than the city: then just above its star.
				const far =
					Math.hypot(
						(outline.centre[0] - picked.lon) * Math.cos(picked.lat * R),
						outline.centre[1] - picked.lat
					) *
						111 >
					25;
				const s = screen(picked.lon, picked.lat),
					c = far && s ? ([s[0], s[1] - 24] as [number, number]) : screen(...outline.centre);
				if (c) {
					ctx.font = `600 15px ${colors.sans}`;
					const w = ctx.measureText(outline.name).width;
					let y = c[1];
					if (s && Math.abs(c[0] - s[0]) < w / 2 + 10 && Math.abs(c[1] - s[1]) < 20)
						y = s[1] + (c[1] >= s[1] ? 22 : -22);
					cityName = { x: c[0], y, w, a: fillIn };
				}
			}
		}
		// The globe's rim, faint: its night side would otherwise fade into the dark around it.
		const rim = globeDisc();
		if (rim && rim.r > 20) {
			ctx.globalAlpha = 0.55;
			ctx.strokeStyle = pal.border;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.arc(rim.x, rim.y, rim.r - 0.5, 0, Math.PI * 2);
			ctx.stroke();
			ctx.globalAlpha = 1;
		}
		// Countries: lit as their first row lands; a picked city's country stays softly lit, the others fade.
		for (const co of countries) {
			const f = t === Infinity ? 1 : easeInOutSine(clamp01((t - co.born) / 600));
			co.v += ((picked ? (co.code === picked.code ? 0.4 : 0) : 1) - co.v) * ease1;
			const o = Math.round(co.level * f * co.v * 100) / 100;
			if (o !== co.shown) {
				co.shown = o;
				map.setFeatureState({ source: 'base', sourceLayer: 'countries', id: co.code }, { glow: o });
			}
		}
		// Stars: the sky's four-point star, igniting with the wheel's glint, twinkling, glinting again now and then.
		const drawStar = (q: [number, number], sz: number, p: number, flare: number, alpha: number, big: number) => {
			const k = 5 * sz * big * easeInOutSine(p) + flare * 9;
			const halo = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 3.2 * sz + flare * 7 + 4);
			halo.addColorStop(0, pal.fit);
			halo.addColorStop(1, 'transparent');
			ctx.globalAlpha = alpha * (0.35 + flare * 0.4);
			ctx.fillStyle = halo;
			ctx.fillRect(q[0] - 30, q[1] - 30, 60, 60);
			ctx.globalAlpha = alpha;
			ctx.strokeStyle = pal.fit;
			ctx.lineWidth = 1.1 * big;
			ctx.beginPath();
			ctx.moveTo(q[0] - k, q[1]);
			ctx.lineTo(q[0] + k, q[1]);
			ctx.moveTo(q[0], q[1] - k);
			ctx.lineTo(q[0], q[1] + k);
			ctx.stroke();
			if (big > 1) {
				ctx.fillStyle = colors.sea;
				ctx.beginPath();
				ctx.arc(q[0], q[1], 2.6 * sz * big, 0, 7);
				ctx.fill();
			}
			ctx.fillStyle = pal.fit;
			ctx.beginPath();
			ctx.arc(q[0], q[1], 1.9 * sz * big + flare * 0.8, 0, 7);
			ctx.fill();
		};
		for (const st of stars) {
			const isPicked = !!picked && st.c.id === picked.id;
			st.v += ((picked ? (isPicked ? 1 : 0) : st.rest ? 1 : 0) - st.v) * ease1;
			const p = t === Infinity ? 1 : clamp01((t - st.born) / T.STAR_LIFE);
			if (p <= 0 || st.v < 0.02) continue;
			const q = screen(st.c.lon, st.c.lat, 4);
			if (!q) continue;
			const g2 = t === Infinity ? 0 : clamp01((t - st.glint) / T.STAR_LIFE);
			const flare = Math.sin(Math.PI * (p < 1 ? p : g2 > 0 && g2 < 1 ? g2 : 0));
			const tw = reduced ? 1 : 0.82 + 0.18 * Math.sin(clock * 1.3 + st.tw);
			drawStar(q, st.sz, p, flare, Math.min(1, p * 4) * (p < 1 ? 1 : tw) * st.v, isPicked ? 1.5 : 1);
		}
		// Dotted lines from the picked place to each of its lines, with the distance, once the outline is drawn: not
		// for a line that runs through the place (under 20 km) nor one too far to matter (over 700 km) or off screen.
		if (picked && outline && outline.start < Infinity) {
			const a = t === Infinity ? 1 : easeInOutSine(clamp01((t - outline.start - T.OUTLINE_DUR * 0.4) / 600));
			const s0 = screen(picked.lon, picked.lat);
			if (a > 0 && s0) {
				// What a distance must keep clear of: the city's name, its star, the line labels, the other distances.
				type Rect = [number, number, number, number];
				const taken: Rect[] = [[s0[0] - 12, s0[1] - 12, s0[0] + 12, s0[1] + 12]];
				if (cityName)
					taken.push([
						cityName.x - cityName.w / 2 - 4,
						cityName.y - 11,
						cityName.x + cityName.w / 2 + 4,
						cityName.y + 11
					]);
				for (const b of placed) {
					const xs = [-1, 1].flatMap((u) =>
						[-1, 1].map((v) => b.c[0] + b.t[0] * b.hw * u + b.n[0] * b.hh * v)
					);
					const ys = [-1, 1].flatMap((u) =>
						[-1, 1].map((v) => b.c[1] + b.t[1] * b.hw * u + b.n[1] * b.hh * v)
					);
					taken.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
				}
				const free = (r: Rect) =>
					r[0] > 4 &&
					r[1] > 4 &&
					r[2] < W - 4 &&
					r[3] < H - 4 &&
					!taken.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
				ctx.font = `600 11.5px ${colors.sans}`;
				for (const { key, q } of connectors) {
					const L = all.get(key),
						km = picked.dist?.[key];
					const s1 = screen(q[0], q[1]);
					if (!L || km === undefined || km < 20 || km > 700 || !s1) continue;
					if (s1[0] < 4 || s1[1] < 4 || s1[0] > W - 4 || s1[1] > H - 4) continue;
					const len = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
					if (len < 24) continue;
					ctx.globalAlpha = a * 0.9;
					ctx.strokeStyle = L.color;
					ctx.lineWidth = 1.5;
					ctx.setLineDash([1.5, 5]);
					ctx.lineCap = 'round';
					ctx.beginPath();
					ctx.moveTo(s0[0], s0[1]);
					ctx.lineTo(s1[0], s1[1]);
					ctx.stroke();
					ctx.setLineDash([]);
					// The distance beside the dots: the first free spot along them, or just past the line.
					const label = opts.km ? opts.km(km) : `${km} km`;
					const hw = ctx.measureText(label).width / 2 + 3,
						hh = 8;
					const u = [(s1[0] - s0[0]) / len, (s1[1] - s0[1]) / len],
						n = [-u[1], u[0]];
					const spots: [number, number][] = [];
					for (const f of [0.5, 0.65, 0.35, 0.8, 0.22])
						for (const side of [1, -1])
							spots.push([
								s0[0] + u[0] * len * f + n[0] * side * 11,
								s0[1] + u[1] * len * f + n[1] * side * 11
							]);
					spots.splice(len < 110 ? 0 : spots.length, 0, [s1[0] + u[0] * (hw + 8), s1[1] + u[1] * (hw + 8)]);
					const spot = spots.find(([x, y]) => free([x - hw, y - hh, x + hw, y + hh]));
					if (!spot) continue;
					taken.push([spot[0] - hw, spot[1] - hh, spot[0] + hw, spot[1] + hh]);
					ctx.textAlign = 'center';
					ctx.textBaseline = 'middle';
					ctx.lineWidth = 3;
					ctx.strokeStyle = colors.sea;
					ctx.lineJoin = 'round';
					ctx.strokeText(label, spot[0], spot[1]);
					ctx.fillStyle = L.color;
					ctx.fillText(label, spot[0], spot[1]);
				}
			}
		}
		// The picked city's name, over the dotted lines.
		if (cityName) {
			ctx.font = `600 15px ${colors.sans}`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.globalAlpha = cityName.a;
			ctx.lineWidth = 4;
			ctx.strokeStyle = colors.sea;
			ctx.lineJoin = 'round';
			ctx.strokeText(outline?.name ?? '', cityName.x, cityName.y);
			ctx.fillStyle = colors.ink;
			ctx.fillText(outline?.name ?? '', cityName.x, cityName.y);
		}
		// A place that was looked up (not a ranked city) gets a star of its own.
		if (picked && picked.id === null && outline && outline.start < Infinity) {
			const q = screen(picked.lon, picked.lat);
			const p = t === Infinity ? 1 : clamp01((t - outline.start) / T.STAR_LIFE);
			if (q && p > 0) drawStar(q, 1, p, Math.sin(Math.PI * Math.min(1, p)), Math.min(1, p * 4), 1.5);
		}
		// Sparks with fading tails along the lines, a few at a time.
		ctx.lineCap = 'round';
		for (const sp of sparks) {
			const qq = (clock - sp.born) / sp.life,
				alpha = qq <= 0 || qq >= 1 ? 0 : Math.sin(Math.PI * qq) ** 1.5;
			if (!alpha || sp.L.v < 0.5) continue;
			const total = sp.L.d.at(-1)!,
				wpx = worldPx();
			const headF = sp.s0 + (sp.speed / wpx / total) * (clock - sp.born),
				tailF = (Math.abs(sp.speed) * 0.75) / wpx / total,
				dir = Math.sign(sp.speed);
			const wrap = (f: number) => ((f % 1) + 1) % 1;
			let prev = screen(...along(sp.L.main, sp.L.d, wrap(headF)), 3);
			if (!prev) continue;
			for (let i = 0; i < 14; i++) {
				const pt = screen(...along(sp.L.main, sp.L.d, wrap(headF - dir * tailF * ((i + 1) / 14))));
				if (pt && Math.abs(pt[0] - prev[0]) < 90) {
					ctx.globalAlpha = alpha * (1 - i / 14) ** 1.6 * 0.9;
					ctx.strokeStyle = sp.L.color;
					ctx.lineWidth = 3.4 * (1 - (i / 14) * 0.8);
					ctx.beginPath();
					ctx.moveTo(prev[0], prev[1]);
					ctx.lineTo(pt[0], pt[1]);
					ctx.stroke();
				}
				prev = pt;
				if (!prev) break;
			}
			const h = screen(...along(sp.L.main, sp.L.d, wrap(headF)));
			if (h) {
				ctx.globalAlpha = alpha * 0.6;
				ctx.fillStyle = sp.L.color;
				ctx.shadowColor = sp.L.color;
				ctx.shadowBlur = 10;
				ctx.beginPath();
				ctx.arc(h[0], h[1], 5, 0, 7);
				ctx.fill();
				ctx.shadowBlur = 0;
				ctx.globalAlpha = alpha;
				ctx.fillStyle = colors.core;
				ctx.beginPath();
				ctx.arc(h[0], h[1], 2.4, 0, 7);
				ctx.fill();
			}
		}
		sparks = sparks.filter((sp) => clock - sp.born < sp.life);
		const inTheme = [...all.values()].filter((L) => L.inTheme);
		const built = inTheme.length > 0 && t > Math.max(...inTheme.map((L) => L.win.start + L.win.dur));
		if (!reduced && built && !map.isMoving() && clock >= nextSpark) {
			if (sparks.length < 4) spawnSpark();
			nextSpark = clock + 0.9 + Math.random() * 1.8;
		}
		if (!reduced && built && clock >= nextGlint) {
			const vis = stars.filter((s) => s.v > 0.5);
			if (vis.length) {
				const st = vis[Math.floor(Math.random() * vis.length)];
				if (t > st.born + T.STAR_LIFE) st.glint = t;
			}
			nextGlint = clock + 2.5 + Math.random() * 4;
		}
		// Labels: placed once the lines are drawn and the map is still; they fade in.
		if (!labelled && t >= labelsAt && !map.isMoving()) placeLabels();
		const lf = easeInOutSine(clamp01((t - placedAt) / T.LABEL_FADE));
		ctx.textBaseline = 'middle';
		for (const b of placed) {
			ctx.save();
			ctx.translate(b.c[0], b.c[1]);
			ctx.rotate(Math.atan2(b.t[1], b.t[0]));
			ctx.globalAlpha = lf * b.L.v;
			ctx.lineWidth = 3;
			ctx.strokeStyle = colors.sea;
			ctx.lineJoin = 'round';
			const g = opts.glyph(b.L.planet),
				s = ` ${opts.short(b.L.kind)}${pair ? (b.L.second ? '²' : '¹') : ''}`;
			ctx.font = `600 17px ${colors.sans}`;
			const gw = ctx.measureText(g).width;
			ctx.font = `600 12px ${colors.sans}`;
			const x0 = -(gw + ctx.measureText(s).width) / 2;
			ctx.fillStyle = b.L.color;
			ctx.textAlign = 'left';
			ctx.font = `600 17px ${colors.sans}`;
			ctx.strokeText(g, x0, 1);
			ctx.fillText(g, x0, 1);
			ctx.font = `600 12px ${colors.sans}`;
			ctx.strokeText(s, x0 + gw, 0);
			ctx.fillText(s, x0 + gw, 0);
			ctx.restore();
		}
		ctx.globalAlpha = 1;
	}
	raf = requestAnimationFrame(frame);
	const seen = new IntersectionObserver(([e]) => {
		onScreen = e.isIntersecting;
		if (onScreen && !raf && !dead) {
			last = 0;
			raf = requestAnimationFrame(frame);
		}
	});
	seen.observe(box);

	return {
		setLines,
		show,
		pick,
		unpick,
		clear,
		setProjection,
		drawn,
		get projection() {
			return proj;
		},
		async snapshot() {
			// A resting overlay (the map off screen, its labels perhaps not yet faded in) is drawn once more, finished.
			if (!raf) {
				settledFrame = true;
				frame();
				settledFrame = false;
			}
			// MapLibre's canvas keeps its pixels only for the frame being drawn: read it in that frame.
			const gl = map.getCanvas();
			const url = await new Promise<string>((resolve) => {
				map.once('render', () => resolve(gl.toDataURL('image/png')));
				map.triggerRepaint();
			});
			const img = new Image();
			img.src = url;
			await img.decode();
			const out = document.createElement('canvas');
			out.width = gl.width;
			out.height = gl.height;
			const c = out.getContext('2d')!;
			c.drawImage(img, 0, 0);
			c.drawImage(canvas, 0, 0, out.width, out.height);
			return out;
		},
		destroy() {
			dead = true;
			cancelAnimationFrame(raf);
			seen.disconnect();
			sizer.disconnect();
			themeWatch.disconnect();
			ml.removeProtocol('pmtiles');
			map.remove();
			canvas.remove();
		}
	};
}

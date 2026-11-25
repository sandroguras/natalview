// Lab: the astrocartography map on MapLibre, with a basemap file hosted here (no map service is asked for anything).
// MapLibre draws the map (a globe when far, flat when close), the country glow, the lines (traced by a laser with a
// line gradient) and the city outline. A canvas over it draws what lives in screen pixels: laser tips, stars, sparks
// and the labels, placed clear of each other. Data: an invented birth (see data.js).
import { Map as MLMap, NavigationControl, addProtocol } from './vendor/maplibre-gl.mjs';

const { DATA, NAMES, URBAN } = window.MOCK;
const protocol = new window.pmtiles.Protocol();
addProtocol('pmtiles', protocol.tile);

const GLYPH = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆', pluto: '♇' };
const PLANET = { sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto' };
const KIND = { asc: 'rising', dsc: 'setting', mc: 'overhead', ic: 'underfoot' };
const SHORT = { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' };
const THEMES = [['overall', 'Best overall'], ['love', 'Love'], ['career', 'Career'], ['home', 'Home & calm'], ['luck', 'Luck & growth'], ['creative', 'Creativity']];
const GIST = {
	'sun-asc': 'you may feel more visible and confident', 'sun-dsc': 'strong partners and collaborators tend to shape you', 'sun-mc': 'work and public life may shine', 'sun-ic': 'home and roots may become the centre',
	'moon-asc': 'feelings open up, and people find you easy to approach', 'moon-dsc': 'close bonds may feel warm and nurturing', 'moon-mc': 'work with people and care may come forward', 'moon-ic': 'a strong sense of home and belonging',
	'mercury-asc': 'a quick, curious mind and easy contacts', 'mercury-dsc': 'partners of the mind, good for agreements', 'mercury-mc': 'words and ideas may get you noticed', 'mercury-ic': 'a busy, thoughtful home life',
	'venus-asc': 'ease, charm and enjoying life', 'venus-dsc': 'love and partnership may come easier', 'venus-mc': 'work may take on grace, and being liked helps', 'venus-ic': 'a beautiful, peaceful home',
	'mars-asc': 'energy and drive rise, tempers too', 'mars-dsc': 'passionate bonds that can turn to friction', 'mars-mc': 'ambition pushes work forward', 'mars-ic': 'a lively, sometimes tense home',
	'jupiter-asc': 'optimism, generosity and good luck', 'jupiter-dsc': 'helpful, generous people come into your life', 'jupiter-mc': 'career growth and opportunity', 'jupiter-ic': 'an abundant, welcoming home',
	'saturn-asc': 'life asks for effort and patience', 'saturn-dsc': 'weighty, lasting commitments', 'saturn-mc': 'slow, solid career progress', 'saturn-ic': 'home duties, roots that grow slowly',
	'uranus-asc': 'freedom, change and surprise', 'uranus-dsc': 'unusual bonds that need room', 'uranus-mc': 'unexpected turns in work', 'uranus-ic': 'a changeable home life',
	'neptune-asc': 'dreamy, imaginative and sensitive', 'neptune-dsc': 'romantic ideals, best with clear eyes', 'neptune-mc': 'art, music or healing in your work', 'neptune-ic': 'home as a peaceful retreat',
	'pluto-asc': 'intensity and deep change', 'pluto-dsc': 'intense, transforming bonds', 'pluto-mc': 'power and big stakes in your career', 'pluto-ic': 'deep change that starts at home'
};
const LINES = new Map(DATA.lines.map((l) => [l.key, l]));
const flag = (c) => String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => matchMedia('(max-width: 53.75em)').matches;
const where = (w, city) => (w.km < 15 ? `runs through ${city}` : `${w.km} km ${w.side} of ${city}`);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeInOutSine = (x) => 0.5 - Math.cos(Math.PI * x) / 2;
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** The wheel's timings (src/lib/wheel/timeline.ts) for the map's build. */
const T = { LINE_START: 150, LINE_DUR: 700, AFTERGLOW: 900, LABEL_FADE: 400, STAR_LIFE: 1100, RETRACE_DUR: 700, RETRACE_GAP: 140, OUTLINE_DUR: 900 };
const GROUPS = { STAGGER: 90, CURVES_AFTER: 380 };
/** Straight lines (MC, IC) first, a beat apart; the curved ones (AS, DS) a moment later, the same way. */
function lineSchedule(keys) {
	const straight = keys.filter((k) => /-(mc|ic)$/.test(k)), curved = keys.filter((k) => !/-(mc|ic)$/.test(k));
	const starts = new Map();
	straight.forEach((k, i) => starts.set(k, T.LINE_START + i * GROUPS.STAGGER));
	const c0 = T.LINE_START + (straight.length ? GROUPS.CURVES_AFTER : 0);
	curved.forEach((k, i) => starts.set(k, c0 + i * GROUPS.STAGGER));
	return { starts, end: keys.length ? Math.max(...starts.values()) + T.LINE_DUR : T.LINE_START };
}
/** How many countries the table lists (fewer on a phone); the map shows only those. */
const listed = () => (phone() ? 6 : 8);
/** The theme's lines: those within 350 km of its listed cities. */
function themeLines(t, n = listed()) {
	const keys = new Set();
	for (const c of t.countries.slice(0, n)) for (const city of c.cities) for (const w of city.why) if (w.km < 350) keys.add(w.key);
	return [...keys];
}
/** Every fitting city, best first; at rest one star per neighbourhood (`rest`). */
function themeCities(t, n = listed()) {
	const all = t.countries.slice(0, n).flatMap((c) => c.cities.map((city) => ({ ...city, code: c.code }))).sort((a, b) => b.s - a.s);
	const kept = [];
	for (const c of all) {
		c.rest = !kept.some((k) => Math.hypot((k.lon - c.lon) * Math.cos((c.lat * Math.PI) / 180), k.lat - c.lat) < 1.8);
		if (c.rest) kept.push(c);
	}
	return all;
}

/** A line as one north-to-south path of [lon, lat], joined across the 180° meridian, dense enough for the globe. */
function lineCoords(l) {
	let runs = l.runs.map((r) => r.map(([x, y]) => [x, -y]));
	if (runs[0][0][1] < runs.at(-1).at(-1)[1]) { runs.reverse(); runs.forEach((r) => r.reverse()); }
	const parts = [];
	for (const r of runs) {
		const prev = parts.at(-1);
		if (prev && Math.abs(Math.abs(prev.at(-1)[0]) - 180) < 1e-6 && Math.abs(prev.at(-1)[1] - r[0][1]) < 1e-6) {
			const shift = prev.at(-1)[0] - r[0][0];
			prev.push(...r.slice(1).map(([x, y]) => [x + shift, y]));
		} else parts.push(r.slice());
	}
	// Meridians come as two points: give them one point per degree, so the globe bends them. Curves come every half
	// degree of latitude: a spline through those points keeps them round at city zoom.
	return parts.map((p) => {
		if (p.length > 2) return smooth(p, 4);
		const [[x, y0], [, y1]] = p; const n = Math.ceil(Math.abs(y1 - y0)); return Array.from({ length: n + 1 }, (_, i) => [x, y0 + ((y1 - y0) * i) / n]);
	});
}
function smooth(p, k) {
	const out = [p[0]];
	for (let i = 0; i < p.length - 1; i++) {
		const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
		for (let j = 1; j <= k; j++) {
			const t = j / k, t2 = t * t, t3 = t2 * t;
			out.push([0, 1].map((m) => 0.5 * (2 * b[m] + (-a[m] + c[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (-a[m] + 3 * b[m] - 3 * c[m] + d[m]) * t3)));
		}
	}
	return out;
}
/** Cumulative length along a path in Mercator units (what MapLibre's line-progress measures). */
const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * Math.PI) / 360)) / (2 * Math.PI);
function measure(path) {
	const d = [0];
	for (let i = 1; i < path.length; i++) d.push(d[i - 1] + Math.hypot((path[i][0] - path[i - 1][0]) / 360, mercY(path[i][1]) - mercY(path[i - 1][1])));
	return d;
}
function along(path, d, f) {
	const target = f * d.at(-1);
	let i = 1; while (i < d.length - 1 && d[i] < target) i++;
	const seg = d[i] - d[i - 1] || 1, t = (target - d[i - 1]) / seg;
	return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t];
}

const placesFilter = ['<=', ['get', 'rank'], ['step', ['zoom'], 1, 4, 3, 5, 5, 6, 7, 7, 9]];
/** The basemap's look, in the site's two themes. */
function styleFor(theme, proj) {
	const c = theme === 'dark'
		? { space: '#060509', sea: '#13101f', land: '#26213a', border: '#4a4260', state: '#332d46', river: '#181525', label: '#8f84a3', halo: '#0f0d18', fit: '#cda85f', atmo: '#2a2440' }
		: { space: '#e4d8bf', sea: '#f6f0e3', land: '#ddd0b6', border: '#bba98a', state: '#cfc0a2', river: '#ebe2cf', label: '#7a6c55', halo: '#f3ecdd', fit: '#b0761f', atmo: '#efe4cf' };
	const here = (p) => new URL(p, location.href).href;
	return {
		version: 8,
		glyphs: here('fonts/') + '{fontstack}/{range}.pbf',
		projection: { type: proj },
		sky: { 'sky-color': c.space, 'horizon-color': c.atmo, 'fog-color': c.atmo, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 4, 0.6, 6, 0] },
		sources: {
			base: { type: 'vector', url: 'pmtiles://' + here('basemap.pmtiles'), promoteId: { countries: 'code' }, attribution: 'Natural Earth' },
			world: { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[-180, -86], [180, -86], [180, 86], [-180, 86], [-180, -86]]] } } }
		},
		layers: [
			{ id: 'space', type: 'background', paint: { 'background-color': c.space } },
			{ id: 'sea', type: 'fill', source: 'world', paint: { 'fill-color': c.sea } },
			{ id: 'land', type: 'fill', source: 'base', 'source-layer': 'land', paint: { 'fill-color': c.land } },
			{ id: 'islands', type: 'fill', source: 'base', 'source-layer': 'islands', paint: { 'fill-color': c.land } },
			{ id: 'countries', type: 'fill', source: 'base', 'source-layer': 'countries', paint: { 'fill-color': c.fit, 'fill-opacity': ['coalesce', ['feature-state', 'glow'], 0] } },
			{ id: 'lakes', type: 'fill', source: 'base', 'source-layer': 'lakes', paint: { 'fill-color': c.sea } },
			{ id: 'rivers', type: 'line', source: 'base', 'source-layer': 'rivers', minzoom: 4, paint: { 'line-color': c.river, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.4, 9, 1.4] } },
			{ id: 'states', type: 'line', source: 'base', 'source-layer': 'states', minzoom: 4, paint: { 'line-color': c.state, 'line-width': 0.7, 'line-dasharray': [3, 2] } },
			{ id: 'borders', type: 'line', source: 'base', 'source-layer': 'borders', paint: { 'line-color': c.border, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 8, 1.3] } },
			{ id: 'places', type: 'symbol', source: 'base', 'source-layer': 'places', minzoom: 3.5,
				filter: placesFilter,
				layout: { 'symbol-sort-key': ['get', 'rank'], 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 3.5, 10, 9, 13], 'text-padding': 4 },
				paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.2 } }
		]
	};
}

/** The map: MapLibre for the map and the lines, a canvas over it for what lives in screen pixels. */
function makeMap(box, opts) {
	const theme = () => document.documentElement.dataset.theme;
	let proj = 'mercator';
	const map = new MLMap({
		container: box, style: styleFor(theme(), proj), center: [20, 25], zoom: 1.4, minZoom: -1, maxZoom: 13, attributionControl: { compact: true },
		dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: true
	});
	map.touchZoomRotate.disableRotation();
	map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');
	const canvas = document.createElement('canvas'); canvas.className = 'overlay'; box.appendChild(canvas);
	const ctx = canvas.getContext('2d');
	let W = 1, H = 1, dpr = 1;
	const resize = () => { const r = box.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; };
	new ResizeObserver(() => { resize(); map.resize(); }).observe(box); resize();

	let t0 = performance.now(), clock = 0, last = 0;
	let lines = [], stars = [], countries = [], sparks = [], placed = [], picked = null, lit = null, outline = null, nextSpark = 3, nextGlint = 4, labelsAt = Infinity, labelled = false, ready = false, theme0 = '';
	const now = () => performance.now() - t0;
	// Paint values as last set, so an unchanged one is not sent again (each change makes MapLibre redraw).
	let painted = new Map(), flight = 0;
	const paint = (layer, prop, value) => { const k = layer + '|' + prop, v = JSON.stringify(value); if (painted.get(k) === v) return; painted.set(k, v); map.setPaintProperty(layer, prop, value); };

	// A point's place on screen, or null when the globe hides it. `margin` (degrees) also hides what sits within that
	// much of the rim: a point is kept only if the point that far beyond it, away from the view's centre, still shows.
	const R = Math.PI / 180;
	// MapLibre's own test, the one its markers use (not public API, fine for the lab).
	const hidden = (lon, lat) => { const tr = map._camera?.transform ?? map.transform; return tr?.isLocationOccluded ? tr.isLocationOccluded({ lng: lon, lat }) : false; };
	const screen = (lon, lat, margin = 0) => {
		if (proj === 'globe' && map.getZoom() < 7) {
			if (hidden(lon, lat)) return null;
			if (margin) {
				const c = map.getCenter(), v = (lo, la) => [Math.cos(la * R) * Math.cos(lo * R), Math.cos(la * R) * Math.sin(lo * R), Math.sin(la * R)];
				const cv = v(c.lng, c.lat), pv = v(lon, lat), d = cv[0] * pv[0] + cv[1] * pv[1] + cv[2] * pv[2];
				const u = pv.map((x, i) => x - d * cv[i]), n = Math.hypot(...u);
				if (n > 1e-9) {
					const a = Math.acos(Math.max(-1, Math.min(1, d))) + margin * R, q = cv.map((x, i) => Math.cos(a) * x + (Math.sin(a) * u[i]) / n);
					if (hidden(Math.atan2(q[1], q[0]) / R, Math.asin(Math.max(-1, Math.min(1, q[2]))) / R)) return null;
				}
			}
		}
		const p = map.project([lon, lat]); return [p.x, p.y];
	};
	const worldPx = () => 512 * 2 ** map.getZoom();
	/** A smooth zoom-out-and-in flight (van Wijk & Nuij, as MapLibre's flyTo), 1.5–3.4 s like the mockup's. */
	const RHO = 1.7;
	function flyTo(center, zoom) {
		if (reduced) return map.jumpTo({ center, zoom });
		const c0 = map.getCenter(), z0 = map.getZoom(), ws = 512 * 2 ** z0;
		const merc = (lon, lat) => [((lon + 180) / 360) * ws, mercY(lat) * -ws];
		const a = merc(c0.lng, c0.lat), b = merc(center[0] ?? center.lng, center[1] ?? center.lat);
		let dx = Math.abs(b[0] - a[0]); dx = Math.min(dx, ws - dx);
		const u1 = Math.hypot(dx, b[1] - a[1]), w0 = Math.max(W, H), w1 = w0 / 2 ** (zoom - z0);
		let S;
		if (u1 < 1) S = Math.abs(Math.log(w1 / w0)) / RHO;
		else {
			const r = (i) => { const w = i ? w1 : w0, bb = (w1 * w1 - w0 * w0 + (i ? -1 : 1) * RHO ** 4 * u1 * u1) / (2 * w * RHO * RHO * u1); return Math.log(Math.sqrt(bb * bb + 1) - bb); };
			S = (r(1) - r(0)) / RHO;
		}
		const duration = Math.max(1500, Math.min(3400, 1000 * S * 0.85));
		map.flyTo({ center, zoom, curve: RHO, duration, essential: true });
	}
	const worldZoom = () => proj === 'globe' ? Math.log2((0.9 * Math.min(W, H) * Math.PI) / 512) : Math.log2(Math.max(W / 512, H / 400));

	function addLayers() {
		painted = new Map();
		for (const L of lines) {
			L.color = css(`--p-${L.planet}`);
			map.addSource(`ln-${L.key}`, { type: 'geojson', lineMetrics: true, data: { type: 'Feature', geometry: { type: 'MultiLineString', coordinates: L.paths } } });
			map.addLayer({ id: `ag-${L.key}`, type: 'line', source: `ln-${L.key}`, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': L.color, 'line-width': 6, 'line-blur': 5, 'line-opacity': 0 } });
			map.addLayer({ id: `ln-${L.key}`, type: 'line', source: `ln-${L.key}`, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': 2, 'line-gradient': ['step', ['line-progress'], 'rgba(0,0,0,0)', 0, 'rgba(0,0,0,0)'] } });
			L.drawn = -1; L.glowShown = -1;
		}
		const none = { type: 'FeatureCollection', features: [] };
		map.addSource('outline', { type: 'geojson', lineMetrics: true, data: none });
		map.addSource('outline-area', { type: 'geojson', data: none });
		map.addLayer({ id: 'outline-fill', type: 'fill', source: 'outline-area', paint: { 'fill-color': css('--fit'), 'fill-opacity': 0 } });
		map.addLayer({ id: 'outline-glow', type: 'line', source: 'outline', paint: { 'line-color': css('--fit'), 'line-width': 6, 'line-blur': 5, 'line-opacity': 0 } });
		map.addLayer({ id: 'outline-line', type: 'line', source: 'outline', layout: { 'line-join': 'round' }, paint: { 'line-width': 2, 'line-gradient': ['step', ['line-progress'], 'rgba(0,0,0,0)', 0, 'rgba(0,0,0,0)'] } });
		if (outline) { map.getSource('outline').setData(outline.ring); map.getSource('outline-area').setData(outline.area); }
		if (picked) map.setFilter('places', ['all', placesFilter, ['!=', ['get', 'name'], picked.name]]);
		for (const co of countries) co.shown = -1;
	}
	map.on('style.load', () => { ready = true; addLayers(); });
	// The theme switch: the map's own look follows, our layers come back on top.
	new MutationObserver(() => { if (theme() !== theme0 && ready) { theme0 = theme(); ready = false; map.setStyle(styleFor(theme0, proj)); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	theme0 = theme();

	/** The theme: each line traced by a laser (two groups), then the cities ignite as their rows land in the list. */
	function show(themeKey, sched) {
		const t = DATA[themeKey], keys = themeLines(t), cities = themeCities(t), best = cities[0].s, sch = lineSchedule(keys);
		if (ready) for (const L of lines) { map.removeLayer(`ln-${L.key}`); map.removeLayer(`ag-${L.key}`); map.removeSource(`ln-${L.key}`); }
		if (ready && map.getLayer('outline-line')) for (const id of ['outline-line', 'outline-glow', 'outline-fill']) map.removeLayer(id);
		if (ready && map.getSource('outline')) { map.removeSource('outline'); map.removeSource('outline-area'); }
		if (ready) map.setFilter('places', placesFilter);
		for (const co of countries) if (ready) map.setFeatureState({ source: 'base', sourceLayer: 'countries', id: co.code }, { glow: 0 });
		flight++; t0 = performance.now(); clock = 0; picked = null; lit = null; outline = null; sparks = []; nextSpark = 3; nextGlint = 5; placed = []; labelled = false;
		lines = keys.map((key) => {
			const l = LINES.get(key), paths = lineCoords(l);
			const main = paths.reduce((a, b) => (b.length > a.length ? b : a));
			return { key, planet: l.planet, kind: l.kind, paths, main, d: measure(main), color: css(`--p-${l.planet}`), win: { start: sch.starts.get(key), dur: T.LINE_DUR }, v: 1, retrace: null };
		});
		let order = 0;
		stars = cities.map((c) => {
			const i = c.rest ? order++ : 0;
			return { c, sz: 0.75 + 0.55 * Math.min(1, c.s / best), born: c.rest ? sched.cityAt.get(c.name) ?? sched.end + i * 60 : Infinity, glint: -1e9, tw: Math.random() * 6, v: c.rest ? 1 : 0 };
		});
		const bestScore = t.countries[0].score;
		countries = t.countries.filter((c) => sched.countryAt.has(c.code)).map((c) => ({ code: c.code, level: 0.1 + 0.22 * Math.min(1, c.score / bestScore), born: sched.countryAt.get(c.code), v: 1, shown: -1 }));
		labelsAt = sch.end;
		if (ready) addLayers();
	}

	/** A city picked: a flight into it, as from space; on landing its lines re-traced, its outline traced, its star flaring. */
	function pick(themeKey, code, name) {
		const c = DATA[themeKey].countries.find((x) => x.code === code); if (!c) return;
		const city = (name && c.cities.find((x) => x.name === name)) || c.cities[0];
		picked = { ...city, code };
		lit = [...new Set(city.why.filter((w) => w.km < 350).map((w) => w.key))];
		const R = Math.PI / 180;
		const ring = URBAN[city.name] ?? Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * 2 * Math.PI; return [city.lon + (0.09 * Math.cos(a)) / Math.cos((city.lat * Math.PI) / 180), city.lat + 0.09 * Math.sin(a)]; });
		const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
		let A = 0, cx = 0, cy = 0;
		for (let i = 0; i < ring.length - 1; i++) { const [x1, y1] = ring[i], [x2, y2] = ring[i + 1], k = x1 * y2 - x2 * y1; A += k; cx += (x1 + x2) * k; cy += (y1 + y2) * k; }
		const centre = Math.abs(A) > 1e-12 ? [cx / (3 * A), cy / (3 * A)] : [city.lon, city.lat];
		const pad = Math.min(W, H) * 0.2, k = Math.cos(city.lat * R);
		const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
		const fit = (bx) => map.cameraForBounds([[bx[0], bx[1]], [bx[2], bx[3]]], { padding: pad });
		let cam = fit(box);
		const zCity = cam.zoom;
		// Each lit line's nearest point to the city, nearest line first; zoom out for them up to about 6×, for the
		// nearest one up to 8×.
		const near = lines.filter((L) => lit.includes(L.key)).map((L) => {
			let best = null, bd = Infinity;
			for (const path of L.paths) for (const q of path) { const dd = Math.hypot((q[0] - city.lon) * k, q[1] - city.lat); if (dd < bd) { bd = dd; best = q; } }
			return { q: best, d: bd };
		}).filter((x) => x.q).sort((a, b) => a.d - b.d);
		for (const [i, { q }] of near.entries()) {
			const bx = [Math.min(box[0], q[0]), Math.min(box[1], q[1]), Math.max(box[2], q[0]), Math.max(box[3], q[1])];
			const next = fit(bx);
			if (next.zoom < zCity - (i === 0 ? 3 : 2.5)) break;
			box.splice(0, 4, ...bx); cam = next;
		}
		const geo = { ring: { type: 'Feature', geometry: { type: 'LineString', coordinates: ring } }, area: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] } } };
		if (ready) {
			map.getSource('outline').setData(geo.ring); map.getSource('outline-area').setData(geo.area); paint('outline-fill', 'fill-opacity', 0); paint('outline-line', 'line-gradient', ['step', ['line-progress'], 'rgba(0,0,0,0)', 0, 'rgba(0,0,0,0)']);
			// Our own name goes inside the outline, so the basemap's label for the city steps aside.
			map.setFilter('places', ['all', placesFilter, ['!=', ['get', 'name'], city.name]]);
		}
		placed = []; labelled = false; labelsAt = Infinity;
		const at = now(), my = ++flight;
		outline = { ...geo, centre, name: city.name, win: { start: Infinity, dur: T.OUTLINE_DUR } };
		// On landing (only if this pick still stands: another pick or "All places" stops the flight midway).
		map.once('moveend', () => {
			if (my !== flight) return;
			const land = now();
			for (const [i, L] of lines.filter((L) => lit.includes(L.key)).entries()) {
				// The on-screen stretch of the line, as fractions of its length.
				let f0 = 1, f1 = 0;
				for (let j = 0; j <= 2000; j++) { const f = j / 2000, q = screen(...along(L.main, L.d, f)); if (q && q[0] >= 0 && q[0] <= W && q[1] >= 0 && q[1] <= H) { f0 = Math.min(f0, f); f1 = Math.max(f1, f); } }
				L.retrace = f1 > f0 ? { start: land - 200 + i * T.RETRACE_GAP, dur: T.RETRACE_DUR, f0, f1 } : null;
			}
			for (const st of stars) if (st.c.code === code && st.c.name === city.name) { if (st.born > at) st.born = land - 300; else st.glint = land; }
			if (outline) outline.win.start = land - 100;
			labelsAt = land + 400;
		});
		flyTo(cam.center, Math.min(cam.zoom, 12.5));
		return city;
	}
	function unpick(lon) {
		flight++; picked = null; lit = null; outline = null; placed = []; labelled = false; labelsAt = now() + 1800;
		for (const L of lines) L.retrace = null;
		if (ready) { for (const id of ['outline', 'outline-area']) map.getSource(id).setData({ type: 'FeatureCollection', features: [] }); map.setFilter('places', placesFilter); }
		flyTo([lon, 25], worldZoom());
	}

	// Taps: the star nearest the finger (16 px), else the lit country under it.
	map.on('click', (e) => {
		let best = null, bd = 16;
		for (const st of stars) if (st.v > 0.5) { const p = screen(st.c.lon, st.c.lat); if (!p) continue; const d = Math.hypot(p[0] - e.point.x, p[1] - e.point.y); if (d < bd) { bd = d; best = st.c; } }
		if (best) return opts.onPick?.(best.code, best.name);
		if (picked) return;
		const f = map.queryRenderedFeatures(e.point, { layers: ['countries'] }).find((x) => countries.some((co) => co.code === x.id && co.shown > 0.05));
		if (f) opts.onPick?.(f.id);
	});
	map.on('movestart', () => { placed = []; labelled = false; });
	map.on('moveend', () => { if (now() > labelsAt - 1) placeLabels(); });
	// Once the map has settled (tiles drawn, its own names placed), place the labels once more against those names.
	map.on('idle', () => { if (relabel && labelled) placeLabels(true); });

	/** Labels along their lines, clear of the stars, of the other lines and of each other (screen pixels). */
	function placeLabels(settled = false) {
		relabel = !settled;
		placed = [];
		// Wait for the tiles, so the basemap's place names are there to keep clear of.
		if (!map.areTilesLoaded()) { labelsAt = now() + 150; return; }
		const segs = new Map();
		for (const L of lines) {
			if (picked && !lit.includes(L.key)) continue;
			const list = [];
			for (const path of L.paths) { let prev = null; for (const [lon, lat] of path) { const p = screen(lon, lat, 18); if (prev && p && Math.abs(p[0] - prev[0]) < W) list.push([prev, p]); prev = p; } }
			segs.set(L.key, list);
		}
		const starPx = [];
		for (const st of stars) { if (!(picked ? st.c.name === picked.name : st.c.rest)) continue; const p = screen(st.c.lon, st.c.lat); if (p) starPx.push([p[0], p[1], 6 * st.sz + 4]); }
		const local = (b, q) => [(q[0] - b.c[0]) * b.t[0] + (q[1] - b.c[1]) * b.t[1], (q[0] - b.c[0]) * b.n[0] + (q[1] - b.c[1]) * b.n[1]];
		const corners = (b) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [b.c[0] + b.t[0] * b.hw * u + b.n[0] * b.hh * v, b.c[1] + b.t[1] * b.hw * u + b.n[1] * b.hh * v]);
		const hits = (b, a, c, pad) => {
			const p0 = local(b, a), p1 = local(b, c), d = [p1[0] - p0[0], p1[1] - p0[1]]; let lo = 0, hi = 1;
			for (const [pp, qq] of [[-d[0], p0[0] + b.hw + pad], [d[0], b.hw + pad - p0[0]], [-d[1], p0[1] + b.hh + pad], [d[1], b.hh + pad - p0[1]]]) {
				if (pp === 0) { if (qq < 0) return false; continue; }
				const r = qq / pp; if (pp < 0) { if (r > hi) return false; if (r > lo) lo = r; } else { if (r < lo) return false; if (r < hi) hi = r; }
			}
			return true;
		};
		const overlap = (A, B) => { for (const ax of [A.t, A.n, B.t, B.n]) { const pa = corners(A).map((q) => q[0] * ax[0] + q[1] * ax[1]), pb = corners(B).map((q) => q[0] * ax[0] + q[1] * ax[1]); if (Math.max(...pa) + 2 < Math.min(...pb) || Math.max(...pb) + 2 < Math.min(...pa)) return false; } return true; };
		// On the globe: its disc on screen (the view's centre and the farthest point straight up that still shows).
		let disc = null;
		if (proj === 'globe' && map.getZoom() < 7) {
			const c = map.getCenter(), cp = map.project(c);
			// Along the meridian away from the nearer pole, so the search never runs past it.
			const dir = c.lat >= 0 ? -1 : 1;
			let lo = 0, hi = 100;
			for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (Math.abs(c.lat + dir * m) <= 90 && !hidden(c.lng, c.lat + dir * m)) lo = m; else hi = m; }
			const top = map.project([c.lng, c.lat + dir * lo]);
			if (top) disc = { x: cp.x, y: cp.y, r: Math.hypot(top.x - cp.x, top.y - cp.y) };
		}
		const outside = (b) => corners(b).some(([x, y]) => x < 6 || y < 6 || x > W - 6 || y > H - 6 || (x > W - 64 && y > H - 130) || (disc && Math.hypot(x - disc.x, y - disc.y) > disc.r - 8));
		// The basemap's own place names count as obstacles too.
		ctx.font = `400 12px ${css('--sans')}`;
		const names = map.getLayer('places') ? map.queryRenderedFeatures({ layers: ['places'] }).flatMap((f) => {
			const p = screen(...f.geometry.coordinates); if (!p) return [];
			return [{ c: [p[0], p[1]], t: [1, 0], n: [0, 1], hw: ctx.measureText(f.properties.name).width / 2 + 2, hh: 8 }];
		}) : [];
		// The picked city's outline is an obstacle like a line.
		const ringSegs = [];
		if (outline) { let prev = null; for (const [lon, lat] of outline.ring.geometry.coordinates) { const p = screen(lon, lat); if (prev && p) ringSegs.push([prev, p]); prev = p; } }
		for (const L of lines) {
			if (!segs.has(L.key)) continue;
			ctx.font = `600 17px ${css('--sans')}`; const gw = ctx.measureText(GLYPH[L.planet]).width;
			ctx.font = `600 12px ${css('--sans')}`;
			const hw = (gw + ctx.measureText(` ${SHORT[L.kind]}`).width) / 2 + 3, hh = 10;
			const want = L.kind === 'mc' ? 0.22 : L.kind === 'ic' ? 0.82 : 0.45;
			const cands = [];
			for (const [a, b] of segs.get(L.key)) {
				const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.5) continue;
				for (let i = 0, n = Math.max(1, Math.round(len / 14)); i < n; i++) {
					const f = (i + 0.5) / n, q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
					if (q[0] < 20 || q[0] > W - 20 || q[1] < 20 || q[1] > H - 20) continue;
					let t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
					if (t[0] < -1e-6 || (Math.abs(t[0]) < 1e-6 && t[1] > 0)) t = [-t[0], -t[1]];
					cands.push({ q, t, n: [-t[1], t[0]] });
				}
			}
			cands.sort((A, B) => Math.abs(A.q[1] / H - want) - Math.abs(B.q[1] / H - want));
			let best = null, bestScore = Infinity;
			for (const c of cands.slice(0, 400)) {
				const room = (side) => { const dx = c.n[0] * side, dy = c.n[1] * side; let m = 80; for (const [key, list] of segs) { if (key === L.key) continue; for (const [a, b] of list) { const ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue; const wx = a[0] - c.q[0], wy = a[1] - c.q[1], tr = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den; if (tr > 0 && tr < m && u >= 0 && u <= 1) m = tr; } } return m; };
				for (const { sd, rm } of [1, -1].map((sd) => ({ sd, rm: room(sd) })).sort((x, y) => y.rm - x.rm)) {
					const box = { c: [c.q[0] + c.n[0] * sd * (hh + 3), c.q[1] + c.n[1] * sd * (hh + 3)], t: c.t, n: c.n, hw, hh };
					if (outside(box) || placed.some((o) => overlap(box, o))) continue;
					let bad = 0;
					for (const [x, y, r] of starPx) { const lq = local(box, [x, y]); if (Math.abs(lq[0]) < hw + r && Math.abs(lq[1]) < hh + r) bad += 3; }
					for (const [key, list] of segs) { if (key === L.key) continue; for (const [a, b] of list) if (hits(box, a, b, 3)) { bad += 4; break; } }
					for (const [a, b] of ringSegs) if (hits(box, a, b, 3)) { bad += 3; break; }
					for (const o of names) if (overlap(box, o)) bad += 6;
					const score = bad * 1000 + Math.abs(c.q[1] / H - want) * 100 + (rm < 40 ? 20 : 0);
					if (score < bestScore) { bestScore = score; best = { ...box, L }; }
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
		placedSig = sig; labelled = true;
	}
	let placedAt = 0, placedSig = '', relabel = false;

	const spawnSpark = () => {
		const done = lines.filter((L) => L.v > 0.5 && now() > L.win.start + L.win.dur);
		if (!done.length) return;
		const L = done[Math.floor(Math.random() * done.length)];
		sparks.push({ L, born: clock, life: 2.5 + Math.random() * 3, speed: (110 + Math.random() * 90) * (Math.random() < 0.5 ? -1 : 1), s0: Math.random() });
	};

	function frame() {
		const t = reduced ? Infinity : now();
		const dt = Math.min(0.1, (performance.now() - (last || performance.now())) / 1000); last = performance.now(); clock += dt;
		const ease1 = reduced ? 1 : Math.min(1, dt * 5);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
		if (!ready) return requestAnimationFrame(frame);
		// Lines: the laser's trace (a line gradient up to the tip), the afterglow, and the fade when a city is picked.
		for (const L of lines) {
			const p = t === Infinity ? 1 : easeInOutSine(clamp01((t - L.win.start) / L.win.dur));
			L.v += ((picked ? (lit.includes(L.key) ? 1 : 0) : 1) - L.v) * ease1;
			const rp = L.retrace ? easeInOutSine(clamp01((t - L.retrace.start) / L.retrace.dur)) : 1;
			// While re-tracing, the line shows up to the laser's tip on its on-screen stretch.
			const reF = L.retrace && rp < 1 ? L.retrace.f0 + (L.retrace.f1 - L.retrace.f0) * rp : null;
			const shownP = reF !== null ? Math.round(reF * 4000) / 4000 : Math.round(p * 400) / 400;
			if (shownP !== L.drawn) { L.drawn = shownP; paint(`ln-${L.key}`, 'line-gradient', shownP >= 1 ? ['step', ['line-progress'], L.color, 0, L.color] : ['step', ['line-progress'], L.color, Math.max(1e-4, shownP), 'rgba(0,0,0,0)']); }
			paint(`ln-${L.key}`, 'line-opacity', Math.round((picked ? 1 : 0.85) * L.v * 100) / 100);
			const since = L.retrace ? t - (L.retrace.start + L.retrace.dur) : t - (L.win.start + L.win.dur);
			const glow = t === Infinity || since < 0 || since >= T.AFTERGLOW ? 0 : 1 - since / T.AFTERGLOW;
			const g = Math.round(glow * 0.8 * L.v * 100) / 100;
			paint(`ag-${L.key}`, 'line-opacity', g);
			// The laser's tip while it traces (the build's or a re-trace's).
			const tracing = p > 0 && p < 1 ? p : reF !== null && rp > 0 ? reF : null;
			if (tracing !== null && L.v > 0.05) {
				const q = screen(...along(L.main, L.d, tracing));
				if (q) {
					ctx.globalAlpha = 0.6 * L.v; ctx.fillStyle = L.color; ctx.shadowColor = L.color; ctx.shadowBlur = 12;
					ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, 7); ctx.fill();
					ctx.shadowBlur = 0; ctx.globalAlpha = L.v; ctx.fillStyle = css('--laser-core'); ctx.beginPath(); ctx.arc(q[0], q[1], 2.2, 0, 7); ctx.fill();
				}
			}
		}
		// The picked city's outline: traced like a line, then softly filled; its name inside.
		if (outline) {
			const op = t === Infinity ? 1 : easeInOutSine(clamp01((t - outline.win.start) / outline.win.dur));
			const fit = css('--fit');
			const opS = Math.round(op * 400) / 400;
			paint('outline-line', 'line-gradient', opS >= 1 ? ['step', ['line-progress'], fit, 0, fit] : ['step', ['line-progress'], fit, Math.max(1e-4, opS), 'rgba(0,0,0,0)']);
			const fillIn = t === Infinity ? 1 : easeInOutSine(clamp01((t - outline.win.start - outline.win.dur * 0.6) / 600));
			paint('outline-fill', 'fill-opacity', Math.round(18 * fillIn) / 100);
			const since = t - (outline.win.start + outline.win.dur);
			paint('outline-glow', 'line-opacity', t === Infinity || since < 0 || since >= T.AFTERGLOW ? 0 : Math.round((1 - since / T.AFTERGLOW) * 80) / 100);
			if (fillIn > 0) {
				const far = Math.hypot((outline.centre[0] - picked.lon) * Math.cos(picked.lat * Math.PI / 180), outline.centre[1] - picked.lat) * 111 > 25;
				const s = screen(picked.lon, picked.lat), c = far && s ? [s[0], s[1] - 24] : screen(...outline.centre);
				if (c) {
					ctx.font = `600 15px ${css('--sans')}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
					let y = c[1]; if (s && Math.abs(c[0] - s[0]) < ctx.measureText(outline.name).width / 2 + 10 && Math.abs(c[1] - s[1]) < 20) y = s[1] + (c[1] >= s[1] ? 22 : -22);
					ctx.globalAlpha = fillIn; ctx.lineWidth = 4; ctx.strokeStyle = css('--sea'); ctx.lineJoin = 'round'; ctx.strokeText(outline.name, c[0], y); ctx.fillStyle = css('--ink'); ctx.fillText(outline.name, c[0], y);
				}
			}
		}
		// Countries: lit as their first row lands; a picked city's country stays softly lit, the others fade.
		for (const co of countries) {
			const f = t === Infinity ? 1 : easeInOutSine(clamp01((t - co.born) / 600));
			co.v += ((picked ? (co.code === picked.code ? 0.4 : 0) : 1) - co.v) * ease1;
			const o = Math.round(co.level * f * co.v * 100) / 100;
			if (o !== co.shown) { co.shown = o; map.setFeatureState({ source: 'base', sourceLayer: 'countries', id: co.code }, { glow: o }); }
		}
		// Stars: the sky's four-point star, igniting with the wheel's glint, twinkling, glinting again now and then.
		const fitColor = css('--fit');
		for (const st of stars) {
			st.v += ((picked ? (st.c.name === picked.name ? 1 : 0) : st.c.rest ? 1 : 0) - st.v) * ease1;
			const p = t === Infinity ? 1 : clamp01((t - st.born) / T.STAR_LIFE);
			if (p <= 0 || st.v < 0.02) continue;
			const q = screen(st.c.lon, st.c.lat, 4); if (!q) continue;
			const g2 = t === Infinity ? 0 : clamp01((t - st.glint) / T.STAR_LIFE);
			const flare = Math.sin(Math.PI * (p < 1 ? p : g2 > 0 && g2 < 1 ? g2 : 0));
			const tw = reduced ? 1 : 0.82 + 0.18 * Math.sin(clock * 1.3 + st.tw);
			const big = picked && st.c.name === picked.name ? 1.5 : 1;
			const k = 5 * st.sz * big * easeInOutSine(p) + flare * 9;
			ctx.globalAlpha = Math.min(1, p * 4) * (p < 1 ? 1 : tw) * st.v;
			const halo = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 3.2 * st.sz + flare * 7 + 4);
			halo.addColorStop(0, fitColor); halo.addColorStop(1, 'transparent');
			ctx.globalAlpha *= 0.35 + flare * 0.4; ctx.fillStyle = halo; ctx.fillRect(q[0] - 30, q[1] - 30, 60, 60);
			ctx.globalAlpha = Math.min(1, p * 4) * (p < 1 ? 1 : tw) * st.v;
			ctx.strokeStyle = fitColor; ctx.lineWidth = 1.1 * big; ctx.beginPath(); ctx.moveTo(q[0] - k, q[1]); ctx.lineTo(q[0] + k, q[1]); ctx.moveTo(q[0], q[1] - k); ctx.lineTo(q[0], q[1] + k); ctx.stroke();
			if (big > 1) { ctx.fillStyle = css('--sea'); ctx.beginPath(); ctx.arc(q[0], q[1], 2.6 * st.sz * big, 0, 7); ctx.fill(); }
			ctx.fillStyle = fitColor; ctx.beginPath(); ctx.arc(q[0], q[1], 1.9 * st.sz * big + flare * 0.8, 0, 7); ctx.fill();
		}
		// Sparks with fading tails along the lines, a few at a time.
		ctx.lineCap = 'round';
		for (const sp of sparks) {
			const qq = (clock - sp.born) / sp.life, alpha = qq <= 0 || qq >= 1 ? 0 : Math.sin(Math.PI * qq) ** 1.5;
			if (!alpha || sp.L.v < 0.5) continue;
			const total = sp.L.d.at(-1), wpx = worldPx();
			const headF = sp.s0 + (sp.speed / wpx / total) * (clock - sp.born), tailF = (Math.abs(sp.speed) * 0.75) / wpx / total, dir = Math.sign(sp.speed);
			const wrap = (f) => ((f % 1) + 1) % 1;
			let prev = screen(...along(sp.L.main, sp.L.d, wrap(headF)), 3);
			if (!prev) continue;
			for (let i = 0; i < 14; i++) {
				const pt = screen(...along(sp.L.main, sp.L.d, wrap(headF - dir * tailF * ((i + 1) / 14))));
				if (pt && Math.abs(pt[0] - prev[0]) < 90) {
					ctx.globalAlpha = alpha * (1 - i / 14) ** 1.6 * 0.9; ctx.strokeStyle = sp.L.color; ctx.lineWidth = 3.4 * (1 - (i / 14) * 0.8);
					ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pt[0], pt[1]); ctx.stroke();
				}
				prev = pt; if (!prev) break;
			}
			const h = screen(...along(sp.L.main, sp.L.d, wrap(headF)));
			if (h) { ctx.globalAlpha = alpha * 0.6; ctx.fillStyle = sp.L.color; ctx.shadowColor = sp.L.color; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(h[0], h[1], 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = alpha; ctx.fillStyle = css('--laser-core'); ctx.beginPath(); ctx.arc(h[0], h[1], 2.4, 0, 7); ctx.fill(); }
		}
		sparks = sparks.filter((sp) => clock - sp.born < sp.life);
		const built = lines.length && t > Math.max(...lines.map((L) => L.win.start + L.win.dur));
		if (!reduced && built && !map.isMoving() && clock >= nextSpark) { if (sparks.length < 4) spawnSpark(); nextSpark = clock + 0.9 + Math.random() * 1.8; }
		if (!reduced && built && clock >= nextGlint) { const vis = stars.filter((s) => s.v > 0.5); if (vis.length) { const st = vis[Math.floor(Math.random() * vis.length)]; if (t > st.born + T.STAR_LIFE) st.glint = t; } nextGlint = clock + 2.5 + Math.random() * 4; }
		// Labels: placed once the lines are drawn and the map is still; they fade in.
		if (!labelled && t >= labelsAt && !map.isMoving()) placeLabels();
		const lf = easeInOutSine(clamp01((t - placedAt) / T.LABEL_FADE));
		ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
		for (const b of placed) {
			ctx.save(); ctx.translate(b.c[0], b.c[1]); ctx.rotate(Math.atan2(b.t[1], b.t[0]));
			ctx.globalAlpha = lf * b.L.v; ctx.lineWidth = 3; ctx.strokeStyle = css('--sea'); ctx.lineJoin = 'round';
			ctx.font = `600 17px ${css('--sans')}`; const gw = ctx.measureText(GLYPH[b.L.planet]).width;
			ctx.font = `600 12px ${css('--sans')}`; const tw2 = ctx.measureText(' ' + SHORT[b.L.kind]).width, x0 = -(gw + tw2) / 2;
			ctx.fillStyle = b.L.color; ctx.textAlign = 'left';
			ctx.font = `600 17px ${css('--sans')}`; ctx.strokeText(GLYPH[b.L.planet], x0, 1); ctx.fillText(GLYPH[b.L.planet], x0, 1);
			ctx.font = `600 12px ${css('--sans')}`; ctx.strokeText(' ' + SHORT[b.L.kind], x0 + gw, 0); ctx.fillText(' ' + SHORT[b.L.kind], x0 + gw, 0);
			ctx.restore();
		}
		ctx.globalAlpha = 1;
		requestAnimationFrame(frame);
	}
	requestAnimationFrame(frame);
	function setProj(p) { proj = p; map.setProjection({ type: p }); if (!picked) map.jumpTo({ zoom: worldZoom() }); placed = []; labelled = false; }
	// The compact attribution starts folded.
	map.once('load', () => box.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));
	return { show, pick, unpick, map, setProj, get proj() { return proj; }, set view(v) { map.jumpTo({ center: [v.lon, 25], zoom: worldZoom() }); } };
}

// ---- The page: themes, the table of places, the why panel, all on one timeline with the map.
const app = document.querySelector('.app');
const themesEl = app.querySelector('.themes'), list = app.querySelector('.list'), sub = app.querySelector('.sub'), whySlot = app.querySelector('.whyslot');
let theme = 'overall', picked = null;
const map = makeMap(app.querySelector('.mapbox'), { onPick: (code, name) => pick(code, name) });
for (const [key, name] of THEMES) { const b = document.createElement('button'); b.textContent = name; b.dataset.t = key; b.onclick = () => (key === theme && picked ? unpick() : setTheme(key)); themesEl.appendChild(b); }
function setTheme(t) {
	theme = t; picked = null; whySlot.replaceChildren(); list.parentElement.after(whySlot);
	themesEl.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
	const D = DATA[t], n = themeLines(D).length;  // the lines of the listed countries
	sub.textContent = `${THEMES.find((x) => x[0] === t)[1]}: ${n} ${n === 1 ? 'line' : 'lines'}, and the cities near them.`;
	const shown = D.countries.slice(0, listed());
	const nRows = shown.reduce((k, c) => k + 1 + c.cities.length, 0);
	const end = lineSchedule(themeLines(D)).end, rowGap = nRows > 1 ? (end - T.LINE_START - 300) / (nRows - 1) : 0;
	const sched = { cityAt: new Map(), countryAt: new Map(), end };
	let row = 0;
	const at = () => Math.round(T.LINE_START + row++ * rowGap);
	const cells = (...xs) => xs.map((x, i) => x.replace('<span', `<span style="--i:${i}"`)).join('');
	list.classList.remove('go');
	list.replaceChildren(...shown.map((c) => {
		const li = document.createElement('li'); li.dataset.code = c.code;
		const head = document.createElement('div'); head.className = 'crow tr';
		const hd = at(); head.style.setProperty('--d', hd + 'ms'); sched.countryAt.set(c.code, hd);
		head.innerHTML = cells(`<span class="flag">${flag(c.code)}</span>`, `<span class="cn">${NAMES[c.code] || c.code}</span>`);
		li.appendChild(head);
		for (const city of c.cities) {
			const b = document.createElement('button'); b.className = 'trow tr'; b.dataset.name = city.name;
			const d = at(); b.style.setProperty('--d', d + 'ms'); sched.cityAt.set(city.name, d);
			const near = city.why.filter((w) => w.km < 350);
			const gl = near.map((w) => { const l = LINES.get(w.key); return `<i class="p-${l.planet}" style="color:var(--c);font-style:normal" title="${PLANET[l.planet]} ${KIND[l.kind]}">${GLYPH[l.planet]}</i>`; }).join('');
			const km = near.length ? (near[0].km < 15 ? 'on a line' : `${near[0].km} km`) : '';
			b.innerHTML = cells('<span></span>', `<span class="nm">${city.name}</span>`, `<span class="gl">${gl}</span>`, `<span class="km">${km}</span>`);
			b.onclick = () => pick(c.code, city.name); li.appendChild(b);
		}
		return li;
	}));
	void list.offsetWidth; list.classList.add('go');
	map.view = { lon: D.countries[0].cities[0].lon - 10 };
	map.show(t, sched);
}
function pick(code, name) {
	const D = DATA[theme], c = D.countries.find((x) => x.code === code); if (!c) return;
	const city = (name && c.cities.find((x) => x.name === name)) || c.cities[0];
	picked = city;
	list.querySelectorAll('.trow').forEach((b) => b.classList.toggle('on', b.closest('li').dataset.code === code && b.dataset.name === city.name));
	const rows = city.why.filter((w) => w.km < 350).slice(0, 3).map((w) => { const l = LINES.get(w.key); return `<div class="r p-${l.planet}"><span class="g">${GLYPH[l.planet]}</span><b>${PLANET[l.planet]} ${KIND[l.kind]}, ${where(w, city.name)}</b><span>${GIST[w.key]}</span></div>`; }).join('');
	const hard = city.hard.length ? `<p class="soft">Also near: ${city.hard.map((h) => { const l = LINES.get(h.key); return `${PLANET[l.planet]} ${KIND[l.kind]} (${GIST[h.key]})`; }).join('; ')}.</p>` : '';
	whySlot.innerHTML = `<div class="why"><button class="back">← All places</button><h4>${flag(code)} Why ${city.name}<small>${NAMES[code]}</small></h4>${rows}${hard}</div>`;
	whySlot.querySelector('.back').onclick = unpick;
	const rowEl = list.querySelector('.trow.on'), wrap = list.parentElement;
	if (rowEl && !phone()) requestAnimationFrame(() => { const r1 = rowEl.getBoundingClientRect(), r2 = wrap.getBoundingClientRect(); if (r1.top < r2.top + 8 || r1.bottom > r2.bottom - 8) wrap.scrollBy({ top: r1.top - r2.top - Math.max(8, (r2.height - r1.height) / 2), behavior: reduced ? 'auto' : 'smooth' }); });
	if (phone()) { list.querySelector(`li[data-code="${code}"]`)?.after(whySlot); app.querySelector('.mapbox').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
	map.pick(theme, code, city.name);
}
function unpick() {
	picked = null; whySlot.replaceChildren(); list.parentElement.after(whySlot);
	list.querySelectorAll('.trow').forEach((b) => b.classList.remove('on'));
	map.unpick(DATA[theme].countries[0].cities[0].lon - 10);
}
document.getElementById('replay').onclick = () => setTheme(theme);
document.getElementById('proj').textContent = 'Globe';
document.getElementById('proj').onclick = (e) => { map.setProj(map.proj === 'globe' ? 'mercator' : 'globe'); e.target.textContent = map.proj === 'globe' ? 'Flat map' : 'Globe'; };
document.getElementById('mode').textContent = document.documentElement.dataset.theme === 'dark' ? 'Light' : 'Dark';
document.getElementById('mode').onclick = (e) => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; e.target.textContent = r.dataset.theme === 'dark' ? 'Light' : 'Dark'; };
map.map.once('load', () => setTheme('overall'));
window.labMap = map.map; // for poking at in the console

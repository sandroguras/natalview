<script lang="ts" module>
	/** The outline ships with the site (static/data/world.json): fetched once, never from a map service. */
	let outline: Promise<{ land: string; borders: string }> | null = null;
	function loadOutline() {
		outline ??= fetch('/data/world.json')
			.then((r) => (r.ok ? r.json() : Promise.reject(new Error(`world.json: HTTP ${r.status}`))))
			.catch((e) => {
				outline = null;
				throw e;
			});
		return outline;
	}
</script>

<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import type { GeoPoint, MapLine, MapPlanet } from '$lib/astro/lines';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { clampView, MAP_BOTTOM, MAP_TOP, nearestLine, panBy, scale, toMap, viewBox, viewOn, worldView, zoomAt, type Box, type View } from './view';

	/**
	 * The world map with the chart's lines. `lines` are all forty (none before a chart); `shown` the planets whose
	 * lines are drawn; `selected` the line whose meaning is open. A tap picks the nearest line within reach, a drag
	 * pans, a pinch, the buttons or Ctrl and the wheel zoom. `marker` marks a checked city; `home` is where the map
	 * opens (the longitude only: the birth place itself is never drawn).
	 */
	let {
		lines,
		shown,
		selected = null,
		marker = null,
		home = null,
		onpick
	}: {
		lines: MapLine[];
		shown: MapPlanet[];
		selected?: MapLine | null;
		marker?: GeoPoint | null;
		home?: GeoPoint | null;
		onpick?: (line: MapLine | null) => void;
	} = $props();

	const m = $derived(i18n.m.astro);
	let land = $state('');
	let borders = $state('');
	let width = $state(0);
	let height = $state(0);
	const box = $derived<Box>({ width: Math.max(1, width), height: Math.max(1, height) });
	let view = $state<View>(worldView());
	const k = $derived(scale(view, box));
	const vb = $derived(viewBox(view, box));

	onMount(() => {
		loadOutline().then((o) => {
			land = o.land;
			borders = o.borders;
		}, () => {});
	});

	// A new chart (or the first size of the box) opens on its home longitude, the whole map's height in view.
	let opened: GeoPoint | null | undefined;
	$effect(() => {
		if (width <= 1 || opened === home) return;
		opened = home;
		view = clampView(worldView(home?.lon ?? 0), box);
	});
	// A checked city comes into view, a little closer if the map is still at its widest.
	$effect(() => {
		const p = marker;
		if (!p) return;
		// Only a new city moves the map: panning, zooming or resizing afterwards must not snap it back.
		untrack(() => {
			if (width > 1) view = viewOn(p, box, Math.max(view.zoom, 2.5));
		});
	});

	const visible = $derived(lines.filter((l) => shown.includes(l.planet)));
	const pathOf = (l: MapLine) =>
		l.runs.map((run) => run.map((p, i) => `${i ? 'L' : 'M'}${p.lon.toFixed(2)} ${(-p.lat).toFixed(2)}`).join('')).join('');
	const paths = $derived(visible.map((l) => ({ line: l, d: pathOf(l) })));
	const isSelected = (l: Pick<MapLine, 'planet' | 'kind'>) => !!selected && selected.planet === l.planet && selected.kind === l.kind;

	/**
	 * A label for each line shown, where it can be read: overhead lines along the top of the view, underfoot lines
	 * along the bottom, rising and setting lines where they cross the view's middle. Labels too close to one
	 * already placed are left out.
	 */
	const labels = $derived.by(() => {
		const w = box.width / k;
		const h = box.height / k;
		const left = view.cx - w / 2;
		const top = view.cy - h / 2;
		const out: { key: string; x: number; y: number; planet: MapPlanet; kind: MapLine['kind'] }[] = [];
		// A label is about 40 px wide and 14 px tall; it stays clear of the edges and of the zoom buttons' column.
		const minX = left + 22 / k;
		const maxX = left + w - 64 / k;
		const taken = (x: number, y: number) => out.some((o) => Math.abs(o.x - x) < 42 / k && Math.abs(o.y - y) < 15 / k);
		/** The first of the rows `ys` where the label fits at x (or its copy in view); false when none. */
		const place = (l: MapLine, x: number, ys: number[]) => {
			const vx = [x, x - 360, x + 360].find((v) => v > minX && v < maxX);
			if (vx === undefined) return false;
			const y = ys.find((y) => !taken(vx, y));
			if (y === undefined) return false;
			out.push({ key: `${l.planet}-${l.kind}`, x: vx, y, planet: l.planet, kind: l.kind });
			return true;
		};
		/** Where a rising or setting curve crosses height y, if it does in view. */
		const crossing = (l: MapLine, y: number): number | null => {
			for (const run of l.runs) {
				for (let i = 1; i < run.length; i++) {
					const ay = -run[i - 1].lat;
					const by = -run[i].lat;
					if ((ay - y) * (by - y) > 0 || ay === by) continue;
					const t = (y - ay) / (by - ay);
					const x = run[i - 1].lon + t * (run[i].lon - run[i - 1].lon);
					if ([x, x - 360, x + 360].some((v) => v > minX && v < maxX)) return x;
				}
			}
			return null;
		};
		// Rows to try, top to bottom of the view, so a crowded row passes labels on to the next.
		const row = (f: number) => top + h * f;
		for (const l of visible) {
			if (l.kind === 'mc') place(l, l.runs[0][0].lon, [top + 15 / k, top + 31 / k, top + 47 / k]);
			else if (l.kind === 'ic') place(l, l.runs[0][0].lon, [top + h - 9 / k, top + h - 25 / k, top + h - 41 / k]);
			else {
				for (const f of [0.5, 0.36, 0.64, 0.24, 0.76]) {
					const x = crossing(l, row(f));
					if (x !== null && place(l, x, [row(f) + (l.kind === 'asc' ? -5 : 13) / k])) break;
				}
			}
		}
		return out;
	});

	// Pointers: one drags, two pinch; a short still press is a tap.
	const pointers = new Map<number, { x: number; y: number }>();
	let downAt = { x: 0, y: 0, t: 0 };
	let moved = false;
	let pinchDist = 0;
	let el = $state<HTMLDivElement>();

	const local = (e: PointerEvent | WheelEvent) => {
		const r = el!.getBoundingClientRect();
		return { x: e.clientX - r.left, y: e.clientY - r.top };
	};

	function down(e: PointerEvent) {
		el?.setPointerCapture(e.pointerId);
		const p = local(e);
		pointers.set(e.pointerId, p);
		if (pointers.size === 1) {
			downAt = { ...p, t: performance.now() };
			moved = false;
		} else if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
			moved = true;
		}
	}
	function move(e: PointerEvent) {
		const prev = pointers.get(e.pointerId);
		if (!prev) return;
		const p = local(e);
		if (pointers.size === 1) {
			if (!moved && Math.hypot(p.x - downAt.x, p.y - downAt.y) < 6) return;
			moved = true;
			view = panBy(view, box, p.x - prev.x, p.y - prev.y);
		} else if (pointers.size === 2) {
			pointers.set(e.pointerId, p);
			const [a, b] = [...pointers.values()];
			const d = Math.hypot(a.x - b.x, a.y - b.y);
			if (pinchDist > 0) view = zoomAt(view, box, d / pinchDist, (a.x + b.x) / 2, (a.y + b.y) / 2);
			pinchDist = d;
			return;
		}
		pointers.set(e.pointerId, p);
	}
	function up(e: PointerEvent) {
		const had = pointers.delete(e.pointerId);
		if (!had || pointers.size > 0) return;
		if (moved || performance.now() - downAt.t > 600) return;
		// A tap picks a line (no double-tap zoom: its first tap would already have opened one).
		const at = toMap(view, box, downAt.x, downAt.y);
		onpick?.(nearestLine(visible, at.x, at.y, 22 / k));
	}
	function cancel(e: PointerEvent) {
		pointers.delete(e.pointerId);
	}
	function wheel(e: WheelEvent) {
		// The wheel scrolls the page; with Ctrl (and a trackpad's pinch, which arrives so) it zooms the map.
		if (!e.ctrlKey && !e.metaKey) return;
		e.preventDefault();
		const p = local(e);
		view = zoomAt(view, box, Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * 0.01), p.x, p.y);
	}
	function key(e: KeyboardEvent) {
		const step = 60;
		const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
		if (moves[e.key]) view = panBy(view, box, ...moves[e.key]);
		else if (e.key === '+' || e.key === '=') view = zoomAt(view, box, 1.5, box.width / 2, box.height / 2);
		else if (e.key === '-') view = zoomAt(view, box, 1 / 1.5, box.width / 2, box.height / 2);
		else if (e.key === 'Escape' && selected) onpick?.(null);
		else return;
		e.preventDefault();
	}
	const zoomBy = (f: number) => (view = zoomAt(view, box, f, box.width / 2, box.height / 2));
	const reset = () => (view = clampView(worldView(marker?.lon ?? home?.lon ?? 0), box));
</script>

<div class="map" class:zoomed={view.zoom > 1.01}>
	<!-- An application region: it handles its own keys (arrows pan, + and − zoom, Escape closes a line). -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class="box" bind:this={el} bind:clientWidth={width} bind:clientHeight={height} tabindex="0" role="application" aria-label={m.map.label}
		onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={cancel} onwheel={wheel} onkeydown={key}
	>
		<svg viewBox={vb} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
			<!-- All three copies' land first, then all three copies' lines: a copy's land (an outline that crosses the
			     180° meridian reaches into the next copy) must never cover another copy's lines. -->
			{#each [-360, 0, 360] as dx (dx)}
				<g transform="translate({dx} 0)">
					<rect class="sea" x="-180" y={MAP_TOP} width="360" height={MAP_BOTTOM - MAP_TOP} />
					<path class="land" d={land} />
					<path class="borders" d={borders} />
					<line class="equator" x1="-180" x2="180" y1="0" y2="0" />
				</g>
			{/each}
			{#each [-360, 0, 360] as dx (dx)}
				<g transform="translate({dx} 0)">
					{#each paths as { line, d } (`${line.planet}-${line.kind}`)}
						<path
							class="line p-{line.planet} k-{line.kind}" class:on={isSelected(line)} class:off={!!selected && !isSelected(line)} {d}
						/>
					{/each}
				</g>
			{/each}
			{#each labels as l (l.key + l.x)}
				<text
					class="label p-{l.planet}" class:off={!!selected && !isSelected(l)} x={l.x} y={l.y} font-size={11 / k} stroke-width={3 / k}
					text-anchor="middle"
				><tspan font-size={15 / k}>{BODY_GLYPHS[l.planet].glyph}</tspan> {m.kindShort[l.kind]}</text>
			{/each}
			{#if marker}
				{#each [-360, 0, 360] as dx (dx)}
					<circle class="marker" cx={marker.lon + dx} cy={-marker.lat} r={5 / k} stroke-width={2 / k} />
				{/each}
			{/if}
		</svg>
		<div class="zoom">
			<button type="button" aria-label={m.map.zoomIn} onclick={() => zoomBy(1.6)} onpointerdown={(e) => e.stopPropagation()}>+</button>
			<button type="button" aria-label={m.map.zoomOut} onclick={() => zoomBy(1 / 1.6)} onpointerdown={(e) => e.stopPropagation()}>−</button>
			<button type="button" aria-label={m.map.reset} onclick={reset} onpointerdown={(e) => e.stopPropagation()}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.3 2.3 3.4 5.1 3.4 8.5s-1.1 6.2-3.4 8.5c-2.3-2.3-3.4-5.1-3.4-8.5s1.1-6.2 3.4-8.5z" /></svg>
			</button>
		</div>
	</div>
</div>

<style>
	/* Each planet's colour, readable on the map in both themes. */
	.map {
		--p-sun: #f2c14e; --p-moon: #d9d9e6; --p-mercury: #9fd27f; --p-venus: #f392b4; --p-mars: #ff6b4a;
		--p-jupiter: #e5a45a; --p-saturn: #bfae8e; --p-uranus: #4fd3db; --p-neptune: #7b97f7; --p-pluto: #c68cf2;
		--sea: #0f0d18; --land: #2a2538; --border: #3d3650;
	}
	:global(:root[data-theme='light']) .map {
		--p-sun: #875a00; --p-moon: #5d5d73; --p-mercury: #336b21; --p-venus: #b8345f; --p-mars: #c0341a;
		--p-jupiter: #9c5815; --p-saturn: #6f6044; --p-uranus: #0c6a73; --p-neptune: #2b49b8; --p-pluto: #7737a8;
		--sea: #f3ecdd; --land: #ddd0b6; --border: #c4b394;
	}
	/* The whole world at zoom 1 on a computer: 360° wide, the map's 138° tall. */
	.box { position: relative; width: 100%; max-height: 72svh; aspect-ratio: 360 / 138; overflow: hidden; border-radius: 0.75rem; border: 1px solid var(--line); background: var(--sea); touch-action: pan-y; cursor: grab; user-select: none; -webkit-user-select: none; }
	.zoomed .box { touch-action: none; }
	.box:active { cursor: grabbing; }
	.box:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	svg { display: block; width: 100%; height: 100%; }
	.sea { fill: var(--sea); }
	.land { fill: var(--land); }
	.borders { fill: none; stroke: var(--border); stroke-width: 0.6px; vector-effect: non-scaling-stroke; }
	.equator { stroke: var(--border); stroke-width: 1px; stroke-dasharray: 2 4; vector-effect: non-scaling-stroke; }
	.line { fill: none; stroke: var(--c); stroke-width: 1.6px; vector-effect: non-scaling-stroke; stroke-linecap: round; stroke-linejoin: round; transition: opacity 0.2s, stroke-width 0.2s; }
	/* Rising and overhead solid, setting and underfoot dashed. */
	.k-dsc, .k-ic { stroke-dasharray: 6 4; }
	.line.on { stroke-width: 3.5px; }
	.line.off { opacity: 0.3; }
	.label { fill: var(--c); stroke: var(--sea); paint-order: stroke; font-family: var(--sans); font-weight: 600; pointer-events: none; transition: opacity 0.2s; }
	.label.off { opacity: 0.3; }
	.marker { fill: var(--metal); stroke: var(--sea); }
	.p-sun { --c: var(--p-sun); } .p-moon { --c: var(--p-moon); } .p-mercury { --c: var(--p-mercury); } .p-venus { --c: var(--p-venus); }
	.p-mars { --c: var(--p-mars); } .p-jupiter { --c: var(--p-jupiter); } .p-saturn { --c: var(--p-saturn); } .p-uranus { --c: var(--p-uranus); }
	.p-neptune { --c: var(--p-neptune); } .p-pluto { --c: var(--p-pluto); }
	.zoom { position: absolute; right: 0.5rem; bottom: 0.5rem; display: flex; flex-direction: column; gap: 0.375rem; }
	.zoom button { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; border: 1px solid var(--line); border-radius: 50%; background: color-mix(in srgb, var(--bg) 88%, transparent); color: var(--ink); font: 500 1.125rem/1 var(--sans); cursor: pointer; }
	.zoom button:hover { border-color: var(--metal); color: var(--metal); transform: none; }
	.zoom svg { width: 1.125rem; height: 1.125rem; fill: none; stroke: currentColor; stroke-width: 1.5; }
	@media (pointer: coarse) {
		.zoom button { width: 2.75rem; height: 2.75rem; }
	}
	/* Phones: taller than wide is too much, the whole world too little; about a hemisphere shows, and it pans. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.box { aspect-ratio: 1.15 / 1; }
	}
</style>

<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { bearing, cuspWindow, glyphRadius, phase, pointFrame, turn } from './build';
	import Clockwork from './Clockwork.svelte';
	import Armillary from './Armillary.svelte';
	import WheelCenter, { type Design } from './WheelCenter.svelte';
	import { onMount } from 'svelte';
	import { glyphSpots, wheelLines } from './aspectLines';
	import { ASPECT_GLYPHS, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { formatLon } from '$lib/astro/format';
	import type { Chart, Zodiac } from '$lib/astro/types';
	import { skyFrame, viewBox, RING, ringLayout, ringPath, type WheelSky } from './skyRing';
	import { SKY_BUILD, skyBuildFrame } from './skyTimeline';
	import { axisLabels, axisNameTurn, degreeArc, polar, spreadLabels } from './geometry';
	import {
		ASPECT_LINE_OPACITY,
		TIMELINE,
		afterglow,
		aspectWindow,
		easeInOutSine,
		easeOutQuint,
		progress
	} from './timeline';

	let {
		chart,
		t,
		onskip,
		sky = null,
		frame = skyFrame(0),
		instrument = false,
		ready = $bindable(false),
		zodiac = 'tropical',
		design = 'rosette'
	}: {
		frame?: ReturnType<typeof skyFrame>;
		instrument?: boolean;
		ready?: boolean;
		zodiac?: Zodiac;
		design?: Design;
		chart: Chart | null;
		t: number;
		onskip?: () => void;
		sky?: WheelSky | null;
	} = $props();
	// Ids inside this <svg> carry the instance's id: a pair page has up to three wheels at once, and the pair picture
	// inlines two of them into one SVG, so plain ids would collide.

	const uid = $props.id();
	const backdropId = `wheel-backdrop-${uid}`;
	const glowId = `wheel-glow-${uid}`;
	const laserId = `laser-glow-${uid}`;

	const f = (n: number) => n.toFixed(1);
	const rot = (a: number) => `rotate(${a.toFixed(2)} 500 500)`;
	/** Counter-rotates a glyph around its own centre so it stays upright while its ring turns by `a`. */
	const upright = (a: number, p: number[]) => `rotate(${(-a).toFixed(2)} ${f(p[0])} ${f(p[1])})`;

	// Idle spin while there is no chart; its angles become the starting point of the cast animation.
	let idle = $state({ o: 0, z: 0, t: 0, i: 0 });
	let from = $state({ o: 0, z: 0, t: 0, i: 0 });
	let raf = 0;
	let reduced = false;
	function spin(ts: number) {
		const s = ts / 1000;
		idle = { o: s * -2.2, z: s * 4.5, t: s * -7, i: s * 2.5 };
		raf = requestAnimationFrame(spin);
	}
	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!instrument && !reduced && !chart) raf = requestAnimationFrame(spin);
		return () => cancelAnimationFrame(raf);
	});

	// Match mounts a new wheel with its chart already set, so the pre-effect reads asc immediately.
	const asc = $derived(chart?.points.find((p) => p.id === 'asc')?.lon ?? 0);
	let hadChart = false;
	$effect.pre(() => {
		if (chart && !hadChart) {
			// The chart's polar coordinates already include the ascendant. Cancel that
			// displacement on frame zero so the zodiac and ticks never jump.
			from = { z: turn(idle.z - asc), t: turn(idle.t - asc), i: idle.i, o: turn(idle.o) };
			cancelAnimationFrame(raf);
		}
		if (!instrument && !chart && hadChart && !reduced) raf = requestAnimationFrame(spin);
		hadChart = !!chart;
	});

	const P = (lon: number, r: number) => polar(lon, r, asc);

	const signs = $derived(
		Array.from({ length: 12 }, (_, i) => ({
			a: P(i * 30, 418),
			b: P(i * 30, 480),
			c: P(i * 30 + 15, 449),
			dots: [P(i * 30 + 7.5, 449), P(i * 30 + 22.5, 449)],
			glyph: SIGN_GLYPHS[i],
			el: elementOf(i)
		}))
	);
	const ticks = $derived(
		Array.from({ length: 360 }, (_, i) => {
			const len = i % 10 === 0 ? 20 : i % 5 === 0 ? 13 : 7;
			return { a: P(i, 418), b: P(i, 418 - len), major: i % 5 === 0 };
		})
	);

	const outerDots = Array.from({ length: 72 }, (_, i) => {
		const a = (i * 5 * Math.PI) / 180;
		return { x: 500 + 489.5 * Math.cos(a), y: 500 + 489.5 * Math.sin(a), big: i % 6 === 0 };
	});

	const cusps = $derived(
		chart?.cusps?.map((c, k) => {
			const next = chart!.cusps![(k + 1) % 12];
			const angle = k % 3 === 0;
			return {
				a: P(c, 246),
				b: P(c, angle ? 486 : 398),
				angle,
				num: P(c + ((((next - c) % 360) + 360) % 360) / 2, 226),
				k
			};
		}) ?? []
	);
	// Each angle: its name on the axis line, centred on the house ring's outer circle, written across the line (along the
	// circle) and cutting it, and its exact degree written around
	// the outside of the wheel, centred where the axis meets the outer circle, always read left to right.
	const axes = $derived.by(() => {
		if (!chart?.cusps) return [];
		const mc = chart.points.find((p) => p.id === 'mc')!.lon;
		const lons = { ASC: asc, DSC: asc + 180, MC: mc, IC: mc + 180 };
		return axisLabels(asc, mc, 0).map((a) => ({
			label: a.name,
			at: P(a.nameAt, 246),
			turn: axisNameTurn(lons[a.name], asc),
			deg: a.deg,
			min: a.min,
			arc: degreeArc(lons[a.name], asc, 501, 14),
			id: `axis-deg-${uid}-${a.name}`
		}));
	});

	const wheelPoints = $derived(chart ? chart.points.filter((p) => p.id !== 'asc' && p.id !== 'mc') : []);
	const labels = $derived.by(() => {
		const shown = spreadLabels(wheelPoints.map((p) => p.lon));
		return wheelPoints.map((p, i) => {
			const s = shown[i];
			const pos = formatLon(p.lon);
			const glyph = BODY_GLYPHS[p.id];
			const l0 = P(p.lon, 380);
			const g = P(s, glyphRadius);
			return {
				p,
				index: chart!.points.indexOf(p),
				glyph,
				pos,
				el: elementOf(pos.sign),
				// The dot sits on the degree ring's line itself (r 418, where the ticks start), so it reads as the
				// exact degree on the dial; the leader runs from there in toward the glyph.
				tip: P(p.lon, 418),
				lead: [g[0] + (l0[0] - g[0]) * 0.55, g[1] + (l0[1] - g[1]) * 0.55],
				g,
				deg: P(s, 322),
				sign: P(s, 296),
				min: P(s, 271)
			};
		});
	});
	const lines = $derived.by(() => {
		if (!chart) return [];
		const lon = (id: string) => chart!.points.find((p) => p.id === id)!.lon;
		const drawn = wheelLines(chart).map(({ a, b, type, tone, width, dotted }) => ({
			ids: [a, b] as string[],
			a: P(lon(a), 203),
			b: P(lon(b), 203),
			tone,
			glyph: ASPECT_GLYPHS[type],
			width,
			dotted
		}));
		const spots = glyphSpots(drawn);
		return drawn.map((l, k) => ({ ...l, mid: spots[k] }));
	});

	// The sky ring: the day's planets outside the angle degrees, and the selected transit as a laser line to its natal point.
	const ring = $derived(chart && sky ? ringLayout(sky.points, asc) : []);
	const skyLaser = $derived.by(() => {
		const sel = sky?.selected;
		if (!chart || !sky || !sel) return null;
		const tp = sky.points.find((p) => p.id === sel.transit);
		const natal = chart.points.find((p) => p.id === sel.natal);
		const spot = ring.find((r) => r.id === sel.transit);
		if (!tp || !natal || !spot) return null;
		const label = labels.find((L) => L.p.id === sel.natal);
		return {
			from: P(tp.lon, RING.tickIn),
			to: P(natal.lon, 418),
			dashed: sel.type !== 'conjunction',
			halos: [spot.glyph, label ? label.g : P(natal.lon, 418)]
		};
	});
	const lit = $derived(sky?.selected?.natal ?? null);
	/** The ring's build: each planet arrives once the tracing laser has passed it (its distance round from the ASC). */
	const build = $derived(
		sky
			? skyBuildFrame(
					sky.t,
					sky.points.map((p) => ((((p.lon - asc) % 360) + 360) % 360) / 360)
				)
			: null
	);
	const tracer = $derived(
		build && build.band > 0 && build.band < 1
			? [P(asc + build.band * 360, frame.inner), P(asc + build.band * 360, frame.outer)]
			: []
	);
	const laserTip = $derived(
		skyLaser && build
			? [
					skyLaser.from[0] + (skyLaser.to[0] - skyLaser.from[0]) * build.laser,
					skyLaser.from[1] + (skyLaser.to[1] - skyLaser.from[1]) * build.laser
				]
			: null
	);

	/** The planet under the mouse: its aspect lines light up and the others step back. */
	let hovered = $state<string | null>(null);
	// Leaving waits a moment: crossing the small gap between a label's parts, or moving to a neighbour,
	// shouldn't make the lines blink off and on.
	let leaveTimer: ReturnType<typeof setTimeout> | undefined;
	function enter(id: string) {
		clearTimeout(leaveTimer);
		hovered = id;
	}
	function leave(id: string) {
		clearTimeout(leaveTimer);
		leaveTimer = setTimeout(() => hovered === id && (hovered = null), 160);
	}
	const lineOpacity = (ids: string[]) =>
		hovered === null
			? ASPECT_LINE_OPACITY.rest
			: ids.includes(hovered)
				? ASPECT_LINE_OPACITY.lit
				: ASPECT_LINE_OPACITY.dimmed;

	// Frame values: a pure function of t once a chart is shown.
	const T = $derived(chart ? t : 0);
	/** Only while the build animation runs is there anything to skip. */
	const skippable = $derived(!!chart && t !== Infinity);
	const ringZ = $derived(
		chart ? from.z * (1 - easeInOutSine(progress(T, { start: 0, dur: TIMELINE.RINGS }))) : idle.z
	);
	const ringI = $derived(chart ? from.i : idle.i);
	const houses = $derived(cusps.map((c) => bearing(c.a)).reverse());
	const destinations = $derived(labels.map((l) => ({ index: l.index, angle: bearing(l.g), id: l.p.id })));
	const ringT = $derived(
		chart ? from.t * (1 - easeInOutSine(progress(T, { start: 150, dur: TIMELINE.RINGS - 150 }))) : idle.t
	);
	const ringO = $derived(
		chart ? from.o * (1 - easeOutQuint(progress(T, { start: 0, dur: TIMELINE.RINGS + 400 }))) : idle.o
	);
	const houseNumOpacity = $derived(easeInOutSine(progress(T, { start: TIMELINE.CUSPS_START + 500, dur: 900 })));
	const axesOpacity = $derived(easeInOutSine(progress(T, { start: TIMELINE.CUSPS_START + 900, dur: 700 })));
	const lineWindow = (k: number) => aspectWindow(k, lines.length, chart?.points.length ?? 0);
	/** A line being traced: how much is drawn, where the laser tip is, and the glow it leaves behind. */
	const trace = (a: number[], b: number[], w: { start: number; dur: number }) => {
		const p = easeInOutSine(progress(T, w));
		return {
			p,
			tip: [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p],
			glow: afterglow(T, w),
			active: p > 0 && p < 1
		};
	};
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (tabindex is 0 only while role is "button") -->
<svg
	viewBox={viewBox(frame.view)}
	class:sky-dim={!!skyLaser && !!build && build.laser >= 1}
	role={skippable ? 'button' : 'img'}
	tabindex={skippable ? 0 : -1}
	aria-label={skippable ? i18n.m.wheel.skipLabel : i18n.m.wheel.label}
	onclick={() => skippable && onskip?.()}
	onkeydown={(e) => {
		if (skippable && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			onskip?.();
		}
	}}
	class:clickable={skippable}
>
	<defs>
		<radialGradient id={backdropId}>
			<stop offset="0" style="stop-color: var(--bg); stop-opacity: 1" />
			<stop offset="0.91" style="stop-color: var(--bg); stop-opacity: 1" />
			<stop offset="1" style="stop-color: var(--bg); stop-opacity: 0" />
		</radialGradient>
		<filter id={laserId} x="-50%" y="-50%" width="200%" height="200%">
			<feGaussianBlur stdDeviation="3.5" result="blur" />
			<feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
		</filter>
		<radialGradient id={glowId}>
			<stop offset="0" style="stop-color: var(--glow); stop-opacity: 1" />
			<stop offset="1" style="stop-color: var(--glow); stop-opacity: 0" />
		</radialGradient>
	</defs>
	<!-- An opaque disc with a soft rim: planets in the background pass behind the chart, not over it. -->
	<circle cx="500" cy="500" r="550" fill="url(#{backdropId})" />
	<circle cx="500" cy="500" r="470" fill="url(#{glowId})" />
	{#if !ready && (!chart || T < 5200)}
		<WheelCenter {design} angle={ringI} t={T} {houses} {destinations} />
	{/if}
	<g transform={rot(ringO)} fill="none" stroke="var(--metal)">
		<circle cx="500" cy="500" r="493" stroke-width="1" />
		<circle cx="500" cy="500" r="486" stroke-width=".5" opacity=".6" />
		{#each outerDots as d}<circle
				cx={f(d.x)}
				cy={f(d.y)}
				r={d.big ? 1.8 : 0.8}
				fill="var(--metal)"
				stroke="none"
			/>{/each}
	</g>

	<g transform={rot(ringZ)}>
		<circle cx="500" cy="500" r="480" fill="none" stroke="var(--metal)" stroke-width="1.4" />
		<circle cx="500" cy="500" r="418" fill="none" stroke="var(--metal)" stroke-width="1" />
		{#each signs as s}
			<line x1={f(s.a[0])} y1={f(s.a[1])} x2={f(s.b[0])} y2={f(s.b[1])} stroke="var(--metal)" stroke-width="1" />
			{#each s.dots as d}<circle cx={f(d[0])} cy={f(d[1])} r="1.6" fill="var(--metal)" opacity=".55" />{/each}
		{/each}
	</g>

	<!-- `stroke-opacity`, never `opacity`: with `opacity` the browser composites each of the 360 marks as a layer of its
	     own, on every frame while the wheel turns, which kept the graphics chip fully busy. -->
	<g transform={rot(ringT)} stroke="var(--metal)">
		{#each ticks as k}
			<line
				x1={f(k.a[0])}
				y1={f(k.a[1])}
				x2={f(k.b[0])}
				y2={f(k.b[1])}
				stroke-width={k.major ? 1.1 : 0.6}
				stroke-opacity={k.major ? 0.95 : 0.55}
			/>
		{/each}
	</g>

	{#if ready && chart && T < 2950}
		<Clockwork t={T} />
	{:else if !ready || chart}
		<g fill="none" stroke="var(--metal)">
			<circle cx="500" cy="500" r="246" stroke-width="1.2" />
			<circle cx="500" cy="500" r="206" stroke-width="1" />
		</g>
	{/if}

	{#if chart}
		<g
			fill="var(--dim)"
			font-family="IBM Plex Mono, monospace"
			font-size="15"
			text-anchor="middle"
			dominant-baseline="central"
			opacity={houseNumOpacity}
		>
			{#each cusps as c}<text x={f(c.num[0])} y={f(c.num[1])}>{c.k + 1}</text>{/each}
		</g>
		<g>
			{#each cusps as c}
				{@const tr = trace(c.a, c.b, cuspWindow(c.k))}
				<line
					pathLength="1"
					stroke-dasharray="1"
					stroke-dashoffset={(1 - tr.p).toFixed(3)}
					x1={f(c.a[0])}
					y1={f(c.a[1])}
					x2={f(c.b[0])}
					y2={f(c.b[1])}
					stroke={c.angle ? 'var(--ink)' : 'var(--metal)'}
					stroke-width={c.angle ? 2 : 1}
					opacity={c.angle ? 0.42 : 0.55}
				/>
				{#if tr.glow > 0}
					<line
						x1={f(c.a[0])}
						y1={f(c.a[1])}
						x2={f(c.b[0])}
						y2={f(c.b[1])}
						stroke="var(--laser)"
						stroke-width={c.angle ? 3.5 : 2}
						opacity={(tr.glow * 0.85).toFixed(2)}
						filter="url(#{laserId})"
					/>
				{/if}
				{#if tr.active}
					<g filter="url(#{laserId})">
						<circle cx={f(tr.tip[0])} cy={f(tr.tip[1])} r="7" fill="var(--laser)" opacity=".55" />
						<circle cx={f(tr.tip[0])} cy={f(tr.tip[1])} r="2.6" fill="var(--laser-core)" />
					</g>
				{/if}
			{/each}
		</g>
		<g
			fill="var(--ink)"
			font-family="Instrument Sans, sans-serif"
			font-weight="600"
			font-size="17"
			text-anchor="middle"
			dominant-baseline="central"
			opacity={axesOpacity}
			paint-order="stroke"
			stroke="var(--bg)"
			stroke-width="6"
			stroke-linejoin="round"
		>
			{#each axes as a}<text
					x={f(a.at[0])}
					y={f(a.at[1])}
					transform="rotate({a.turn.toFixed(2)} {f(a.at[0])} {f(a.at[1])})"
				>
					{a.label}
				</text>{/each}
		</g>

		<g>
			{#each lines as l, k}
				{@const tr = trace(l.a, l.b, lineWindow(k))}
				{@const done = tr.p >= 1}
				<!-- Drawn in as one dash; once drawn, a weak aspect turns dotted (round dots, in wheel units). -->
				<line
					pathLength={done ? undefined : 1}
					stroke-dasharray={done ? (l.dotted ? '0.1 9' : undefined) : '1'}
					stroke-dashoffset={done ? undefined : (1 - tr.p).toFixed(3)}
					stroke-linecap={l.dotted ? 'round' : undefined}
					x1={f(l.a[0])}
					y1={f(l.a[1])}
					x2={f(l.b[0])}
					y2={f(l.b[1])}
					class="aline"
					stroke="var(--{l.tone})"
					stroke-width={l.width}
					opacity={lineOpacity(l.ids)}
				/>
				{#if tr.glow > 0}
					<line
						x1={f(l.a[0])}
						y1={f(l.a[1])}
						x2={f(l.b[0])}
						y2={f(l.b[1])}
						stroke="var(--{l.tone})"
						stroke-width={l.width + 1.6}
						opacity={(tr.glow * 0.9).toFixed(2)}
						filter="url(#{laserId})"
					/>
				{/if}
				{#if tr.active}
					<g filter="url(#{laserId})">
						<circle cx={f(tr.tip[0])} cy={f(tr.tip[1])} r="6" fill="var(--{l.tone})" opacity=".6" />
						<circle cx={f(tr.tip[0])} cy={f(tr.tip[1])} r="2.2" fill="var(--laser-core)" />
					</g>
				{/if}
			{/each}
			<!-- The aspect's glyph on its line. A thin outline in the background colour cuts the line under it (the glyph
			     is the line's own colour, so without it the two would merge); no disc, which hid too much of the lines. -->
			{#each lines as l, k}
				{#if progress(T, lineWindow(k)) >= 1}
					<g class="aglyph" opacity={lineOpacity(l.ids)}>
						<text
							class="sym"
							x={l.mid[0]}
							y={l.mid[1]}
							font-size="22"
							text-anchor="middle"
							dominant-baseline="central"
							fill="var(--{l.tone})"
							paint-order="stroke"
							stroke="var(--bg)"
							stroke-width="5"
							stroke-linejoin="round"
						>
							{l.glyph}
						</text>
					</g>
				{/if}
			{/each}
		</g>
		<g>
			{#each labels as L (L.p.id)}
				{@const fr = pointFrame(T, L.index)}
				{@const rotation = ready ? 0 : fr.spin}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<g
					class="body"
					class:lit={lit === L.p.id}
					opacity={fr.opacity.toFixed(2)}
					transform={rot(rotation)}
					onmouseenter={() => enter(L.p.id)}
					onmouseleave={() => leave(L.p.id)}
				>
					<!-- An invisible band over the whole label column, so the hover holds between its parts. -->
					<polyline
						class="hit"
						points="{f(L.tip[0])},{f(L.tip[1])} {f(L.g[0])},{f(L.g[1])} {f(L.min[0])},{f(L.min[1])}"
						fill="none"
						stroke="transparent"
						stroke-width="50"
						stroke-linecap="round"
						stroke-linejoin="round"
						pointer-events="stroke"
					/>
					<line
						x1={f(L.tip[0])}
						y1={f(L.tip[1])}
						x2={f(L.lead[0])}
						y2={f(L.lead[1])}
						stroke="var(--metal)"
						stroke-width=".9"
					/>
					<circle cx={f(L.tip[0])} cy={f(L.tip[1])} r="3" fill="var(--metal)" />
					{#if L.glyph.isText}
						<text
							x={f(L.g[0])}
							y={f(L.g[1])}
							transform={upright(rotation, L.g)}
							font-size="24"
							font-family="Instrument Sans, sans-serif"
							font-weight="600"
							text-anchor="middle"
							dominant-baseline="central"
							fill="var(--ink)"
							paint-order="stroke"
							stroke="var(--bg)"
							stroke-width="6"
							stroke-linejoin="round"
						>
							{L.glyph.glyph}
						</text>
					{:else}
						<text
							class="sym"
							x={f(L.g[0])}
							y={f(L.g[1])}
							transform={upright(rotation, L.g)}
							font-size="36"
							text-anchor="middle"
							dominant-baseline="central"
							fill="var(--ink)"
							paint-order="stroke"
							stroke="var(--bg)"
							stroke-width="6"
							stroke-linejoin="round"
						>
							{L.glyph.glyph}
						</text>
					{/if}
					<text
						x={f(L.deg[0])}
						y={f(L.deg[1])}
						transform={upright(rotation, L.deg)}
						font-size="19"
						font-family="IBM Plex Mono, monospace"
						font-weight="500"
						text-anchor="middle"
						dominant-baseline="central"
						fill="var(--ink)"
						paint-order="stroke"
						stroke="var(--bg)"
						stroke-width="6"
						stroke-linejoin="round"
					>
						{L.pos.deg}°
					</text>
					<text
						class="sym"
						x={f(L.sign[0])}
						y={f(L.sign[1])}
						transform={upright(rotation, L.sign)}
						font-size="24"
						text-anchor="middle"
						dominant-baseline="central"
						fill="var(--{L.el})"
						paint-order="stroke"
						stroke="var(--bg)"
						stroke-width="6"
						stroke-linejoin="round"
					>
						{SIGN_GLYPHS[L.pos.sign]}
					</text>
					<text
						x={f(L.min[0])}
						y={f(L.min[1])}
						transform={upright(rotation, L.min)}
						font-size="14"
						font-family="IBM Plex Mono, monospace"
						text-anchor="middle"
						dominant-baseline="central"
						fill="var(--dim)"
						paint-order="stroke"
						stroke="var(--bg)"
						stroke-width="6"
						stroke-linejoin="round"
					>
						{String(L.pos.min).padStart(2, '0')}'
					</text>
				</g>
			{/each}
		</g>
	{/if}

	<!-- Keep the hover target transparent on the tinted preview ring. Only cast charts need to mask crossing lines. -->
	<g transform={rot(ringZ)}>
		{#each signs as s}
			<g class="flare">
				<circle cx={f(s.c[0])} cy={f(s.c[1])} r="19" fill="var(--bg)" opacity={phase(T, 0, 1300)} />
				<g class="pulse">
					<text
						class="sym"
						x={f(s.c[0])}
						y={f(s.c[1])}
						transform={upright(ringZ, s.c)}
						font-size="40"
						text-anchor="middle"
						dominant-baseline="central"
						fill="var(--{s.el})"
						paint-order="stroke"
						stroke="var(--bg)"
						stroke-opacity={phase(T, 0, 1300)}
						stroke-width="7"
						stroke-linejoin="round"
					>
						{s.glyph}
					</text>
				</g>
			</g>
		{/each}
	</g>

	{#if chart}
		<g
			font-family="IBM Plex Mono, monospace"
			text-anchor="middle"
			opacity={axesOpacity}
			paint-order="stroke"
			stroke="var(--bg)"
			stroke-width="6"
			stroke-linejoin="round"
		>
			{#each axes as a}
				<path id={a.id} d={a.arc.d} fill="none" stroke="none" />
				<text font-size="15">
					<textPath href="#{a.id}" startOffset="50%">
						<tspan font-weight="500" fill="var(--ink)">{a.deg}</tspan><tspan fill="var(--dim)">
							{a.min}
						</tspan>
					</textPath>
				</text>
			{/each}
		</g>
	{/if}

	{#if chart && sky && build}
		<!-- The day's sky: one group, so pictures can drop it whole (plainWheelSvg). -->
		<g data-sky="" opacity={frame.amount}>
			<circle
				cx="500"
				cy="500"
				r={(frame.inner + frame.outer) / 2}
				fill="none"
				stroke="var(--metal)"
				stroke-opacity=".07"
				stroke-width={frame.outer - frame.inner}
			/>
			<path
				d={ringPath(frame.inner, asc)}
				fill="none"
				stroke="var(--metal2)"
				stroke-width=".7"
				opacity=".7"
				pathLength="1"
				stroke-dasharray="1"
				stroke-dashoffset={(1 - build.band).toFixed(4)}
			/>
			<path
				d={ringPath(frame.outer, asc)}
				fill="none"
				stroke="var(--metal2)"
				stroke-width="1"
				pathLength="1"
				stroke-dasharray="1"
				stroke-dashoffset={(1 - build.band).toFixed(4)}
			/>
			{#each tracer as tip}
				<g filter="url(#{laserId})">
					<circle cx={f(tip[0])} cy={f(tip[1])} r="7" fill="var(--laser)" opacity=".6" />
					<circle cx={f(tip[0])} cy={f(tip[1])} r="2.6" fill="var(--laser-core)" />
				</g>
			{/each}
			{#if skyLaser && laserTip && build.laser > 0}
				{#each skyLaser.halos as h}<circle
						cx={f(h[0])}
						cy={f(h[1])}
						r="30"
						fill="var(--laser)"
						opacity={(0.35 * build.halo).toFixed(3)}
						filter="url(#{laserId})"
					/>{/each}
				<line
					x1={f(skyLaser.from[0])}
					y1={f(skyLaser.from[1])}
					x2={f(laserTip[0])}
					y2={f(laserTip[1])}
					stroke="var(--laser)"
					stroke-width="5"
					opacity=".55"
					filter="url(#{laserId})"
				/>
				<line
					x1={f(skyLaser.from[0])}
					y1={f(skyLaser.from[1])}
					x2={f(laserTip[0])}
					y2={f(laserTip[1])}
					stroke="var(--laser)"
					stroke-width="1.6"
					stroke-dasharray={skyLaser.dashed ? '7 6' : undefined}
				/>
				{#if build.laser < 1}
					<g filter="url(#{laserId})">
						<circle cx={f(laserTip[0])} cy={f(laserTip[1])} r="7" fill="var(--laser)" opacity=".6" />
						<circle cx={f(laserTip[0])} cy={f(laserTip[1])} r="2.6" fill="var(--laser-core)" />
					</g>
				{/if}
			{/if}
			<g transform="translate(500 500) scale({frame.scale}) translate(-500 -500)">
				{#each ring as r, i (r.id)}
					{@const q = build.glyphs[i]}
					{#if q > 0}
						{@const g =
							q < 1
								? P(
										(Math.atan2(500 - r.glyph[1], r.glyph[0] - 500) * 180) / Math.PI + asc - 180,
										RING.glyph - SKY_BUILD.glyphLift * (1 - q)
									)
								: r.glyph}
						<line
							x1={f(r.tick[0][0])}
							y1={f(r.tick[0][1])}
							x2={f(r.tick[1][0])}
							y2={f(r.tick[1][1])}
							stroke="var(--metal)"
							stroke-width="1.6"
						/>
						<text
							class="sym skyg"
							x={f(g[0])}
							y={f(g[1])}
							font-size="36"
							text-anchor="middle"
							dominant-baseline="central"
							fill="var(--metal)"
							paint-order="stroke"
							stroke="var(--bg)"
							stroke-width="5"
							stroke-linejoin="round"
							opacity={(
								q * (skyLaser && build.laser >= 1 && sky.selected?.transit !== r.id ? 0.55 : 1)
							).toFixed(3)}
						>
							{BODY_GLYPHS[r.id].glyph}
						</text>
						{#if r.retro}<text
								class="skyr"
								x={f(r.retro[0])}
								y={f(r.retro[1])}
								font-size="13"
								font-family="IBM Plex Mono, monospace"
								text-anchor="middle"
								dominant-baseline="central"
								fill="var(--hard)"
								opacity={q.toFixed(3)}
							>
								R
							</text>{/if}
					{/if}
				{/each}
			</g>
		</g>
	{/if}
</svg>
{#if instrument && (!chart || (ready && T < 6000))}
	<Armillary {zodiac} t={T} targets={destinations} bind:ready />
{/if}

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
		border-radius: 50%;
	}
	.clickable {
		cursor: pointer;
	}
	/* Planets flare softly under the mouse. */
	.body {
		transition: filter 0.35s ease;
	}
	.body:hover {
		filter: drop-shadow(0 0 0.375rem var(--laser)) brightness(1.2);
	}
	/* A sign under the mouse breathes like the "Chart data" button: it swells a little and glows. */
	.pulse {
		transform-box: fill-box;
		transform-origin: center;
	}
	.flare:hover .pulse {
		animation: sign-pulse 1.8s ease-in-out infinite;
	}
	@keyframes sign-pulse {
		0%,
		100% {
			transform: scale(1);
			filter: drop-shadow(0 0 0 transparent);
		}
		50% {
			transform: scale(1.08);
			filter: drop-shadow(0 0 0.5rem color-mix(in srgb, var(--metal) 70%, transparent));
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flare:hover .pulse {
			animation: none;
			filter: drop-shadow(0 0 0.375rem var(--metal));
		}
	}
	.aline,
	.aglyph {
		transition: opacity 0.45s ease;
	}
	/* A transit is lit: the rest of the natal chart steps back, the natal point it touches stays bright. */
	.sky-dim .body:not(.lit),
	.sky-dim .aline,
	.sky-dim .aglyph {
		opacity: 0.5;
	}
	.aglyph {
		animation: glyph-in 0.4s ease-out both;
		pointer-events: none;
	}
	/* Phones show the wheel at about 370px: bigger aspect glyphs there (22 → 28 units, outline in step). */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.aglyph text {
			font-size: 28px;
			stroke-width: 6px;
		}
		.skyg {
			font-size: 46px;
			stroke-width: 6px;
		}
		.skyr {
			font-size: 17px;
		}
	}
	@keyframes glyph-in {
		from {
			opacity: 0;
		}
	}
	/* No box after a mouse click; keyboard users get a thin round ring instead. */
	svg:focus {
		outline: none;
	}
	svg:focus-visible {
		outline: 1.5px solid var(--metal);
		outline-offset: 0.375rem;
	}
</style>

<script lang="ts">
	import { untrack } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { elementOf } from '$lib/astro/glyphs';
	import { afterglow, clamp01, easeInOutSine, easeOutBack, easeOutQuint, progress } from '$lib/wheel/timeline';
	import type { ChartStyle, Division } from './chartStyle';
	import {
		FRAME_SWEEP, LABEL_GAP, LINE_STEP, LINE_STROKE, MARK_R_SCALE, MARK_RAISE, NORTH_AXES, NORTH_FLIP_ORDER, NORTH_HOUSES, NORTH_TRACES,
		NUM_FONT, SOUTH_AXES, SOUTH_CELLS, SOUTH_FLIP_ORDER, SOUTH_TRACES, firstSignOf, labelRows, occupants, pathOf, polylinePath,
		projectFlip, southCell, type HouseShape, type Occupant, type Segment
	} from './squareLayout';
	import {
		FLIP_LOOK, SQUARE_TIMELINE, cornerWindow, flipState, inkWindow, labelFadeWindow, labelOffset, labelWindow, linesWindow, numberWindow,
		ornamentFadeWindow, pointAlong, titleWindow, traceWindow, turnFrom, turnWindow
	} from './squareTimeline';
	import type { VedicChart } from './types';

	/**
	 * The square chart. `chart` null draws the empty frame. North needs a first house; without one the South drawing is used.
	 * `t`: ms since the build began (below 0: not begun; Infinity: complete), every frame a pure function of it, as
	 * the wheel. `onskip` ends the build (click, Enter or Space while it runs). `idle`: the empty chart's inner shape
	 * turns slowly while there is no chart.
	 */
	let {
		chart, style, division = 'd1', t = Infinity, onskip, idle = false
	}: { chart: VedicChart | null; style: ChartStyle; division?: Division; t?: number; onskip?: () => void; idle?: boolean } = $props();
	const msg = $derived(i18n.m);

	const first = $derived(chart ? firstSignOf(chart, division) : null);
	const north = $derived(style === 'north' && (chart === null || first !== null));
	const occ = $derived(chart ? occupants(chart, division) : null);

	interface Seg { text: string; cls: string; dx: number; dy: number; size: number | null }

	/** One text line per row of labels. Retrograde is a small raised R, uncertain a "?"; the dy of the next label puts the line level again. */
	function rows(labels: Occupant[], shape: HouseShape) {
		const { perRow, fontSize } = labelRows(labels.length, shape);
		const gap = fontSize * LABEL_GAP;
		const lines: Seg[][] = [];
		for (let i = 0; i < labels.length; i += perRow) {
			const line: Seg[] = [];
			let raised = false;
			labels.slice(i, i + perRow).forEach((l, k) => {
				line.push({ text: msg.vedic.abbr[l.id] + (l.uncertain ? '?' : ''), cls: l.id === 'lagna' ? 'asc' : 'pl', dx: k === 0 ? 0 : gap, dy: raised ? fontSize * MARK_RAISE : 0, size: null });
				raised = l.retrograde;
				if (raised) line.push({ text: 'R', cls: l.id === 'lagna' ? 'asc' : 'pl', dx: 0, dy: -fontSize * MARK_RAISE, size: fontSize * MARK_R_SCALE });
			});
			lines.push(line);
		}
		return { lines, fontSize, step: fontSize * LINE_STEP };
	}

	function fullName(o: Occupant) {
		if (o.id === 'lagna') return msg.vedic.lagna;
		if (o.id === 'rahu' || o.id === 'ketu') return msg.vedic.sanskrit[o.id];
		return msg.bodies[o.id];
	}

	/** House by house for North, sign by sign for South; empty ones are left out. */
	const label = $derived.by(() => {
		const head = msg.vedic.style.label + ': ' + msg.vedic.style[north ? 'north' : 'south'];
		if (!occ) return head;
		const parts: string[] = [];
		for (let i = 0; i < 12; i++) {
			const sign = north ? ((first ?? 0) + i) % 12 : i;
			const names = occ[sign].labels.map(fullName).join(', ');
			if (names) parts.push(`${north ? i + 1 + ' ' : ''}${msg.signs[sign]}: ${names}`);
		}
		return parts.length ? `${head}. ${parts.join('. ')}` : head;
	});

	// Ids inside this <svg> carry the instance's id: the page shows two squares at once.
	const uid = $props.id();
	const laserId = `square-laser-${uid}`;
	const tipId = `square-tip-${uid}`;
	const goldId = `square-gold-${uid}`;
	const axisId = `square-axis-${uid}`;
	const rot = (a: number) => `rotate(${a.toFixed(2)} 150 150)`;
	const xy = (n: number) => n.toFixed(2);

	/** Lines before the laser reaches them: drawn at this share of their final strength, as pencil before ink. */
	const PENCIL = 0.55;
	/** The empty chart's inner shape turns at the wheel's zodiac speed, in degrees a second. */
	const IDLE_SPEED = 4.5;

	// Idle: the inner diamond (North) or the centre ornament (South) turns slowly beside the form. It picks up where
	// it stopped, and its angle is where the cast's turn into place starts. None with reduced motion.
	let idleDeg = $state(0);
	$effect(() => {
		if (chart || !idle || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const base = untrack(() => idleDeg);
		let began: number | null = null;
		let raf = requestAnimationFrame(function spin(now: number) {
			began ??= now;
			idleDeg = base + ((now - began) / 1000) * IDLE_SPEED;
			raf = requestAnimationFrame(spin);
		});
		return () => cancelAnimationFrame(raf);
	});

	/** Where the turn into place starts: a gentle forward turn from the idle angle (a quarter turn after another chart). */
	let from = $state(turnFrom(0));
	let drawn: VedicChart | null = null;
	/** The shape's angle in the last frame drawn with a chart, so an idle spin after it goes on from there. */
	let lastAngle = 0;
	$effect.pre(() => {
		const c = chart;
		if (c && c !== drawn) from = turnFrom(drawn ? 0 : untrack(() => idleDeg));
		// Back to the empty chart: the idle spin starts where the shape is (0 after a finished build).
		if (!c && drawn) idleDeg = lastAngle;
		drawn = c;
	});

	// Frame values: a pure function of t once a chart is shown.
	const scale = $derived(division === 'd9' ? SQUARE_TIMELINE.D9_SCALE : 1);
	/** The birth chart turns its inner shape into place; the navamsa has no idle to continue from. */
	const turns = $derived(division === 'd1');
	const T = $derived(chart ? t : -1);
	/** Only while the build runs is there anything to skip; a navamsa waiting to be seen (t below 0) is a plain picture. */
	const building = $derived(!!chart && t >= 0 && t !== Infinity);
	/** Waiting to be seen: no tab stop at all. */
	const waiting = $derived(!!chart && t < 0);
	/** At rest the chart is drawn exactly as a still picture: one path for the lines, no wrappers' values. */
	const complete = $derived(!!chart && t === Infinity);
	const turnE = $derived(chart ? easeOutQuint(progress(T, turnWindow(scale))) : 0);
	const angle = $derived(chart ? (turns ? from * (1 - turnE) : 0) : idleDeg);
	$effect.pre(() => {
		if (chart) lastAngle = angle;
	});

	const traces = $derived(north ? NORTH_TRACES : SOUTH_TRACES);
	const tracePaths = $derived(traces.map((tr) => polylinePath(tr.points)));
	/** Each line: how much is inked, how strong its pencil is, its afterglow and the laser tip. */
	const tracing = $derived(
		traces.map((tr, i) => {
			const w = traceWindow(tr.phase, scale);
			const p = chart ? easeInOutSine(progress(T, w)) : 0;
			// North: the diamond brightens while it turns; the diagonals have no pencil beside the form (the idle shows
			// the diamond alone) and in the birth chart's build, only in the navamsa's.
			const pencil = !north ? PENCIL : tr.turns ? PENCIL + (1 - PENCIL) * turnE : chart && !turns ? PENCIL : 0;
			return { d: tracePaths[i], turning: tr.turns, p, pencil, glow: chart ? afterglow(T, w) : 0, tip: p > 0 && p < 1 ? pointAlong(tr.points, p) : null };
		})
	);
	const SWEEP_D = FRAME_SWEEP.map(polylinePath).join('');
	/** The laser's pass along the frame: two tips, then a glow over the whole frame. */
	const sweep = $derived.by(() => {
		if (!chart) return { glow: 0, tips: [] as [number, number][] };
		const w = inkWindow(scale);
		const p = easeInOutSine(progress(T, w));
		return { glow: afterglow(T, w), tips: p > 0 && p < 1 ? FRAME_SWEEP.map((s) => pointAlong(s, p)) : [] };
	});
	/** North: where the four diagonals meet, a flash as they finish. */
	const flash = $derived(chart && north ? afterglow(T, linesWindow(scale)) : 0);
	/** South's centre title, from the first flip. */
	const titleE = $derived(chart ? easeInOutSine(progress(T, titleWindow(scale))) : 0);
	/** South: the centre ornament, faded out as the short lines are inked; only the birth chart's build has one. */
	const ornament = $derived(north ? 0 : chart ? (turns ? PENCIL * (1 - progress(T, ornamentFadeWindow(scale))) : 0) : PENCIL);

	/** Where each house (North) or sign (South) comes in the flip order. */
	const NORTH_ORDER_OF = NORTH_HOUSES.map((_, i) => NORTH_FLIP_ORDER.indexOf(i + 1));
	const SOUTH_ORDER_OF = SOUTH_CELLS.map((_, sign) => SOUTH_FLIP_ORDER.indexOf(sign));
	const pointsOf = (poly: [number, number][]) => poly.map(([x, y]) => `${xy(x)},${xy(y)}`).join(' ');

	/** The parts in flip order: North's houses, South's cells, each with the axis it turns about. */
	const parts = $derived(
		north
			? NORTH_FLIP_ORDER.map((h) => ({ poly: NORTH_HOUSES[h - 1].poly, axis: NORTH_AXES[h - 1], lagna: h === 1 }))
			: SOUTH_FLIP_ORDER.map((sign) => ({ poly: southCell(sign), axis: SOUTH_AXES[sign], lagna: sign === first }))
	);
	/**
	 * Each part at this moment: its face (gold before and during the first half of its turn, the dark back after),
	 * its outline glint and its axis laser while it turns. Nothing at rest: the finished chart has no faces at all.
	 */
	const flips = $derived.by(() => {
		if (!chart || complete) return [];
		return parts.map((part, i) => {
			const f = flipState(T, i, scale);
			const shown = f.face > 0 || (part.lagna && f.turning && f.tint > 0);
			const points = shown ? pointsOf(f.turning ? projectFlip(part.poly, part.axis, f.theta, FLIP_LOOK.DEPTH) : part.poly) : '';
			return { ...f, points, axisLine: part.axis, lagna: part.lagna };
		});
	});
	/** The lagna part's tint: revealed by its own flip, the resting shape once it has landed (and at rest). */
	const lagnaFlip = $derived(flips.find((f) => f.lagna) ?? null);

	/** South: the stroke across the first sign's corner, drawn as that cell lands. */
	const cornerTrace = $derived.by(() => {
		if (!chart || first === null || north) return { p: 0 };
		return { p: easeInOutSine(progress(T, cornerWindow(SOUTH_ORDER_OF[first], scale))) };
	});

	interface Frame { opacity: string | undefined; transform: string | undefined }
	const REST: Frame = { opacity: undefined, transform: undefined };
	/** A sign number (North) or sign name (South) pops in about its own point as part `i` of the flip order lands. */
	function popFrame(i: number, [x, y]: [number, number]): Frame {
		if (complete) return REST;
		const n = progress(T, numberWindow(i, scale));
		const s = 0.55 + 0.45 * easeOutBack(n);
		return { opacity: clamp01(n * 2.5).toFixed(3), transform: `matrix(${s.toFixed(4)} 0 0 ${s.toFixed(4)} ${xy(x * (1 - s))} ${xy(y * (1 - s))})` };
	}
	/** The labels of part `i` arrive from the middle of the chart, outward, just after it lands. */
	function labelFrame(i: number, target: [number, number]): Frame {
		if (complete) return REST;
		const [dx, dy] = labelOffset(target, easeOutQuint(progress(T, labelWindow(i, scale))));
		return { opacity: progress(T, labelFadeWindow(i, scale)).toFixed(3), transform: `translate(${xy(dx)} ${xy(dy)})` };
	}
</script>

{#snippet block(labels: Occupant[], shape: HouseShape, cx: number, cy: number)}
	{@const r = rows(labels, shape)}
	{#each r.lines as line, k (k)}
		<text x={cx} y={cy - ((r.lines.length - 1) * r.step) / 2 + k * r.step} text-anchor="middle" dominant-baseline="middle" font-size={r.fontSize}>
			{#each line as s, j (j)}<tspan class={s.cls} dx={s.dx || undefined} dy={s.dy || undefined} font-size={s.size ?? undefined}>{s.text}</tspan>{/each}
		</text>
	{/each}
{/snippet}

{#snippet tip([x, y]: [number, number])}
	<g filter="url(#{tipId})">
		<circle cx={xy(x)} cy={xy(y)} r="3" fill="var(--laser)" opacity=".55" />
		<circle cx={xy(x)} cy={xy(y)} r="1.1" fill="var(--laser-core)" />
	</g>
{/snippet}

<!--
	The lines while the laser inks them: the part not yet reached in pencil, the part behind the tip in full. Each
	strength is one group carrying the opacity, with the paths inside it at full strength, so where lines cross or
	join they are no brighter than in the single resting path (group opacity composites the group once).
-->
{#snippet pencil(turning: boolean)}
	{@const shown = tracing.filter((tr) => tr.turning === turning && tr.p < 1 && tr.pencil > 0)}
	{#if shown.length}
		<g opacity={shown[0].pencil.toFixed(3)}>
			<g class="inked">
				{#each shown as tr, i (i)}<path class="line" stroke-width={LINE_STROKE} d={tr.d} pathLength="1" stroke-dasharray="1" stroke-dashoffset={(-tr.p).toFixed(4)} />{/each}
			</g>
		</g>
	{/if}
{/snippet}

{#snippet inking()}
	{@render pencil(false)}
	<!-- The inner diamond turns into place while it is inked. -->
	<g transform={rot(angle)}>{@render pencil(true)}</g>
	<g class="inked">
		{#each tracing as tr, i (i)}
			{#if tr.p > 0}
				<path class="line" stroke-width={LINE_STROKE} d={tr.d} pathLength="1" stroke-dasharray="1" stroke-dashoffset={(1 - tr.p).toFixed(4)} transform={tr.turning ? rot(angle) : undefined} />
			{/if}
		{/each}
	</g>
	{#each tracing as tr, i (i)}
		{#if tr.glow > 0 || tr.tip}
			<g transform={tr.turning ? rot(angle) : undefined}>
				{#if tr.glow > 0}
					<path d={tr.d} fill="none" stroke="var(--laser)" stroke-width="0.9" opacity={(tr.glow * 0.85).toFixed(3)} filter="url(#{laserId})" />
				{/if}
				{#if tr.tip}{@render tip(tr.tip)}{/if}
			</g>
		{/if}
	{/each}
{/snippet}

<!--
	The flip: each part's face under the lines, gold until it is edge on, then its dark back until it lands. The
	outline glints while it turns. The lagna's tint is drawn before (under) the faces.
-->
{#snippet faces()}
	{#each flips as f, i (i)}
		{#if f.face > 0}
			<polygon points={f.points} fill={f.front ? `url(#${goldId})` : 'var(--metal)'} opacity={f.face.toFixed(3)} stroke="var(--laser)" stroke-width="1.1" stroke-opacity={f.glint.toFixed(3)} stroke-linejoin="round" />
		{/if}
	{/each}
{/snippet}

<!-- While a part turns, a laser along its axis: a soft glow and a bright core. -->
{#snippet axes()}
	{#each flips as f, i (i)}
		{#if f.axis > 0}
			{@const [[x1, y1], [x2, y2]]: Segment = f.axisLine}
			<line {x1} {y1} {x2} {y2} stroke="var(--laser)" stroke-width="2.2" opacity={(0.8 * f.axis).toFixed(3)} filter="url(#{axisId})" />
			<line {x1} {y1} {x2} {y2} stroke="var(--laser-core)" stroke-width="0.6" opacity={(0.95 * f.axis).toFixed(3)} />
		{/if}
	{/each}
{/snippet}

<!-- The laser's pass along the frame: nothing is redrawn, only two tips and the glow they leave. -->
{#snippet frameSweep()}
	{#if sweep.glow > 0}
		<path d={SWEEP_D} fill="none" stroke="var(--laser)" stroke-width="0.9" opacity={(sweep.glow * 0.85).toFixed(3)} filter="url(#{laserId})" />
	{/if}
	{#each sweep.tips as p, i (i)}{@render tip(p)}{/each}
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex (tabindex is 0 only while role is "button") -->
<!-- The data attributes let the Download and Share menus find the birth chart in the drawing on screen. -->
<svg
	class="chart"
	viewBox="-8 -8 316 316"
	role={building ? 'button' : 'img'}
	tabindex={building ? 0 : waiting ? undefined : -1}
	aria-label={building ? msg.vedic.skipLabel : label}
	onclick={() => building && onskip?.()}
	onkeydown={(e) => {
		if (building && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			onskip?.();
		}
	}}
	class:clickable={building}
	data-division={division}
	data-style={north ? 'north' : 'south'}
>
	{#if !complete}
		<defs>
			<!-- In user space: most of these lines are level or upright, and a box of no height would clip their glow. -->
			<filter id={laserId} filterUnits="userSpaceOnUse" x="-20" y="-20" width="340" height="340">
				<feGaussianBlur stdDeviation="1.5" result="blur" />
				<feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
			</filter>
			<!-- The tips and the centre flash are circles with a real box: the wheel's small region, far cheaper per frame. -->
			<filter id={tipId} x="-50%" y="-50%" width="200%" height="200%">
				<feGaussianBlur stdDeviation="1.5" result="blur" />
				<feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
			</filter>
			{#if chart}
				<!-- The axis laser's glow: blur alone (the core is its own line), in user space for the level and upright axes. -->
				<filter id={axisId} filterUnits="userSpaceOnUse" x="-10" y="-10" width="320" height="320">
					<feGaussianBlur stdDeviation="1.3" />
				</filter>
				<!-- The flipping parts' gold, one gradient for all twelve (it follows each face's own box). -->
				<linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" style="stop-color: var(--laser); stop-opacity: 0.95" />
					<stop offset="0.5" style="stop-color: var(--metal); stop-opacity: 0.92" />
					<stop offset="1" style="stop-color: var(--metal2); stop-opacity: 0.88" />
				</linearGradient>
			{/if}
		</defs>
	{/if}
	{#if north}
		{#if first !== null}
			{#if complete || lagnaFlip?.tint === 1}
				<polygon class="tint" points={NORTH_HOUSES[0].poly.map((p) => p.join(',')).join(' ')} />
			{:else if lagnaFlip && lagnaFlip.tint > 0}
				<polygon class="tint" points={lagnaFlip.points} opacity={lagnaFlip.tint.toFixed(3)} />
			{/if}
		{/if}
		{#if !complete}{@render faces()}{/if}
		<rect class="frame" x="-3.5" y="-3.5" width="307" height="307" />
		<rect class="frame2" x="0" y="0" width="300" height="300" />
		{#if complete}
			<path class="line" stroke-width={LINE_STROKE} d={pathOf(NORTH_TRACES)} />
		{:else}
			{@render inking()}
			{@render axes()}
			{#if flash > 0}
				<g filter="url(#{tipId})" opacity={flash.toFixed(3)}>
					<circle cx="150" cy="150" r="5" fill="var(--laser)" opacity=".55" />
					<circle cx="150" cy="150" r="2" fill="var(--laser-core)" />
				</g>
			{/if}
			{@render frameSweep()}
		{/if}
		{#each NORTH_HOUSES as h, i (i)}
			{#if occ && first !== null}
				{@const sign = (first + i) % 12}
				{@const lf = labelFrame(NORTH_ORDER_OF[i], h.centre)}
				{@const nf = popFrame(NORTH_ORDER_OF[i], h.number)}
				<g opacity={lf.opacity} transform={lf.transform}>{@render block(occ[sign].labels, h.shape, h.centre[0], h.centre[1])}</g>
				<text class="num" x={h.number[0]} y={h.number[1]} text-anchor="middle" dominant-baseline="middle" font-size={NUM_FONT} opacity={nf.opacity} transform={nf.transform}>{sign + 1}</text>
			{/if}
		{/each}
	{:else}
		{#if first !== null}
			{#if complete || lagnaFlip?.tint === 1}
				<rect class="tint" x={SOUTH_CELLS[first][0] * 75} y={SOUTH_CELLS[first][1] * 75} width="75" height="75" />
			{:else if lagnaFlip && lagnaFlip.tint > 0}
				<polygon class="tint" points={lagnaFlip.points} opacity={lagnaFlip.tint.toFixed(3)} />
			{/if}
		{/if}
		{#if !complete}{@render faces()}{/if}
		<rect class="frame" x="-3.5" y="-3.5" width="307" height="307" />
		<rect class="frame2" x="0" y="0" width="300" height="300" />
		{#if complete}
			<path class="line" stroke-width={LINE_STROKE} d={pathOf(SOUTH_TRACES)} />
		{:else}
			{@render inking()}
			<!-- The wheel's rose in square form: it turns into place, then fades before the signs arrive. -->
			{#if ornament > 0}<g transform={rot(angle)} opacity={ornament.toFixed(3)}><path class="ornament" d="M150 90L210 150L150 210L90 150Z" /></g>{/if}
			{@render axes()}
			{@render frameSweep()}
		{/if}
		{#if first !== null}
			{@const x = SOUTH_CELLS[first][0] * 75}
			{@const y = SOUTH_CELLS[first][1] * 75}
			{#if complete}
				<path class="frame corner" d="M{x} {y + 20}L{x + 20} {y}" />
			{:else}
				{#if cornerTrace.p > 0}<path class="frame corner" d="M{x} {y + 20}L{x + 20} {y}" pathLength="1" stroke-dasharray="1" stroke-dashoffset={(1 - cornerTrace.p).toFixed(4)} />{/if}
				{#if cornerTrace.p > 0 && cornerTrace.p < 1}{@render tip(pointAlong([[x, y + 20], [x + 20, y]], cornerTrace.p))}{/if}
			{/if}
		{/if}
		{#if occ}
			{#each SOUTH_CELLS as [col, row], sign (sign)}
				{@const nx = col * 75 + (sign === first ? 24 : 6)}
				{@const nf = popFrame(SOUTH_ORDER_OF[sign], [nx, row * 75 + 13])}
				{@const lf = labelFrame(SOUTH_ORDER_OF[sign], [col * 75 + 37.5, row * 75 + 43])}
				<text class="sign {elementOf(sign)}" x={nx} y={row * 75 + 13} opacity={nf.opacity} transform={nf.transform}>{msg.signs[sign]}</text>
				<g opacity={lf.opacity} transform={lf.transform}>{@render block(occ[sign].labels, 'corner', col * 75 + 37.5, row * 75 + 43)}</g>
			{/each}
			<text class="mid" x="150" y="155" text-anchor="middle" opacity={complete ? undefined : titleE.toFixed(3)}>{division === 'd1' ? msg.vedic.d1 : msg.vedic.d9}</text>
		{/if}
	{/if}
</svg>

<style>
	/*
	 * Visible overflow: the laser's glow along the frame may reach a little past the drawing. The picture is 316 u
	 * wide (the outer frame sits outside the square) but keeps the size it had at 308 u: it is that much wider than
	 * its cell, the extra hanging 4 u over each edge, so a unit is as large on the page as before.
	 */
	.chart { display: block; width: calc(100% * 316 / 308); height: auto; margin: calc(-100% * 4 / 308); overflow: visible; }
	.clickable { cursor: pointer; }
	/* No box after a mouse click; keyboard users get a thin ring instead, as on the wheel. */
	.chart:focus { outline: none; }
	.chart:focus-visible { outline: 1.5px solid var(--metal); outline-offset: 0.375rem; }
	/* Every text has a halo of the page colour, so lines pass under it (the wheel's 6 u halo at this scale). */
	text { font-family: var(--mono); paint-order: stroke; stroke: var(--bg); stroke-width: 2.5px; stroke-linejoin: round; }
	/* The wheel's double rim in square form: a gold rule and a fainter hairline inside it, on which the house lines end. */
	.frame { stroke: var(--metal); fill: none; stroke-width: 1; }
	.frame2 { stroke: var(--metal); fill: none; stroke-width: 0.5; opacity: 0.6; }
	.corner { stroke: var(--metal); }
	/* House lines in the wheel's cusp gold; the width comes from LINE_STROKE. */
	.line { stroke: var(--metal); fill: none; opacity: 0.55; }
	/* While being drawn the group carries the lines' strength, the paths inside it are full. */
	.inked { opacity: 0.55; }
	.inked .line { opacity: 1; }
	.tint { fill: var(--glow); }
	/* South's centre ornament, only while the chart is empty or being drawn. */
	.ornament { fill: none; stroke: var(--metal); stroke-width: 0.6; }
	.pl { fill: var(--ink); font-weight: 500; }
	.asc { fill: var(--metal); font-weight: 500; }
	.num { fill: var(--metal); }
	.sign { font: 8.5px var(--sans); letter-spacing: 0.04em; fill: currentColor; }
	.mid { fill: var(--dim); font: italic 17px var(--serif); }
</style>

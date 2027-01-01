<script lang="ts">
	import { onMount } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { BODY_GLYPHS, SIGN_GLYPHS } from '$lib/astro/glyphs';
	import { PLANETS } from '$lib/astro/electionTypes';
	import { MINUTE, SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
	import type { Chart, BodyId } from '$lib/astro/types';
	import { passMinute } from './dayWindow';
	import { ROSE_DAYS, roseData, rosePoint, type RosePlanet, type RosePoint } from './rose';
	import { createThreads, projectThread, type ThreadYears, type ThreadTrack } from './threads';

	let {
		chart,
		first,
		last,
		moment,
		zone,
		setMinute,
		focus,
		selected
	}: {
		focus: (id: BodyId | null) => void;
		selected: BodyId | null;
		chart: Chart;
		first: number;
		last: number;
		moment: number;
		zone: string;
		setMinute: (jd: number) => void;
	} = $props();
	const m = $derived(i18n.m);
	const copy = $derived(m.dayDashboard.patterns);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const stamp = $derived(
		new Intl.DateTimeFormat(intl, { timeZone: zone, day: 'numeric', month: 'short', year: 'numeric' })
	);
	const yearLabel = $derived(new Intl.NumberFormat(intl, { style: 'unit', unit: 'year', unitDisplay: 'long' }));
	const au = $derived(new Intl.NumberFormat(intl, { maximumFractionDigits: 4 }));
	function date(jd: number) {
		return new Date(Math.round((jd - 2440587.5) * 86400000));
	}
	const min = $derived(Math.max(first, SKY_FROM));
	const max = $derived(Math.min(last, SKY_UNTIL - MINUTE));
	let host: HTMLDivElement;
	let visible = $state(false);
	onMount(() => {
		const watcher = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					visible = true;
					watcher.disconnect();
					anchor = start;
				}
			},
			{ rootMargin: '180px' }
		);
		watcher.observe(host);
		return () => watcher.disconnect();
	});

	const planets = PLANETS.filter((p): p is RosePlanet => p !== 'sun' && p !== 'moon');
	const planet = $derived(planets.find((p) => p === selected) ?? 'venus');
	let solar = $state(true);
	let spin = $state(0);
	let tilt = $state(0);
	let years = $state<ThreadYears>(30);
	let rotation = $state(0);
	const periods: ThreadYears[] = [10, 30, 100];
	const rad = Math.PI / 180;
	const path = (points: string[]) => 'M' + points.join('L');
	const pair = (x: number, y: number) => x.toFixed(2) + ',' + y.toFixed(2);
	// Keep the same eight-year sample while the cursor moves inside it, including a jump to a close approach.
	let anchor = $state<number | null>(null);
	const start = $derived(
		anchor !== null && moment >= anchor && moment <= anchor + ROSE_DAYS
			? anchor
			: Math.max(min, Math.min(Math.floor(moment / 365) * 365 - 365, max - ROSE_DAYS))
	);
	const rose = $derived.by(() => {
		if (!visible) return null;
		try {
			return roseData(start, planet);
		} catch {
			return null;
		}
	});
	const project = $derived.by(() => {
		if (!rose) return null;
		const radius = (p: RosePoint) => (solar ? Math.max(Math.hypot(...p.earth), Math.hypot(...p.body)) : p.au);
		const scale = 124 / Math.max(...rose.samples.map(radius));
		const c = Math.cos(spin * rad),
			s = Math.sin(spin * rad);
		return (p: RosePoint, earth = false) => {
			const [x, y, z] = earth ? p.earth : solar ? p.body : p.body.map((v, i) => v - p.earth[i]);
			return pair(
				200 + scale * (x * c - y * s),
				150 - scale * ((x * s + y * c) * Math.cos(tilt * rad) + z * Math.sin(tilt * rad))
			);
		};
	});
	const lines = $derived.by(() => {
		const pos = project;
		if (!rose || !pos) return null;
		const samples = rose.samples;
		return {
			orbit: path(samples.map((p) => pos(p))),
			earth: solar ? path(samples.map((p) => pos(p, true))) : '',
			chords: solar
				? samples
						.filter((_, i) => i % 4 === 0)
						.map((p) => 'M' + pos(p, true) + 'L' + pos(p))
						.join('')
				: '',
			hits: rose.hits.map((p) => ({ ...p, xy: pos(p, solar) }))
		};
	});
	const now = $derived(rose ? rosePoint(moment, planet) : null);
	function jump(jd: number) {
		anchor = start;
		setMinute(Math.max(min, Math.min(max, passMinute(jd))));
	}

	const sample = $derived(createThreads(chart));
	const threads = $derived.by(() => {
		if (!visible) return null;
		try {
			return sample(moment, years, min, max);
		} catch {
			return null;
		}
	});
	const highlight = $derived(threads?.tracks.some((t) => t.id === selected) ? selected : null);
	function xy(lon: number, f: number) {
		const p = projectThread(lon, f, rotation);
		return pair(p.x, p.y);
	}
	function trail(t: ThreadTrack, start: number) {
		const coords: string[] = [];
		for (let i = 0; i < t.points.length; i++) {
			const p = t.points[i];
			if (i > 0 && t.points[i - 1].jd < moment && moment < p.jd) coords.push(xy(t.current, fraction));
			coords.push(xy(p.lon, (p.jd - start) / range));
		}
		return path(coords);
	}
	const levels = Array.from({ length: 11 }, (_, i) => i / 10);
	function ring(f: number) {
		return path(Array.from({ length: 73 }, (_, i) => xy(i * 5, f)));
	}
	const fraction = $derived(
		threads && threads.end > threads.start ? (moment - threads.start) / (threads.end - threads.start) : 0
	);
	const range = $derived(threads ? threads.end - threads.start : 0);
	let drag: {
		id: number;
		x: number;
		y: number;
		angle: number;
		tilt: number;
		time: number;
		span: number;
		rose: boolean;
	} | null = null;
	function begin(e: PointerEvent & { currentTarget: SVGSVGElement }, isRose: boolean) {
		if (drag || e.button !== 0) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		drag = {
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY,
			angle: isRose ? spin : rotation,
			tilt,
			time: moment,
			span: range,
			rose: isRose
		};
	}
	function move(e: PointerEvent & { currentTarget: SVGSVGElement }) {
		if (!drag || e.pointerId !== drag.id) return;
		const dx = e.clientX - drag.x,
			dy = e.clientY - drag.y;
		const angle = Math.round(((drag.angle + (dx * 360) / e.currentTarget.clientWidth) % 360) + 360) % 360;
		if (drag.rose) {
			spin = angle;
			tilt = Math.max(-80, Math.min(80, Math.round(drag.tilt - dy / 2)));
		} else if (Math.abs(dx) >= Math.abs(dy)) rotation = angle;
		else
			setMinute(
				Math.min(max, Math.max(min, passMinute(drag.time - (drag.span * dy) / e.currentTarget.clientHeight)))
			);
	}
	function tap(e: PointerEvent & { currentTarget: SVGSVGElement }) {
		if (!drag || drag.id !== e.pointerId || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) return;
		const matrix = e.currentTarget.getScreenCTM();
		if (!matrix) return;
		const local = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
		if (drag.rose && lines) {
			const closest = lines.hits
				.map((hit) => {
					const [x, y] = hit.xy.split(',').map(Number);
					return { jd: hit.jd, d: Math.hypot(x - local.x, y - local.y) };
				})
				.sort((a, b) => a.d - b.d)[0];
			if (closest?.d <= 14) jump(closest.jd);
		} else if (!drag.rose && threads) {
			const closest = threads.tracks
				.map((t) => {
					const { x, y } = projectThread(t.current, fraction, rotation);
					return { id: t.id, d: Math.hypot(x - local.x, y - local.y) };
				})
				.sort((a, b) => a.d - b.d)[0];
			if (closest?.d <= 14) focus(closest.id === highlight ? null : closest.id);
		}
	}
	function finish(e: PointerEvent) {
		if (drag?.id === e.pointerId) drag = null;
	}
</script>

<div class="patterns" bind:this={host}>
	<section class="card rose" style:--accent="var(--p-{planet})">
		<h4>{copy.rose}</h4>
		<div class="bar">
			<select
				aria-label={m.returns.planet}
				value={planet}
				onchange={(e) => focus(planets.find((p) => p === e.currentTarget.value) ?? null)}
			>
				{#each planets as body (body)}<option value={body}>{m.bodies[body]}</option>{/each}
			</select>
			<div class="switch" role="group" aria-label={copy.projection}>
				<button type="button" aria-pressed={solar} onclick={() => (solar = true)}>{copy.sun}</button>
				<button type="button" aria-pressed={!solar} onclick={() => (solar = false)}>{copy.earth}</button>
			</div>
			<button
				type="button"
				class="reset"
				onclick={() => {
					spin = 0;
					tilt = 0;
				}}
			>
				{copy.reset}
			</button>
		</div>
		<p>{copy.roseHelp}</p>
		<svg
			viewBox="0 0 400 300"
			role="img"
			aria-label={copy.rose}
			onpointerdown={(e) => begin(e, true)}
			onpointermove={move}
			onpointerup={tap}
			onlostpointercapture={finish}
		>
			{#if lines && project && now}
				<circle cx="200" cy="150" r="146" class="grid" />
				{#each SIGN_GLYPHS as glyph, i (glyph)}
					<text
						class="sym sign"
						x={200 + 136 * Math.cos((i * 30 + 15 + spin) * rad)}
						y={150 - 136 * Math.sin((i * 30 + 15 + spin) * rad)}
					>
						{glyph}
					</text>
				{/each}
				<path d={lines.orbit} class="planet" />
				{#if solar}
					<path d={lines.earth} class="earth" />
					<path d={lines.chords} class="chords" />
				{/if}
				{#if lines.hits.length > 1}<path class="star" d={path(lines.hits.map((h) => h.xy))} />{/if}
				{#each lines.hits as hit (hit.jd)}
					<circle
						class="hit"
						class:exact={Math.abs(hit.jd - moment) < MINUTE / 2}
						transform="translate({hit.xy})"
						r="3.5"
					/>
				{/each}
				<circle class="core" cx="200" cy="150" r="6" />
				<text class="sym body" transform="translate({project(now)})">{BODY_GLYPHS[planet].glyph}</text>
				{#if solar}<circle class="earth-now" transform="translate({project(now, true)})" r="4" />{/if}
			{/if}
		</svg>
		{#if visible && !rose}<p role="alert">{m.errors.calculation}</p>{/if}
		<div class="range">{stamp.format(date(start))} – {stamp.format(date(start + ROSE_DAYS))}</div>
		<label>{copy.rotation}<input type="range" min="0" max="359" bind:value={spin} /><span>{spin}°</span></label>
		<label>{copy.tilt}<input type="range" min="-80" max="80" bind:value={tilt} /><span>{tilt}°</span></label>
		{#if lines}
			<h5>{copy.approaches} · {copy.distance}</h5>
			<div class="events">
				{#each lines.hits as hit (hit.jd)}
					<button
						type="button"
						class="encounter"
						aria-pressed={Math.abs(hit.jd - moment) < MINUTE / 2}
						onclick={() => jump(hit.jd)}
					>
						<time datetime={date(passMinute(hit.jd)).toISOString()}>
							{stamp.format(date(passMinute(hit.jd)))}
						</time>
						<span>{au.format(hit.au)}</span>
					</button>
				{/each}
			</div>
		{/if}
	</section>
	<section class="card threads">
		<h4>{copy.threads}</h4>
		<div class="bar">
			<select aria-label={m.tunnel.span} bind:value={years}>
				{#each periods as duration (duration)}<option value={duration}>
						{yearLabel.format(duration)}
					</option>{/each}
			</select>
			<button
				type="button"
				class="reset"
				onclick={() => {
					rotation = 0;
					focus(null);
				}}
			>
				{copy.reset}
			</button>
		</div>
		<p>{copy.threadHelp}</p>
		<svg
			viewBox="0 0 400 300"
			role="img"
			aria-label={copy.threads}
			onpointerdown={(e) => begin(e, false)}
			onpointermove={move}
			onpointerup={tap}
			onlostpointercapture={finish}
		>
			{#if threads}
				{#each levels as f (f)}<path class="grid" d={ring(f)} />{/each}
				{#each SIGN_GLYPHS as glyph, i (glyph)}
					<path class="grid" d="M{xy(i * 30, 0)}L{xy(i * 30, 1)}" />
				{/each}
				<path class="star" d={ring(fraction)} />
				{#each threads.tracks as t (t.id)}
					<g style:--accent="var(--p-{t.id})" opacity={highlight && highlight !== t.id ? 0.19 : 1}>
						<path class="guide" d="M{xy(t.natal, 0)}L{xy(t.natal, 1)}" />
						<path class="planet" class:chosen={highlight === t.id} d={trail(t, threads.start)} />
						<circle class="point" transform="translate({xy(t.current, fraction)})" r="4" />
					</g>
				{/each}
			{/if}
		</svg>
		{#if visible && !threads}<p role="alert">{m.errors.calculation}</p>{/if}
		{#if threads}
			<div class="range">{stamp.format(date(threads.start))} – {stamp.format(date(threads.end))}</div>
			<label>
				{copy.rotation}<input type="range" min="0" max="359" bind:value={rotation} /><span>{rotation}°</span>
			</label>
			<label>
				{copy.threadsDate}
				<input
					type="range"
					min={Math.round(min * 1440)}
					max={Math.round(max * 1440)}
					value={Math.round(moment * 1440)}
					aria-valuetext={stamp.format(date(moment))}
					oninput={(e) => setMinute(e.currentTarget.valueAsNumber / 1440)}
				/>
				<span>{stamp.format(date(moment))}</span>
			</label>
			<div class="filters">
				{#each threads.tracks as track (track.id)}
					<button
						type="button"
						aria-pressed={highlight === track.id}
						onclick={() => focus(highlight === track.id ? null : track.id)}
					>
						<span class="sym" style:color="var(--p-{track.id})" aria-hidden="true">
							{BODY_GLYPHS[track.id].glyph}
						</span>
						{m.bodies[track.id]}
					</button>
				{/each}
			</div>
		{/if}
	</section>
</div>

<style>
	.patterns {
		display: grid;
		grid-column: 1/-1;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
		min-height: 34rem;
	}
	@container (min-width:64rem) {
		.patterns {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.card {
		min-width: 0;
		padding: 0.875rem;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
	}
	h4 {
		margin: 0 0 0.625rem;
		font: 500 1.125rem/1.25 var(--serif);
	}
	h5,
	p,
	.range {
		margin: 0.5rem 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	.range {
		text-align: center;
	}
	.bar,
	.filters,
	.switch {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
	}
	.reset {
		margin-inline-start: auto;
	}
	button,
	select {
		min-height: 2.75rem;
		min-width: 2.75rem;
		max-width: 100%;
		padding: 0.375rem 0.625rem;
		font-size: 0.875rem;
		color: var(--ink);
		text-align: start;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
	}
	select {
		padding-inline-end: 2rem;
	}
	button[aria-pressed='true'] {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	button:hover {
		border-color: var(--metal);
		transform: none;
	}
	button:focus-visible,
	select:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	svg {
		display: block;
		width: 100%;
		max-height: 23rem;
		margin: auto;
		overflow: visible;
		touch-action: none;
		cursor: grab;
		user-select: none;
	}
	svg:active {
		cursor: grabbing;
	}
	path,
	.grid {
		fill: none;
		stroke-linejoin: round;
	}
	.grid {
		stroke: var(--faint);
		stroke-width: 0.6;
		opacity: 0.4;
	}
	text {
		font-size: 13px;
		text-anchor: middle;
		dominant-baseline: central;
		fill: var(--dim);
	}
	.planet,
	.guide {
		stroke: var(--accent);
		stroke-width: 1.4;
	}
	.guide {
		stroke-dasharray: 2 5;
		opacity: 0.5;
	}
	.chosen {
		stroke-width: 2.5;
	}
	.point {
		fill: var(--accent);
		stroke: var(--panel);
	}
	.earth,
	.chords {
		stroke: var(--soft);
	}
	.chords {
		opacity: 0.18;
		stroke-width: 0.75;
	}
	.star {
		stroke: var(--metal);
		stroke-width: 1.75;
	}
	.core,
	.hit {
		fill: var(--metal);
		stroke: var(--panel);
	}
	.hit,
	.core {
		filter: drop-shadow(0 0 3px var(--metal));
	}
	.point {
		filter: drop-shadow(0 0 2px var(--accent));
	}
	.hit.exact {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.earth-now {
		fill: var(--soft);
	}
	.body {
		font-size: 21px;
		paint-order: stroke;
		stroke: var(--panel);
		stroke-width: 4;
		fill: var(--accent);
	}
	label {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		color: var(--dim);
	}
	input {
		flex: 1;
		min-width: 5rem;
		max-width: 100%;
		height: 2.75rem;
		accent-color: var(--metal);
	}
	.events {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(12rem, 100%), 1fr));
		gap: 0.375rem;
		max-height: 10rem;
		padding: 0.25rem;
		overflow: auto;
	}
	.encounter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.375rem;
		font-variant-numeric: tabular-nums;
	}
	.encounter span {
		color: var(--metal);
	}
	.filters {
		margin-top: 0.5rem;
	}
	.filters .sym {
		font-size: 1.125rem;
	}
</style>

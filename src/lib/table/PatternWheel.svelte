<script lang="ts">
	import { formatDegMin, formatLon, norm360 } from '$lib/astro/format';
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import type { Pattern, PatternEdge } from '$lib/astro/patterns';
	import type { AspectType, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { polar, spreadLabels } from '$lib/wheel/geometry';

	interface Props {
		chart: Chart;
		pattern: Pattern;
		/** The edge to emphasize, chosen by the parent. Its bodies may come in either order. */
		edge: PatternEdge | null;
	}
	let { chart, pattern, edge }: Props = $props();

	/** Radii in the 1000-unit wheel of polar(). At 240px one CSS pixel is about 4 units. */
	const R = { outer: 490, sign: 454, dial: 418, lead: 398, glyph: 364, degree: 278, hub: 220 };
	/** Degrees between neighbouring labels: enough for two degree labels side by side on their circle. */
	const LABEL_GAP = 21;
	const MAJOR: Partial<Record<number, AspectType>> = {
		0: 'conjunction',
		60: 'sextile',
		90: 'square',
		120: 'trine',
		180: 'opposition'
	};

	const id = $props.id();
	const m = $derived(i18n.m);
	const f = (n: number) => n.toFixed(1);

	/** Major aspects are solid. The extra angles have no glyph, so they are dashed and named by their degrees. */
	function aspectOf(angle: number) {
		const degrees = Math.round(angle);
		const type = MAJOR[degrees];
		if (type) return { type, tone: ASPECT_TONE[type], text: ASPECT_GLYPHS[type] };
		return { type: null, tone: 'neut' as const, text: `${degrees}°` };
	}

	/** Orbs read as in the list beside the wheel: decimal degrees in the page's language. */
	const tenths = $derived(
		new Intl.NumberFormat(LOCALE_INFO[i18n.locale].intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
	);

	/** Without a birth time there is no Ascendant, and 0° Aries is on the left. */
	const asc = $derived(chart.points.find((p) => p.id === 'asc')?.lon ?? 0);
	const at = $derived((lon: number, r: number) => polar(lon, r, asc));

	const signs = $derived(
		SIGN_GLYPHS.map((glyph, i) => ({
			glyph,
			element: elementOf(i),
			from: at(i * 30, R.dial),
			to: at(i * 30, R.outer),
			mid: at(i * 30 + 15, R.sign)
		}))
	);
	const ticks = $derived(
		Array.from({ length: 72 }, (_, i) => ({
			from: at(i * 5, R.dial),
			to: at(i * 5, R.dial - (i % 2 ? 8 : 14))
		}))
	);

	const bodies = $derived.by(() => {
		const points = pattern.bodies.flatMap((body) => chart.points.find((p) => p.id === body) ?? []);
		const spots = spreadLabels(
			points.map((p) => p.lon),
			LABEL_GAP
		);
		return points.map((p, i) => {
			// The Moon moves up to 15° in a day, so without a birth time its degree is only approximate.
			const approx = p.id === 'moon' && !chart.input.timeKnown ? '≈' : '';
			return {
				id: p.id,
				lon: p.lon,
				mark: at(p.lon, R.dial),
				lead: at(spots[i], R.lead),
				glyph: at(spots[i], R.glyph),
				degree: at(spots[i], R.degree),
				dot: at(p.lon, R.hub),
				short: `${approx}${formatLon(p.lon).deg}°`,
				full: `${m.bodies[p.id]} ${approx}${formatDegMin(p.lon)} ${m.signs[p.sign]}`
			};
		});
	});

	const lines = $derived(
		pattern.edges.flatMap((e) => {
			const from = bodies.find((b) => b.id === e.a)?.dot;
			const to = bodies.find((b) => b.id === e.b)?.dot;
			return from && to
				? [{ a: e.a, b: e.b, from, to, orb: `${tenths.format(e.orb)}°`, ...aspectOf(e.angle) }]
				: [];
		})
	);
	const active = $derived(
		edge
			? (lines.find((l) => (l.a === edge.a && l.b === edge.b) || (l.a === edge.b && l.b === edge.a)) ?? null)
			: null
	);

	const shape = $derived(
		[...bodies]
			.sort((a, b) => norm360(a.lon) - norm360(b.lon))
			.map((b) => b.dot.map(f).join(','))
			.join(' ')
	);

	const describe = (line: (typeof lines)[number]) =>
		`${m.bodies[line.a]} – ${m.bodies[line.b]}: ${line.type ? m.aspects[line.type] : line.text}, ${m.patterns.orb} ${line.orb}`;
	const description = $derived([...bodies.map((b) => b.full), ...lines.map(describe)].join('; '));
</script>

<svg viewBox="0 0 1000 1000" role="img" aria-label={m.patterns[pattern.kind]} aria-describedby="{id}-desc">
	<desc id="{id}-desc">{description}</desc>

	<circle class="face" cx="500" cy="500" r={R.outer} />
	<g class="rings">
		<circle cx="500" cy="500" r={R.dial} />
		<circle class="hub" cx="500" cy="500" r={R.hub} />
		{#each ticks as tick}
			<line x1={f(tick.from[0])} y1={f(tick.from[1])} x2={f(tick.to[0])} y2={f(tick.to[1])} />
		{/each}
		{#each signs as sign}
			<line x1={f(sign.from[0])} y1={f(sign.from[1])} x2={f(sign.to[0])} y2={f(sign.to[1])} />
		{/each}
	</g>
	{#each signs as sign}
		<text class="sym sign" x={f(sign.mid[0])} y={f(sign.mid[1])} fill="var(--{sign.element})">{sign.glyph}</text>
	{/each}

	<polygon class="shape" points={shape} />
	<g class="lines" class:quiet={active !== null}>
		{#each lines as line (`${line.a}-${line.b}`)}
			<line
				class={line.tone}
				class:minor={line.type === null}
				x1={f(line.from[0])}
				y1={f(line.from[1])}
				x2={f(line.to[0])}
				y2={f(line.to[1])}
			/>
		{/each}
	</g>
	<!-- Drawn again over the others, so that no crossing line cuts it. -->
	{#if active}
		<g class="active {active.tone}">
			{#each ['glow', 'core'] as layer (layer)}
				<line
					class={layer}
					class:minor={layer === 'core' && active.type === null}
					x1={f(active.from[0])}
					y1={f(active.from[1])}
					x2={f(active.to[0])}
					y2={f(active.to[1])}
				/>
			{/each}
		</g>
	{/if}

	{#each bodies as body (body.id)}
		{@const glyph = BODY_GLYPHS[body.id]}
		<g class="body" class:selected={active !== null && (active.a === body.id || active.b === body.id)}>
			<line x1={f(body.mark[0])} y1={f(body.mark[1])} x2={f(body.lead[0])} y2={f(body.lead[1])} />
			<circle class="dot" cx={f(body.dot[0])} cy={f(body.dot[1])} r="8" />
			<circle class="halo" cx={f(body.glyph[0])} cy={f(body.glyph[1])} r="37" />
			<text class="planet" class:sym={!glyph.isText} x={f(body.glyph[0])} y={f(body.glyph[1])}>
				{glyph.glyph}
			</text>
			<text class="degree" x={f(body.degree[0])} y={f(body.degree[1])}>{body.short}</text>
		</g>
	{/each}

	<!-- In the centre, where it cannot meet the planets' labels whichever edge is chosen. -->
	{#if active}
		<g class="readout {active.tone}">
			<rect x="412" y="436" width="176" height="128" rx="24" />
			<text class="aspect" class:sym={active.type !== null} x="500" y="473">{active.text}</text>
			<text class="orb" x="500" y="530">{active.orb}</text>
		</g>
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		max-width: 30rem;
		height: auto;
		aspect-ratio: 1;
		margin-inline: auto;
	}
	text {
		text-anchor: middle;
		dominant-baseline: central;
	}
	/* Line widths are in CSS pixels, so that a small wheel keeps them readable. */
	line,
	circle,
	rect {
		vector-effect: non-scaling-stroke;
	}
	.face {
		fill: var(--bg);
		stroke: var(--metal);
		stroke-width: 1.25px;
	}
	.rings {
		fill: none;
		stroke: var(--metal);
		stroke-opacity: 0.55;
		stroke-width: 0.75px;
	}
	.hub {
		stroke-opacity: 0.35;
	}
	.sign {
		font-size: 50px;
	}
	.shape {
		fill: var(--metal);
		fill-opacity: 0.07;
	}
	.lines line,
	.active line {
		stroke: currentcolor;
		stroke-linecap: round;
	}
	.lines {
		transition: opacity 0.15s;
	}
	.lines line {
		stroke-width: 1.75px;
	}
	/* Hard aspects are heavier as well as warmer, and the extra angles are dashed: never colour alone. */
	.lines .hard {
		stroke-width: 2.25px;
	}
	.lines .minor {
		stroke-width: 1.75px;
		stroke-dasharray: 5 4;
	}
	.quiet {
		opacity: 0.3;
	}
	.active .glow {
		stroke-opacity: 0.22;
		stroke-width: 9px;
	}
	.active .core {
		stroke-width: 3.25px;
	}
	.active .minor {
		stroke-dasharray: 8 6;
	}
	.body line {
		stroke: var(--metal);
		stroke-width: 1.5px;
	}
	.dot {
		fill: var(--metal);
	}
	.halo {
		fill: none;
	}
	.planet,
	.degree {
		fill: var(--ink);
	}
	.planet {
		font-size: 66px;
	}
	.degree,
	.orb {
		font-family: var(--mono);
		font-size: 42px;
		font-weight: 500;
	}
	/* The two planets of the chosen edge: a filled disc, as in the return charts. */
	.selected .halo {
		fill: var(--metal);
	}
	.selected .planet {
		fill: var(--btn-ink);
		font-size: 54px;
	}
	.readout rect {
		fill: var(--bg);
		stroke: currentcolor;
		stroke-width: 1.25px;
	}
	.aspect {
		fill: currentcolor;
		font-family: var(--mono);
		font-size: 50px;
		font-weight: 500;
	}
	.aspect.sym {
		font-family: 'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', serif;
		font-size: 62px;
		font-weight: 400;
	}
	.orb {
		fill: var(--ink);
	}
</style>

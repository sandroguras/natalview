<script lang="ts">
	import type { DirectionMode } from '$lib/astro/directions';
	import { formatDegMin, norm360 } from '$lib/astro/format';
	import { BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { ALL_BODIES, type BodyId, type Chart, type Point } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { polar, spreadLabels } from '$lib/wheel/geometry';

	interface Props {
		natal: Chart;
		returned: Chart;
		body: BodyId | null;
		onPick?: (id: BodyId) => void;
		returnedLabel?: string;
		/** Timing panel layout with a view switcher in narrow columns. */
		compact?: boolean;
		paired?: boolean;
		method?: 'sky' | DirectionMode;
	}
	let {
		natal,
		returned,
		body: focusBody,
		onPick,
		returnedLabel,
		method,
		paired = $bindable(false),
		compact = false
	}: Props = $props();

	type View = 'natal' | 'returned';
	/** The wheel a narrow compact layout shows. The other one stays in the page, hidden by the stylesheet. */
	// Switching technique reveals the new wheel while preserving the selected planet.
	let choice = $derived({ method, view: 'returned' as View });
	const view = $derived(paired ? 'both' : choice.view);

	/** The square viewBox: the 1000-unit wheel of polar(), with room around it for the names of the angles. */
	const VIEW = { min: -60, size: 1120 };
	/** Radii in wheel units. */
	const R = {
		outer: 480,
		sign: 440,
		dial: 400,
		lead: 370,
		glyph: 330,
		house: 250,
		number: 215,
		hub: 180,
		angle: 522
	};
	/** Degrees between neighbouring glyphs: about 75 units on the glyph circle, so 62-unit glyphs stay apart. */
	const GLYPH_GAP = 13;
	/** How far from a glyph, in CSS pixels, a tap still picks it. The nearest one wins. */
	const REACH = 28;

	const id = $props.id();
	const m = $derived(i18n.m);
	const comparisonLabel = $derived(returnedLabel ?? m.returns.returned);
	const f = (n: number) => n.toFixed(1);
	const isAngle = (p: Point) => p.id === 'asc' || p.id === 'mc';

	/** Everything one wheel draws. Without a birth time there are no cusps and no angles, and 0° Aries is on the left. */
	function layout(chart: Chart) {
		const asc = chart.points.find((p) => p.id === 'asc')?.lon ?? 0;
		const at = (lon: number, r: number) => polar(lon, r, asc);
		const bodies = chart.points.filter((p) => !isAngle(p));
		const angles = chart.points.filter(isAngle);
		const bodySpots = spreadLabels(
			bodies.map((p) => p.lon),
			GLYPH_GAP
		);
		const angleSpots = spreadLabels(
			angles.map((p) => p.lon),
			GLYPH_GAP
		);
		const cusps = chart.cusps ?? [];
		return {
			points: chart.points,
			signs: SIGN_GLYPHS.map((glyph, i) => ({
				glyph,
				element: elementOf(i),
				from: at(i * 30, R.dial),
				to: at(i * 30, R.outer),
				mid: at(i * 30 + 15, R.sign)
			})),
			ticks: Array.from({ length: 72 }, (_, i) => ({
				from: at(i * 5, R.dial),
				to: at(i * 5, R.dial - (i % 2 ? 8 : 14))
			})),
			houses: cusps.map((cusp, i) => ({
				number: i + 1,
				from: at(cusp, R.hub),
				to: at(cusp, R.dial),
				mid: at(cusp + norm360(cusps[(i + 1) % cusps.length] - cusp) / 2, R.number)
			})),
			angles: angles.map((p, i) => ({
				id: p.id,
				from: at(p.lon, R.hub),
				to: at(p.lon, R.outer),
				oppositeFrom: at(p.lon + 180, R.hub),
				oppositeTo: at(p.lon + 180, R.outer),
				spot: at(angleSpots[i], R.angle)
			})),
			bodies: bodies.map((p, i) => ({
				id: p.id,
				dot: at(p.lon, R.dial),
				lead: at(bodySpots[i], R.lead),
				spot: at(bodySpots[i], R.glyph)
			}))
		};
	}
	type Layout = ReturnType<typeof layout>;

	const natalWheel = $derived(layout(natal));
	const returnedWheel = $derived(layout(returned));

	const ids = $derived(
		ALL_BODIES.filter((body) => [natal, returned].some((chart) => chart.points.some((p) => p.id === body)))
	);
	let picked = $derived(focusBody);
	function pick(body: BodyId) {
		picked = body;
		onPick?.(body);
	}
	/** A body that new charts no longer hold (an asteroid switched off, an angle without a time) gives way to the first. */
	const selected = $derived(picked === null || ids.includes(picked) ? picked : (ids[0] ?? 'sun'));

	/** A shortcut for the pointer: picks the glyph nearest to the tap. The buttons offer every body to everyone. */
	function pickNearest(event: MouseEvent & { currentTarget: SVGSVGElement }, wheel: Layout) {
		const box = event.currentTarget.getBoundingClientRect();
		if (!box.width) return;
		const unit = VIEW.size / box.width;
		const x = VIEW.min + (event.clientX - box.left) * unit;
		const y = VIEW.min + (event.clientY - box.top) * unit;
		let best = REACH * unit;
		let closest: BodyId | undefined;
		for (const { id: body, spot } of [...wheel.bodies, ...wheel.angles]) {
			const distance = Math.hypot(spot[0] - x, spot[1] - y);
			if (distance <= best) {
				best = distance;
				closest = body;
			}
		}
		if (closest) pick(closest);
	}
</script>

{#snippet readout(key: View, label: string, points: Point[])}
	{@const point = points.find((p) => p.id === selected)}
	<div class="readout" class:inactive={compact && !paired && key !== view}>
		<span class="label">{label}</span>
		{#if point}
			<strong>
				<span class="mono">{formatDegMin(point.lon)}</span>
				<span class="sym {elementOf(point.sign)}" aria-hidden="true">{SIGN_GLYPHS[point.sign]}</span>
				{m.signs[point.sign]}
			</strong>
			{#if compact || point.house !== null || point.retrograde}
				<span class="more">
					{#if point.house !== null}<span>{m.table.house(point.house)}</span>{/if}
					{#if point.retrograde}<span>{m.table.retrograde}</span>{/if}
				</span>
			{/if}
		{:else}
			<strong>–</strong>
		{/if}
	</div>
{/snippet}

{#snippet wheelFigure(key: View, label: string, wheel: Layout)}
	{@const point = wheel.points.find((p) => p.id === selected)}
	<figure class:inactive={compact && !paired && key !== view}>
		<figcaption id="{id}-{key}">{label}</figcaption>
		<!-- The body buttons do the same for the keyboard and screen readers. -->
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
		<svg
			viewBox="{VIEW.min} {VIEW.min} {VIEW.size} {VIEW.size}"
			role="img"
			aria-labelledby="{id}-{key}"
			onclick={(event) => pickNearest(event, wheel)}
		>
			<circle class="face" cx="500" cy="500" r={R.outer} />
			<g class="rings">
				<circle cx="500" cy="500" r={R.dial} />
				{#if wheel.houses.length}<circle cx="500" cy="500" r={R.house} />{/if}
				<circle cx="500" cy="500" r={R.hub} />
				{#each wheel.ticks as tick}
					<line x1={f(tick.from[0])} y1={f(tick.from[1])} x2={f(tick.to[0])} y2={f(tick.to[1])} />
				{/each}
				{#each wheel.signs as sign}
					<line x1={f(sign.from[0])} y1={f(sign.from[1])} x2={f(sign.to[0])} y2={f(sign.to[1])} />
				{/each}
			</g>
			{#each wheel.houses as house (house.number)}
				<line
					class="cusp"
					x1={f(house.from[0])}
					y1={f(house.from[1])}
					x2={f(house.to[0])}
					y2={f(house.to[1])}
				/>
			{/each}

			{#each wheel.angles as angle (angle.id)}
				<g class="angle" class:selected={angle.id === selected}>
					<line x1={f(angle.from[0])} y1={f(angle.from[1])} x2={f(angle.to[0])} y2={f(angle.to[1])} />
					<line
						x1={f(angle.oppositeFrom[0])}
						y1={f(angle.oppositeFrom[1])}
						x2={f(angle.oppositeTo[0])}
						y2={f(angle.oppositeTo[1])}
					/>
					<circle class="halo" cx={f(angle.spot[0])} cy={f(angle.spot[1])} r="37" />
					<text class="letters" x={f(angle.spot[0])} y={f(angle.spot[1])}>{BODY_GLYPHS[angle.id].glyph}</text>
				</g>
			{/each}

			<!-- After the axes, so that a line passing through a sign or a number is cut by its outline. -->
			{#each wheel.signs as sign}
				<text class="sym sign" x={f(sign.mid[0])} y={f(sign.mid[1])} fill="var(--{sign.element})">
					{sign.glyph}
				</text>
			{/each}
			{#each wheel.houses as house (house.number)}
				<text class="number" x={f(house.mid[0])} y={f(house.mid[1])}>{house.number}</text>
			{/each}

			{#each wheel.bodies as body (body.id)}
				{@const glyph = BODY_GLYPHS[body.id]}
				<g
					class="body"
					style:--planet-color={compact ? `var(--p-${body.id}, var(--ink))` : undefined}
					class:selected={body.id === selected}
				>
					<line x1={f(body.dot[0])} y1={f(body.dot[1])} x2={f(body.lead[0])} y2={f(body.lead[1])} />
					<circle class="dot" cx={f(body.dot[0])} cy={f(body.dot[1])} r="7" />
					<circle class="halo" cx={f(body.spot[0])} cy={f(body.spot[1])} r="41" />
					<text class={glyph.isText ? 'letters' : 'sym planet'} x={f(body.spot[0])} y={f(body.spot[1])}>
						{glyph.glyph}
					</text>
				</g>
			{/each}

			{#if point}
				<text class="sym center" x="500" y="455" fill="var(--{elementOf(point.sign)})">
					{SIGN_GLYPHS[point.sign]}
				</text>
				<text class="degree" x="500" y="548">{formatDegMin(point.lon)}</text>
			{/if}
		</svg>
	</figure>
{/snippet}

{#snippet viewButton(key: View, label: string)}
	<button
		type="button"
		aria-pressed={view === key}
		onclick={() => {
			paired = false;
			choice = { method, view: key };
		}}
	>
		{label}
	</button>
{/snippet}

{#snippet bodyPicker()}
	<div class="bodies" role="group" aria-label="{m.returns.natal} · {comparisonLabel}">
		{#each ids as body (body)}
			{@const glyph = BODY_GLYPHS[body]}
			<button
				type="button"
				title={m.bodies[body]}
				aria-label={m.bodies[body]}
				aria-pressed={body === selected}
				onclick={() => pick(body)}
			>
				<span class:sym={!glyph.isText} aria-hidden="true">{glyph.glyph}</span>
			</button>
		{/each}
	</div>
{/snippet}

{#snippet selection()}
	<div class="selection" aria-live="polite" aria-atomic="true">
		{#if selected}<div class="name">{m.bodies[selected]}</div>
			<div class="columns">
				{@render readout('natal', m.returns.natal, natal.points)}
				{@render readout('returned', comparisonLabel, returned.points)}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet wheels()}
	<div class="columns wheels" data-view={compact ? view : undefined}>
		{@render wheelFigure('natal', m.returns.natal, natalWheel)}
		{@render wheelFigure('returned', comparisonLabel, returnedWheel)}
	</div>
{/snippet}

<div class="returns" class:compact class:paired>
	{#if compact}
		<div class="views" role="group" aria-label="{comparisonLabel} · {m.returns.natal}">
			{@render viewButton('returned', comparisonLabel)}
			{@render viewButton('natal', m.returns.natal)}
			<button type="button" aria-pressed={paired} onclick={() => (paired = true)}>{m.returns.both}</button>
		</div>
		{@render wheels()}
		{@render bodyPicker()}
		{@render selection()}
	{:else}
		{@render bodyPicker()}
		{@render selection()}
		{@render wheels()}
	{/if}
</div>

<style>
	.returns {
		container-type: inline-size;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.bodies {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(2.75rem, 1fr));
		gap: 0.375rem;
	}
	button {
		display: grid;
		place-items: center;
		min-width: 0;
		min-height: 2.75rem;
		padding: 0.25rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
	}
	button .sym {
		font-size: 1.375rem;
		line-height: 1;
	}
	button:hover {
		border-color: var(--metal);
	}
	button[aria-pressed='true'] {
		color: var(--btn-ink);
		background: var(--metal);
		border-color: var(--metal);
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.selection {
		margin-top: 1rem;
	}
	.name {
		margin-bottom: 0.5rem;
		font: 500 1.375rem/1.2 var(--serif);
	}
	.columns {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem 1.5rem;
	}
	.readout {
		display: grid;
		align-content: start;
		gap: 0.125rem;
		padding: 0.625rem 0.75rem;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
	}
	.label,
	.more {
		color: var(--dim);
		font-size: 0.875rem;
	}
	.more {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.75rem;
	}
	.readout strong {
		font-size: 1.0625rem;
		font-weight: 500;
	}
	.wheels {
		margin-top: 1.25rem;
	}
	figure {
		min-width: 0;
		margin: 0;
	}
	figcaption {
		margin-bottom: 0.5rem;
		font-weight: 600;
		text-align: center;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 36rem;
		height: auto;
		margin-inline: auto;
		cursor: pointer;
	}
	text {
		text-anchor: middle;
		dominant-baseline: central;
	}
	.face {
		fill: var(--bg);
		stroke: var(--metal);
		stroke-width: 3;
	}
	.rings {
		fill: none;
		stroke: var(--metal);
		stroke-opacity: 0.6;
		stroke-width: 2;
	}
	.sign {
		font-size: 50px;
	}
	.cusp {
		stroke: var(--metal);
		stroke-opacity: 0.45;
		stroke-width: 2;
	}
	.number {
		fill: var(--dim);
		font-family: var(--mono);
		font-size: 40px;
	}
	.angle line {
		stroke: var(--ink);
		stroke-opacity: 0.55;
		stroke-width: 4;
	}
	.body line {
		stroke: var(--metal);
		stroke-width: 2.5;
	}
	.dot {
		fill: var(--metal);
	}
	.halo {
		fill: none;
	}
	.planet,
	.letters {
		fill: var(--planet-color, var(--ink));
	}
	.planet,
	.letters,
	.sign,
	.number {
		stroke: var(--bg);
		stroke-width: 10;
		stroke-linejoin: round;
		paint-order: stroke;
	}
	.planet {
		font-size: 62px;
	}
	.letters {
		font-family: var(--sans);
		font-size: 44px;
		font-weight: 600;
	}
	/* The angles' names stand outside the wheel, on whatever background the page has there. */
	.angle .letters {
		stroke: none;
	}
	/* The chosen body, the same in both wheels: a filled disc, not colour alone. */
	.selected .halo {
		fill: var(--metal);
	}
	.selected :is(.planet, .letters) {
		fill: var(--btn-ink);
		stroke: none;
	}
	.selected line {
		stroke: var(--metal);
		stroke-opacity: 1;
		stroke-width: 6;
	}
	.center {
		font-size: 84px;
	}
	.degree {
		fill: var(--ink);
		font-family: var(--mono);
		font-size: 60px;
		font-weight: 500;
	}
	/* Wide columns already display both charts side by side. */
	.views {
		display: none;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.375rem;
	}
	.compact .wheels,
	.compact .bodies,
	.compact .selection {
		margin-top: 0.75rem;
	}
	/* Kept when empty, so that choosing another body does not change the height. */
	.compact .more {
		min-height: 1.5em;
	}
	@container (max-width: 40rem) {
		.wheels {
			grid-template-columns: minmax(0, 1fr);
		}
		.views {
			display: grid;
		}
		.compact .columns {
			grid-template-columns: minmax(0, 1fr);
		}
		.compact.paired .wheels {
			gap: 0.5rem;
		}
		.compact.paired figcaption {
			color: var(--metal);
			font-size: 0.875rem;
			margin-bottom: 0;
		}
		.compact.paired svg {
			max-width: clamp(15rem, calc((var(--wheel-room, 100svh - 20rem) - 5rem) / 2), 30rem);
		}
		.compact .inactive {
			display: none;
		}
		/* Leaves room in the window for the buttons and the position around the wheel. */
		.compact svg {
			max-width: var(--wheel-preview, max(17rem, min(36rem, var(--wheel-room, 100svh - 26rem))));
		}
		.compact :is(figure, .readout) {
			position: relative;
		}
		/* The pressed button already names the wheel. Screen readers still get these. */
		.compact:not(.paired) :is(figcaption, .label) {
			position: absolute;
			width: 1px;
			height: 1px;
			margin: 0;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
	@container (max-width: 24rem) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	/* Short desktop windows have room across the pane for two previews. */
	@media (max-height: 68em) {
		@container (min-width: 26rem) and (max-width: 40rem) {
			.compact.paired .wheels {
				grid-template-columns: repeat(2, minmax(0, 1fr));
			}
		}
	}
	/* Keep the selected chart and its name together in the smaller workspace pane. */
	@container mini-wheel (min-width: 16rem) {
		.returns.compact:not(.paired) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
			gap: 0.5rem;
		}
		.compact:not(.paired) .views {
			grid-template-columns: minmax(0, 1fr);
			align-self: center;
		}
		.compact.paired .wheels {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.compact.paired svg {
			max-width: max(9rem, calc(var(--wheel-preview) - 5rem));
		}
		.compact.paired .views {
			margin-bottom: 0.5rem;
		}
		.compact .wheels {
			margin: 0;
		}
		.compact .bodies,
		.compact .selection {
			grid-column: 1/-1;
		}
	}
</style>

<script lang="ts">
	import type { Planet } from '$lib/astro/electionTypes';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import { localSky } from '$lib/astro/localSky';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	interface Props {
		/** Selected UTC minute, as a Julian day. */
		moment: number;
		/** The sky is seen from this chart's place. */
		chart: Chart;
		/** Time zone of the chart's place. */
		placeZone: string;
		planet: BodyId | null;
		select: (id: BodyId) => void;
	}
	let { moment, chart, placeZone, planet, select }: Props = $props();

	/** SVG units: the horizon's radius, a marker's radius and the least distance between two marker centres. */
	const HORIZON = 96;
	const MARKER = 10;
	const GAP = 22;
	const PASSES = 80;
	const CARDINAL = 117;

	const m = $derived(i18n.m);
	const copy = $derived(m.dayDashboard.observer);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const degrees = $derived(
		new Intl.NumberFormat(intl, {
			style: 'unit',
			unit: 'degree',
			unitDisplay: 'narrow',
			minimumFractionDigits: 1,
			maximumFractionDigits: 1
		})
	);
	const coordinate = $derived(
		new Intl.NumberFormat(intl, {
			style: 'unit',
			unit: 'degree',
			unitDisplay: 'narrow',
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		})
	);
	/** Tenths of a degree. Adding 0 turns -0 into 0, so the horizon never reads "-0.0°". */
	const tenth = (value: number) => Math.round(value * 10) / 10 + 0;

	const bodies = $derived.by(() => {
		try {
			const sky = localSky(moment, chart.input.lat, chart.input.lon);
			return sky.length && sky.every((body) => Number.isFinite(body.altitude) && Number.isFinite(body.azimuth))
				? sky
				: null;
		} catch {
			return null;
		}
	});
	const groups = $derived([
		{ key: 'above', title: copy.above, bodies: (bodies ?? []).filter((body) => body.altitude >= 0) },
		{ key: 'below', title: copy.below, bodies: (bodies ?? []).filter((body) => body.altitude < 0) }
	]);

	interface Marker {
		id: Planet;
		/** True position. */
		x: number;
		y: number;
		/** Where the glyph is drawn, clear of its neighbours. */
		labelX: number;
		labelY: number;
	}

	/** Zenith in the centre, horizon on the rim, north up and east on the right. Close glyphs are moved apart. */
	function arrange(sky: { id: Planet; altitude: number; azimuth: number }[]): Marker[] {
		const placed = sky.map(({ id, altitude, azimuth }) => {
			const radius = (HORIZON * (90 - altitude)) / 90;
			const angle = (azimuth * Math.PI) / 180;
			const x = radius * Math.sin(angle);
			const y = -radius * Math.cos(angle);
			return { id, x, y, labelX: x, labelY: y };
		});
		for (let pass = 0; pass < PASSES; pass++) {
			let moved = false;
			for (let i = 0; i < placed.length; i++) {
				for (let j = i + 1; j < placed.length; j++) {
					const a = placed[i];
					const b = placed[j];
					const dx = b.labelX - a.labelX;
					const dy = b.labelY - a.labelY;
					const distance = Math.hypot(dx, dy);
					if (distance >= GAP - 0.1) continue;
					// Two bodies on the same spot have no direction between them, so the pair's order gives one.
					const angle = distance > 0.01 ? Math.atan2(dy, dx) : i * 2.4 + j;
					const push = (GAP - distance) / 2;
					a.labelX -= Math.cos(angle) * push;
					a.labelY -= Math.sin(angle) * push;
					b.labelX += Math.cos(angle) * push;
					b.labelY += Math.sin(angle) * push;
					moved = true;
				}
			}
			if (!moved) break;
			for (const marker of placed) {
				const radius = Math.hypot(marker.labelX, marker.labelY);
				if (radius <= HORIZON) continue;
				marker.labelX *= HORIZON / radius;
				marker.labelY *= HORIZON / radius;
			}
		}
		return placed;
	}
	const markers = $derived(arrange(groups[0].bodies));

	/** The planet under the pointer or holding the focus, in the diagram and in the list alike. */
	let active = $state<Planet | null>(null);
	const release = (id: Planet) => {
		if (active === id) active = null;
	};
</script>

<section class="card wide horizon">
	<h4>{copy.sky}</h4>
	<p class="place">
		{copy.place} · {placeZone} ·
		<span class="coordinates">
			{coordinate.format(Math.abs(chart.input.lat))}
			{chart.input.lat < 0 ? copy.south : copy.north},
			{coordinate.format(Math.abs(chart.input.lon))}
			{chart.input.lon < 0 ? copy.west : copy.east}
		</span>
	</p>
	{#if bodies}
		<div class="view">
			<!-- The lists beside it hold the same planets as buttons, for the keyboard and screen readers. -->
			<svg class="dome" viewBox="-126 -126 252 252" aria-hidden="true">
				<circle class="sky" r={HORIZON} />
				<circle class="ring" r={HORIZON / 3} />
				<circle class="ring" r={(HORIZON * 2) / 3} />
				<path class="ring" d="M0 {-HORIZON}V{HORIZON}M{-HORIZON} 0H{HORIZON}" />
				<circle class="rim" r={HORIZON} />
				<g class="cardinals" font-size="13" text-anchor="middle">
					<text y={-CARDINAL} dominant-baseline="central">{copy.north}</text>
					<text x={CARDINAL} dominant-baseline="central">{copy.east}</text>
					<text y={CARDINAL} dominant-baseline="central">{copy.south}</text>
					<text x={-CARDINAL} dominant-baseline="central">{copy.west}</text>
				</g>
				{#each markers as marker (marker.id)}
					<g class="origin" class:active={active === marker.id}>
						<line x1={marker.x} y1={marker.y} x2={marker.labelX} y2={marker.labelY} />
						<circle cx={marker.x} cy={marker.y} r="2" />
					</g>
				{/each}
				{#each markers as marker (marker.id)}
					<!-- Pointer shortcut for the equivalent keyboard buttons immediately below. -->
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
					<g
						class="marker"
						class:selected={planet === marker.id}
						class:active={active === marker.id}
						transform="translate({marker.labelX} {marker.labelY})"
						onclick={() => select(marker.id)}
						onpointerenter={() => (active = marker.id)}
						onpointerleave={() => release(marker.id)}
					>
						<circle r={MARKER} />
						<text class="sym" font-size="16" text-anchor="middle" dominant-baseline="central">
							{BODY_GLYPHS[marker.id].glyph}
						</text>
					</g>
				{/each}
			</svg>
			<div class="groups">
				{#each groups as group (group.key)}
					<div>
						<h5>{group.title}</h5>
						{#if group.bodies.length}
							<ul aria-label={group.title}>
								{#each group.bodies as body (body.id)}
									<li>
										<button
											type="button"
											class="sky-body"
											aria-pressed={planet === body.id}
											class:active={active === body.id}
											onclick={() => select(body.id)}
											onfocus={() => (active = body.id)}
											onblur={() => release(body.id)}
											onpointerenter={() => (active = body.id)}
											onpointerleave={() => release(body.id)}
										>
											<span class="sym" aria-hidden="true">{BODY_GLYPHS[body.id].glyph}</span>
											<span class="words">
												<span>{m.bodies[body.id]}</span>
												<span class="detail">
													{copy.altitude}
													{degrees.format(tenth(body.altitude))}
												</span>
												<span class="detail">
													{copy.azimuth}
													{degrees.format(tenth(body.azimuth) % 360)}
												</span>
											</span>
										</button>
									</li>
								{/each}
							</ul>
						{:else}
							<p>{m.dayDashboard.none}</p>
						{/if}
					</div>
				{/each}
			</div>
		</div>
		<p class="note">{copy.note}</p>
	{:else}
		<p role="alert">{m.errors.calculation}</p>
	{/if}
</section>

<style>
	.card {
		min-width: 0;
		padding: 0.875rem;
		overflow-wrap: anywhere;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
	}
	h4 {
		margin: 0 0 0.625rem;
		font: 500 1.125rem/1.25 var(--serif);
	}
	h5 {
		margin: 0 0 0.375rem;
		color: var(--dim);
		font: 600 0.875rem/1.3 var(--sans);
	}
	p {
		margin: 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	.place {
		margin-bottom: 0.75rem;
	}
	.coordinates {
		font-variant-numeric: tabular-nums;
	}
	.note {
		margin-top: 0.75rem;
	}
	/* The lists go under the diagram when the card is too narrow for both. */
	.view {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: center;
		gap: 0.875rem;
	}
	.dome {
		flex: 1 1 15rem;
		min-width: 0;
		max-width: 18rem;
		aspect-ratio: 1;
	}
	.sky {
		fill: var(--glow);
	}
	.ring {
		fill: none;
		stroke: var(--line);
	}
	.rim {
		fill: none;
		stroke: var(--metal);
		stroke-width: 1.5;
	}
	.cardinals {
		font-weight: 600;
		fill: var(--dim);
	}
	/* A dot on the true position, joined to its glyph when that had to move aside. */
	.origin line {
		stroke: var(--metal2);
	}
	.origin circle {
		fill: var(--metal);
	}
	.origin.active line {
		stroke: var(--metal);
		stroke-width: 2;
	}
	.marker {
		cursor: pointer;
	}
	.marker circle {
		fill: var(--panel);
		stroke: var(--metal2);
	}
	.marker text {
		fill: var(--metal);
	}
	.marker.active circle {
		stroke: var(--metal);
		stroke-width: 3;
	}
	.marker.active text {
		fill: var(--ink);
	}
	.groups {
		display: grid;
		flex: 1 1 13rem;
		gap: 0.75rem;
		min-width: 0;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(9.5rem, 100%), 1fr));
		gap: 0.375rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		min-width: 0;
	}
	.sky-body {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		width: 100%;
		height: 100%;
		min-height: 2.75rem;
		padding: 0.375rem;
		color: var(--ink);
		font-size: 0.875rem;
		text-align: start;
		background: transparent;
		border: 1px solid var(--line);
	}
	.sky-body .sym {
		flex: none;
		width: 1.375rem;
		color: var(--metal);
		font-size: 1.25rem;
		line-height: 1;
		text-align: center;
	}
	.words {
		display: grid;
		flex: 1;
		min-width: 0;
		line-height: 1.3;
	}
	.detail {
		color: var(--dim);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	.sky-body[aria-pressed='true'] {
		box-shadow: inset 3px 0 var(--metal);
	}
	.marker.selected circle {
		stroke: var(--metal);
		stroke-width: 2;
	}
	.sky-body:hover,
	.sky-body.active {
		background: var(--glow);
		border-color: var(--metal);
		transform: none;
	}
	.sky-body:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
</style>

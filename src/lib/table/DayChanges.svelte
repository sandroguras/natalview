<script lang="ts">
	import { PLANETS, type Planet } from '$lib/astro/electionTypes';
	import { changeMinute } from './dayWindow';
	import type { SkyChange } from './skyChanges';
	import { houseOf } from '$lib/astro/chart';
	import { norm360 } from '$lib/astro/format';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import { TRANSIT_BODIES } from '$lib/astro/transits';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';

	interface Props {
		/** The natal chart: its cusps are the houses the planets move through. */
		chart: Chart;
		/** The sky at the selected minute. */
		moving: Chart;
		/** Stations and house changes over the next 365 days, in order. Each holds the state after it. */
		changes: SkyChange[];
		visit: (change: SkyChange) => void;
		minute: Intl.DateTimeFormat;
		zone: string;
	}
	let { chart, moving, changes, visit, minute, zone }: Props = $props();

	const m = $derived(i18n.m);
	const copy = $derived(m.dayDashboard);
	const instant = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	const keyOf = (change: SkyChange) => `${change.kind}-${change.moving}-${change.jd}`;

	let stationFilter = $state<Planet | null>(null);
	let houseFilter = $state<Planet | null>(null);
	const stations = $derived(
		changes.filter((c) => c.kind === 'station' && (!stationFilter || c.moving === stationFilter))
	);
	const entries = $derived(changes.filter((c) => c.kind === 'house' && (!houseFilter || c.moving === houseFilter)));
	const directions = $derived(
		PLANETS.slice(2).map((id) => ({ id, retrograde: moving.points.find((p) => p.id === id)?.retrograde }))
	);

	const cusps = $derived(chart.input.timeKnown ? chart.cusps : null);
	/** The sky has no houses of its own here, so each planet is placed among the natal cusps. */
	const planets = $derived(
		TRANSIT_BODIES.flatMap((id, lane) => {
			const point = moving.points.find((p) => p.id === id);
			if (!point) return [];
			return [
				{
					id,
					retrograde: point.retrograde,
					house: cusps ? houseOf(point.lon, cusps) : null,
					x: cusps ? norm360(point.lon - cusps[0]) / 360 : 0,
					y: (lane + 0.5) / TRANSIT_BODIES.length
				}
			];
		})
	);
	/** The circle opened at the Ascendant side of house 1. Widths are the real, unequal ones. */
	const houses = $derived(
		(cusps ?? []).map((cusp, i, all) => ({
			number: i + 1,
			start: norm360(cusp - all[0]) / 360,
			width: norm360(all[(i + 1) % all.length] - cusp) / 360,
			occupied: planets.some((planet) => planet.house === i + 1)
		}))
	);
</script>

{#snippet event(change: SkyChange)}
	{@const at = instant(changeMinute(change.jd))}
	<li>
		<button type="button" class="change" onclick={() => visit(change)}>
			<span class="sym" aria-hidden="true">{BODY_GLYPHS[change.moving].glyph}</span>
			<span class="words">
				<span>
					{m.bodies[change.moving]}
					{#if change.kind === 'house'}· {m.table.house(change.house)}{/if}
					· <span class:retro={change.retrograde}>{change.retrograde ? copy.retrograde : copy.direct}</span>
				</span>
				<time class="detail" datetime={at.toISOString()}>{minute.format(at)} {zone}</time>
			</span>
		</button>
	</li>
{/snippet}

<section class="card wide stations">
	<h4>{copy.stations}</h4>
	<ul class="now">
		{#each directions as planet (planet.id)}
			<li>
				<button
					type="button"
					class="filter"
					aria-pressed={stationFilter === planet.id}
					onclick={() => (stationFilter = stationFilter === planet.id ? null : planet.id)}
				>
					<span class="sym" aria-hidden="true">{BODY_GLYPHS[planet.id].glyph}</span>
					<span class="words">
						<span>{m.bodies[planet.id]}</span>
						<span class="detail" class:retro={planet.retrograde}>
							{planet.retrograde ? copy.retrograde : copy.direct}
						</span>
					</span>
				</button>
			</li>
		{/each}
	</ul>
	{#if stations.length}
		<ul class="events" aria-label={copy.stations}>
			{#each stations as change (keyOf(change))}
				{@render event(change)}
			{/each}
		</ul>
	{:else}
		<p>{copy.noChanges}</p>
	{/if}
</section>

<section class="card wide houses">
	<h4>{copy.houses}</h4>
	{#if cusps}
		<!-- The list below names the same planets and houses for screen readers. -->
		<div class="map" aria-hidden="true">
			<div class="field">
				{#each houses as house (house.number)}
					<span
						class="house"
						class:angular={house.number % 3 === 1}
						class:occupied={house.occupied}
						class:low={house.number % 2 === 0}
						style:left="{house.start * 100}%"
						style:width="{house.width * 100}%"
					>
						<span class="number">{house.number}</span>
					</span>
				{/each}
				<div class="lanes">
					{#each planets as planet (planet.id)}
						<span class="planet" style:left="{planet.x * 100}%" style:top="{planet.y * 100}%">
							<span class="sym">{BODY_GLYPHS[planet.id].glyph}</span>
							{#if planet.retrograde}<span class="rx retro">R</span>{/if}
						</span>
					{/each}
				</div>
			</div>
		</div>
		<ul class="now">
			{#each planets as planet (planet.id)}
				<li>
					<button
						type="button"
						class="filter"
						aria-pressed={houseFilter === planet.id}
						onclick={() => (houseFilter = houseFilter === planet.id ? null : planet.id)}
					>
						<span class="sym" aria-hidden="true">{BODY_GLYPHS[planet.id].glyph}</span>
						<span class="words">
							<span>{m.bodies[planet.id]}</span>
							<span class="detail">
								{#if planet.house !== null}{m.table.house(planet.house)}{/if}
								{#if planet.retrograde}· <span class="retro">{copy.retrograde}</span>{/if}
							</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
		{#if entries.length}
			<ul class="events" aria-label={copy.houses}>
				{#each entries as change (keyOf(change))}
					{@render event(change)}
				{/each}
			</ul>
		{:else}
			<p>{copy.noChanges}</p>
		{/if}
	{:else}
		<p>{copy.unknownHouses}</p>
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
	p {
		margin: 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	ul {
		display: grid;
		gap: 0.375rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		min-width: 0;
	}
	.sym {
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
	.retro {
		color: var(--hard);
	}
	.now {
		grid-template-columns: repeat(auto-fit, minmax(min(7.5rem, 100%), 1fr));
		gap: 0.5rem 0.75rem;
		margin-bottom: 0.75rem;
		font-size: 0.875rem;
	}
	.filter {
		width: 100%;
		height: 100%;
		min-height: 2.75rem;
		padding: 0.375rem;
		font-size: inherit;
		color: var(--ink);
		text-align: start;
		background: transparent;
		border: 1px solid var(--line);
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
	/* Long lists scroll by themselves. The padding leaves room for focus rings. */
	.events {
		grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
		max-height: 16rem;
		padding: 0.25rem;
		overflow-y: auto;
		scrollbar-width: thin;
	}
	.change {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		width: 100%;
		height: 100%;
		min-height: 2.75rem;
		padding: 0.375rem 0.625rem;
		color: var(--ink);
		text-align: start;
		background: transparent;
		border: 1px solid var(--line);
	}
	.filter[aria-pressed='true'] {
		background: var(--glow);
		border-color: var(--metal);
	}
	.filter:hover,
	.change:hover {
		border-color: var(--metal);
		transform: none;
	}
	.filter:focus-visible,
	.change:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	/* The side padding keeps a planet on the first or last degree inside the card. */
	.map {
		margin-bottom: 0.75rem;
		padding-inline: 0.75rem 1.25rem;
	}
	.field {
		position: relative;
		padding-top: 2.25rem;
		border-inline-end: 1px solid var(--metal);
	}
	.house {
		position: absolute;
		top: 0;
		bottom: 0;
		border-inline-start: 1px solid var(--line);
	}
	.angular {
		border-inline-start-color: var(--metal);
	}
	.occupied {
		background: var(--glow);
	}
	/* Even numbers sit one row lower, so the numbers of narrow houses don't collide. */
	.number {
		position: absolute;
		top: 0;
		left: 50%;
		color: var(--dim);
		font-size: 0.75rem;
		line-height: 1.125rem;
		font-variant-numeric: lining-nums tabular-nums;
		white-space: nowrap;
		transform: translateX(-50%);
	}
	.low .number {
		top: 1.125rem;
	}
	.occupied .number {
		color: var(--metal);
		font-weight: 700;
	}
	.lanes {
		position: relative;
		height: 7.5rem;
		background: repeating-linear-gradient(
			to bottom,
			transparent 0 calc(0.75rem - 1px),
			var(--line) calc(0.75rem - 1px) 0.75rem,
			transparent 0.75rem 1.5rem
		);
	}
	.planet {
		position: absolute;
		display: grid;
		width: 1.5rem;
		height: 1.375rem;
		background: var(--panel);
		border-radius: var(--chip-radius);
		transform: translate(-50%, -50%);
		place-items: center;
	}
	.rx {
		position: absolute;
		top: -0.125rem;
		left: 100%;
		font-size: 0.6875rem;
		font-weight: 700;
		line-height: 1;
	}
</style>

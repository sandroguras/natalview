<script lang="ts">
	import TimingAspectToggle from './TimingAspectToggle.svelte';
	import {
		MODES,
		SPANS,
		LOTS,
		YEAR_LENGTHS,
		NODE_ORDERS,
		type ComparisonMode,
		type TunnelSpan
	} from './timingOptions';

	import { PLANETS } from '$lib/astro/electionTypes';
	import { isDayChart, type NodeOrder } from '$lib/astro/firdaria';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import type { Lot } from '$lib/astro/releasing';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	/** Content of the settings tray. Every choice applies at once; the parent owns the state and the dialog. */
	interface Props {
		chart: Chart;
		/** Whether the selected minute is inside the ephemeris range, so the tunnel and the angle clock exist. */
		covered: boolean;
		/** Whether the timing periods exist. They need a birth time. */
		hasBands: boolean;
		placeZone: string;
		connections: boolean;
		mode: ComparisonMode;
		planet: BodyId | null;
		local: boolean;
		lot: Lot;
		yearDays: 360 | 365.25;
		nodes: NodeOrder;
		days: TunnelSpan;
		showWheel: () => void;
	}
	let {
		chart,
		covered,
		hasBands,
		placeZone,
		connections = $bindable(),
		mode = $bindable(),
		planet = $bindable(),
		local = $bindable(),
		lot = $bindable(),
		yearDays = $bindable(),
		nodes = $bindable(),
		days = $bindable(),
		showWheel
	}: Props = $props();

	const id = $props.id();
	const m = $derived(i18n.m);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const number = $derived(new Intl.NumberFormat(intl));
	const dayCount = $derived(new Intl.NumberFormat(intl, { style: 'unit', unit: 'day', unitDisplay: 'narrow' }));
	const dayName = $derived(new Intl.NumberFormat(intl, { style: 'unit', unit: 'day', unitDisplay: 'long' }));
	/** The node order matters only at night. Without a birth time isDayChart gives null, which is not a night birth. */
	const night = $derived(isDayChart(chart) === false);
</script>

<div class="settings">
	<section aria-labelledby="{id}-display">
		<h3 id="{id}-display">{m.timingTools.display}</h3>

		<div class="field" role="group" aria-labelledby="{id}-method">
			<h4 id="{id}-method">{m.directions.method}</h4>
			<div class="options stacked">
				{#each MODES as value (value)}
					<button type="button" aria-pressed={mode === value} onclick={() => (mode = value)}>
						{m.directions[value]}
					</button>
				{/each}
			</div>
		</div>

		<div class="field" role="group" aria-labelledby="{id}-planet">
			<h4 id="{id}-planet">{m.timingTools.planet}</h4>
			<div class="planets">
				{#each PLANETS as body (body)}
					<button
						type="button"
						aria-pressed={planet === body}
						aria-label={m.bodies[body]}
						title={m.bodies[body]}
						onclick={() => (planet = planet === body ? null : body)}
					>
						<span class="sym" aria-hidden="true">{BODY_GLYPHS[body].glyph}</span>
					</button>
				{/each}
			</div>
		</div>

		<TimingAspectToggle advanced={chart.input.settings.advanced} bind:connections />
		<button type="button" class="wheel" onclick={showWheel}>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="12" cy="12" r="9" />
				<circle cx="12" cy="12" r="5" />
				<path d="M12 3v4m0 10v4M3 12h4m10 0h4" />
			</svg>
			{m.timingFocus.wheel}
		</button>

		{#if covered}
			<div class="field" role="group" aria-labelledby="{id}-span">
				<h4 id="{id}-span">{m.tunnel.title} · {m.tunnel.span}</h4>
				<div class="options">
					{#each SPANS as value (value)}
						<button
							type="button"
							aria-pressed={days === value}
							aria-label={dayName.format(value)}
							onclick={() => (days = value)}
						>
							{dayCount.format(value)}
						</button>
					{/each}
				</div>
			</div>
			{#if hasBands && placeZone !== 'UTC'}
				<button type="button" class="local" aria-pressed={local} onclick={() => (local = !local)}>
					<span>{m.angleTracks.local}</span>
					<span class="zone">{placeZone}</span>
				</button>
			{/if}
		{/if}
	</section>

	{#if hasBands}
		<section aria-labelledby="{id}-periods">
			<h3 id="{id}-periods">{m.timingTools.periods}</h3>

			<div class="field" role="group" aria-labelledby="{id}-lot">
				<h4 id="{id}-lot">{m.releasing.title}</h4>
				<div class="options">
					{#each LOTS as value (value)}
						<button type="button" aria-pressed={lot === value} onclick={() => (lot = value)}>
							{m.releasing[value]}
						</button>
					{/each}
				</div>
			</div>

			<div class="field" role="group" aria-labelledby="{id}-lot {id}-year">
				<h4 id="{id}-year">{m.releasing.year}</h4>
				<div class="options">
					{#each YEAR_LENGTHS as value (value)}
						<button type="button" aria-pressed={yearDays === value} onclick={() => (yearDays = value)}>
							{number.format(value)}
							{m.releasing.days}
						</button>
					{/each}
				</div>
			</div>

			{#if night}
				<div class="field" role="group" aria-labelledby="{id}-nodes">
					<h4 id="{id}-nodes">{m.firdaria.title} · {m.firdaria.order}</h4>
					<div class="options stacked">
						{#each NODE_ORDERS as value (value)}
							<button type="button" aria-pressed={nodes === value} onclick={() => (nodes = value)}>
								{m.firdaria[value]}
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</section>
	{/if}
</div>

<style>
	.settings {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	section + section {
		margin-top: 1.25rem;
		padding-top: 1rem;
		border-top: 1px solid var(--line);
	}
	h3 {
		margin: 0;
		font: 500 1.25rem/1.2 var(--serif);
	}
	h4 {
		margin: 0 0 0.375rem;
		color: var(--dim);
		font: 500 0.875rem/1.3 var(--sans);
	}
	.field {
		min-width: 0;
		margin-top: 0.875rem;
	}
	/* Buttons share a row while their names fit and wrap when a translation is longer. */
	.options {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}
	.options button {
		flex: 1 1 auto;
	}
	.stacked {
		flex-direction: column;
		flex-wrap: nowrap;
	}
	/* Five 2.75rem targets and four gaps are exactly 244px, the width inside the tray. */
	.planets {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 0.375rem;
	}
	.planets button {
		padding: 0;
	}
	.sym {
		font-size: 1.25rem;
		line-height: 1;
	}
	button {
		box-sizing: border-box;
		min-width: 2.75rem;
		max-width: 100%;
		min-height: 2.75rem;
		padding: 0.25rem 0.625rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
		font: 500 0.875rem/1.25 var(--sans);
		font-variant-numeric: tabular-nums;
	}
	button[aria-pressed='true'],
	button:hover {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	button:hover {
		transform: none;
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.wheel,
	.local {
		display: flex;
		align-items: center;
		width: 100%;
		margin-top: 0.875rem;
	}
	.wheel,
	.wheel:hover {
		justify-content: center;
		gap: 0.5rem;
		color: var(--btn-ink);
		background: var(--metal);
		border-color: var(--metal);
	}
	.wheel svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
	}
	.local {
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.125rem 0.5rem;
		text-align: start;
	}
	.zone {
		min-width: 0;
		color: var(--dim);
		font-size: 0.8125rem;
	}
</style>

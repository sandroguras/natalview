<script lang="ts">
	import TimingAspectToggle from './TimingAspectToggle.svelte';
	import WheelLayerControls from './WheelLayerControls.svelte';
	import WheelAppearanceControls from './WheelAppearanceControls.svelte';
	import type { WheelAppearance } from './wheelAppearance';
	import type { Layer } from './wheelLayers';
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
		/** Optional rings around the aspect wheel. */
		layers: Layer[];
		/** The look of both kinds of timing wheel. */
		appearance: WheelAppearance;
		mode: ComparisonMode;
		planet: BodyId | null;
		local: boolean;
		lot: Lot;
		yearDays: 360 | 365.25;
		nodes: NodeOrder;
		days: TunnelSpan;
		showWheel: () => void;
		/** One column of icons for the collapsed rail. The remaining choices need the full panel. */
		compact?: boolean;
	}
	let {
		chart,
		covered,
		hasBands,
		placeZone,
		connections = $bindable(),
		layers = $bindable(),
		appearance = $bindable(),
		mode = $bindable(),
		planet = $bindable(),
		local = $bindable(),
		lot = $bindable(),
		yearDays = $bindable(),
		nodes = $bindable(),
		days = $bindable(),
		showWheel,
		compact = false
	}: Props = $props();

	const id = $props.id();
	const m = $derived(i18n.m);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const number = $derived(new Intl.NumberFormat(intl));
	const dayCount = $derived(new Intl.NumberFormat(intl, { style: 'unit', unit: 'day', unitDisplay: 'narrow' }));
	const dayName = $derived(new Intl.NumberFormat(intl, { style: 'unit', unit: 'day', unitDisplay: 'long' }));
	/** The node order matters only at night. Without a birth time isDayChart gives null, which is not a night birth. */
	const night = $derived(isDayChart(chart) === false);
	/** A small body on its orbit, a rising path, and an arc between two points. */
	const modeIcons: Record<ComparisonMode, string> = {
		sky: 'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0M18 4h3v3',
		progressed: 'M3 19h5v-5h5V9h5V4M15 7l3-3 3 3',
		arc: 'M4 18a8 8 0 0 1 16 0M2 18h4m12 0h4M12 18v-4'
	};
</script>

{#snippet planetButtons()}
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
{/snippet}
{#snippet wheelButton()}
	<button
		type="button"
		class="wheel"
		aria-label={compact ? m.timingFocus.wheel : undefined}
		title={compact ? m.timingFocus.wheel : undefined}
		onclick={showWheel}
	>
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<circle cx="12" cy="12" r="9" />
			<circle cx="12" cy="12" r="5" />
			<path d="M12 3v4m0 10v4M3 12h4m10 0h4" />
		</svg>
		{#if !compact}{m.timingFocus.wheel}{/if}
	</button>
{/snippet}

{#if compact}
	<div class="settings compact" role="group" aria-label={m.timingTools.display}>
		{@render wheelButton()}
		<TimingAspectToggle compact bind:connections />
		<div class="planets" role="group" aria-label={m.timingTools.planet}>
			{@render planetButtons()}
		</div>
		<div class="methods" role="group" aria-label={m.directions.method}>
			{#each MODES as value (value)}
				<button
					type="button"
					data-mode={value}
					aria-pressed={mode === value}
					aria-label={m.directions[value]}
					title={m.directions[value]}
					onclick={() => (mode = value)}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d={modeIcons[value]} /></svg>
				</button>
			{/each}
		</div>
	</div>
{:else}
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
				<div class="planets">{@render planetButtons()}</div>
			</div>

			<TimingAspectToggle advanced={chart.input.settings.advanced} bind:connections />
			<WheelLayerControls bind:layers bind:connections onActivate={showWheel} />
			<WheelAppearanceControls bind:appearance />
			{@render wheelButton()}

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
				{#if placeZone !== 'UTC'}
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
{/if}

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
	.compact,
	.compact .planets,
	.methods {
		display: grid;
		grid-template-columns: 2.75rem;
		justify-content: center;
		gap: 0.375rem;
	}
	.compact .planets,
	.methods {
		padding-top: 0.375rem;
		border-top: 1px solid var(--line);
	}
	.compact button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.75rem;
		height: 2.75rem;
		margin: 0;
		padding: 0;
	}
	/* Drawn inside the button, so the narrow rail cannot clip it. */
	.compact button:focus-visible {
		outline-offset: -3px;
	}
	.compact .wheel:focus-visible {
		outline-color: var(--btn-ink);
	}
	.compact svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>

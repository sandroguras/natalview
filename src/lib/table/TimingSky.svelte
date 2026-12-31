<script lang="ts">
	import TimingAspectToggle from './TimingAspectToggle.svelte';
	import WheelLayerControls from './WheelLayerControls.svelte';
	import WheelAppearanceControls from './WheelAppearanceControls.svelte';
	import type { WheelAppearance } from './wheelAppearance';
	import type { Layer } from './wheelLayers';
	import { MODES, type ComparisonMode } from './timingOptions';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';
	import type ReturnChartsComponent from './ReturnCharts.svelte';
	import { buildChart } from '$lib/astro/chart';
	import { directionsAt, progressedInstant } from '$lib/astro/directions';
	import { formatOrb } from '$lib/astro/format';
	import { SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
	import { tick } from 'svelte';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	interface Props {
		zone: string;
		birthDate?: string;
		connections: boolean;
		/** Optional rings around the aspect wheel. Kept while the aspect wheel is off. */
		layers: Layer[];
		/** The look of the wheels here: the separate ones and the aspect wheel. */
		appearance: WheelAppearance;
		chosenKey: string | null;
		mode: ComparisonMode;
		planet: BodyId | null;
		chart: Chart;
		/** Selected UTC minute, as a Julian day. */
		moment: number;
		/** Whether the panel around this one is open. Closed, nothing is calculated. */
		active: boolean;
	}
	let {
		connections = $bindable(),
		layers = $bindable(),
		appearance = $bindable(),
		birthDate,
		chosenKey = $bindable(),
		mode = $bindable(),
		zone,
		planet = $bindable(),
		chart,
		moment,
		active
	}: Props = $props();

	/** Where the chart opens by itself: wide enough for the side column, high enough for the whole wheel. */
	const ROOMY = '(min-width: 80em) and (min-height: 45em)';

	const m = $derived(i18n.m);

	let open = $state(false);
	let paired = $state(false);
	let panel: HTMLDetailsElement;
	export function expand() {
		open = true;
	}
	export async function showSky() {
		mode = 'sky';
		open = true;
		await tick();
		const summary = panel.querySelector('summary');
		summary?.focus({ preventScroll: true });
		if (
			summary &&
			(summary.getBoundingClientRect().top < 0 || summary.getBoundingClientRect().top > window.innerHeight / 3)
		) {
			summary.scrollIntoView({ block: 'start' });
		} else summary?.scrollIntoView({ block: 'nearest' });
	}
	/** Set the first time the panel around this one opens. After that only the reader opens or closes the chart. */
	let decided = false;
	$effect(() => {
		if (!active || decided) return;
		decided = true;
		if (matchMedia(ROOMY).matches) {
			open = true;
			paired = true;
		}
	});
	let ReturnCharts = $state.raw<typeof ReturnChartsComponent | null>(null);
	let loadFailed = $state(false);

	const covered = (jd: number) => jd >= SKY_FROM && jd < SKY_UNTIL;
	// Check the actual ephemeris date before asking the engine for a chart.
	const inside = $derived(covered(mode === 'sky' ? moment : progressedInstant(chart.input.jdUT, moment)));
	/** The progressed or directed chart, worked out on the device and only while the panel is open. */
	const direction = $derived.by(() => {
		if (!active || !open || !inside || mode === 'sky') return null;
		try {
			return directionsAt(chart, moment, mode);
		} catch {
			return null;
		}
	});
	/** The chart of the chosen method. The sky is the one over the birthplace. */
	const selected = $derived.by(() => {
		if (!active || !open || !inside) return null;
		if (mode !== 'sky') return direction?.chart ?? null;
		try {
			return buildChart({ ...chart.input, jdUT: moment });
		} catch {
			return null;
		}
	});

	const dateOf = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	const instant = $derived(dateOf(moment));
	const format = $derived(
		new Intl.DateTimeFormat(LOCALE_INFO[i18n.locale].intl, {
			timeZone: zone,
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hourCycle: 'h23',
			hour: '2-digit',
			minute: '2-digit'
		})
	);

	/** Runs on the toggle event, which the browser also sends when the chart opens by itself. */
	async function load(isOpen: boolean) {
		if (!isOpen || ReturnCharts) return;
		loadFailed = false;
		try {
			ReturnCharts = (await import('./ReturnCharts.svelte')).default;
		} catch {
			loadFailed = true;
		}
	}
</script>

<details class="timing-sky" bind:this={panel} bind:open ontoggle={(e) => load(e.currentTarget.open)}>
	<summary>
		<span class="title">{m.releasing.chart}</span>
		<time datetime={instant.toISOString()}>{format.format(instant)} {zone}</time>
		<span class="chevron" aria-hidden="true"><TimelineChevron to="later" /></span>
	</summary>
	{#if active && open}
		<div class="methods" role="group" aria-label={m.directions.method}>
			{#each MODES as value (value)}
				<button type="button" aria-pressed={mode === value} onclick={() => (mode = value)}>
					{m.directions[value]}
				</button>
			{/each}
		</div>
		{#if !inside}
			<p role="status">{m.releasing.outside}</p>
		{:else if loadFailed}
			<p role="alert">{m.errors.engine}</p>
		{:else if !selected}
			<p role="alert">{m.errors.calculation}</p>
		{:else if ReturnCharts}
			<div class="connection-control">
				<TimingAspectToggle advanced={chart.input.settings.advanced} bind:connections />
				<WheelLayerControls collapsible bind:layers bind:connections />
				<WheelAppearanceControls bind:appearance />
			</div>
			<div class="charts" data-appearance={appearance}>
				{#if connections}
					{#await import('./TimingConnections.svelte')}
						<p role="status">{m.table.calculating}</p>
					{:then module}
						<module.default
							bind:chosenKey
							natal={chart}
							moving={selected}
							label={m.directions[mode]}
							{layers}
							{birthDate}
							{moment}
							{zone}
							{planet}
							onPick={(id) => (planet = id)}
						/>
					{:catch}
						<p role="alert">{m.errors.engine}</p>
					{/await}
				{:else}
					<!-- One instance for every method, so the chosen planet stays. The method brings the changed wheel forward. -->
					<ReturnCharts
						natal={chart}
						returned={selected}
						body={planet}
						onPick={(id) => (planet = id)}
						returnedLabel={m.directions[mode]}
						method={mode}
						bind:paired
						compact
					/>
				{/if}
			</div>
			{#if mode !== 'sky' && direction && inside}
				{@const epoch = dateOf(direction.progressedJD)}
				<div class="about">
					<p>{mode === 'progressed' ? m.directions.progressedInfo : m.directions.arcInfo}</p>
					<dl>
						<div>
							<dt>{m.directions.epoch}</dt>
							<dd><time datetime={epoch.toISOString()}>{format.format(epoch)} {zone}</time></dd>
						</div>
						{#if mode === 'arc'}
							<div>
								<dt>{m.directions.amount}</dt>
								<!-- Not formatDegMin: that gives the degree within a sign, so an arc of 35° would read 5°. -->
								<dd>{formatOrb(direction.arc)}</dd>
							</div>
						{/if}
					</dl>
				</div>
			{/if}
		{:else}
			<p role="status">{m.table.calculating}</p>
		{/if}
	{/if}
</details>

<style>
	.timing-sky {
		container-type: inline-size;
		margin-bottom: 1rem;
		padding-inline: 0.75rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		overflow-wrap: anywhere;
	}
	summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.125rem 1rem;
		min-height: 2.75rem;
		padding-block: 0.375rem;
		box-sizing: border-box;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.title {
		font: 500 1.125rem/1.25 var(--serif);
	}
	time {
		color: var(--metal);
		font: 500 0.875rem var(--sans);
		font-variant-numeric: tabular-nums;
	}
	.chevron {
		transform: rotate(90deg);
		color: var(--metal);
		font: 1.25rem var(--sans);
	}
	[open] .chevron {
		transform: rotate(-90deg);
	}
	/* Buttons take the width of their names and wrap, so long translations fit a 320px screen. */
	.methods {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin-top: 0.25rem;
		padding: 0.25rem;
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
	}
	button {
		flex: 1 1 auto;
		min-width: 2.75rem;
		max-width: 100%;
		min-height: 2.75rem;
		padding: 0.25rem 0.625rem;
		color: var(--ink);
		background: transparent;
		border: 1px solid transparent;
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
	.about {
		margin-top: 0.75rem;
		font-size: 0.875rem;
	}
	dl,
	dl div {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 0.5rem;
	}
	dl {
		column-gap: 1.25rem;
		margin: 0;
	}
	dt {
		color: var(--dim);
	}
	dd {
		margin: 0;
		color: var(--metal);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.charts {
		min-width: 0;
		padding-block: 0.5rem 0.75rem;
	}
	/*
	 * Looks of the wheels in ReturnCharts (.returns, strokes in wheel units) and TimingConnections (.connections, strokes
	 * in CSS pixels). Classic has no rules: it is the wheels' own style. The chosen planet, hover and focus keep their
	 * own styles in every look, and hard aspects stay heavier than soft ones.
	 * The grounds are mixed here and handed to the drawing below, as a token cannot refer to itself.
	 */
	.charts[data-appearance='luminous'] {
		--wheel-ground: color-mix(in srgb, var(--metal) 8%, var(--bg));
		--wheel-band: color-mix(in srgb, var(--metal) 18%, var(--bg));
		--wheel-shine: color-mix(in srgb, var(--laser) 45%, transparent);
	}
	.charts[data-appearance='contrast'] {
		--wheel-ground: color-mix(in srgb, var(--bg) 35%, #000);
		--wheel-band: var(--wheel-ground);
	}
	:global(:root[data-theme='light']) .charts[data-appearance='contrast'] {
		--wheel-ground: #fff;
	}
	.charts:is([data-appearance='luminous'], [data-appearance='contrast']) :global(svg:has(.face)) {
		--bg: var(--wheel-ground);
		--panel: var(--wheel-band);
	}

	.charts[data-appearance='luminous'] :global(svg:has(.face)) {
		filter: drop-shadow(0 0 0.5rem var(--wheel-shine));
	}
	.charts[data-appearance='luminous'] :global(:is(.face, .rings)) {
		stroke: var(--laser);
	}
	.charts[data-appearance='luminous'] :global(.rings) {
		stroke-opacity: 0.8;
	}
	.charts[data-appearance='luminous'] :global(.returns .face) {
		stroke-width: 6;
	}
	.charts[data-appearance='luminous'] :global(.connections .face) {
		stroke-width: 2.25px;
	}
	.charts[data-appearance='luminous'] :global(.lines .glow) {
		stroke-opacity: 0.4;
		stroke-width: 13px;
	}
	.charts[data-appearance='luminous'] :global(.sector:not(.odd, .current, :hover)) {
		fill-opacity: 0.3;
	}
	.charts[data-appearance='luminous'] :global(.sector:hover:not(.current)) {
		fill-opacity: 0.38;
	}

	.charts[data-appearance='contrast'] :global(:is(.face, .rings, .cusp)) {
		stroke: var(--ink);
	}
	.charts[data-appearance='contrast'] :global(:is(.rings, .cusp, .axis)) {
		stroke-opacity: 0.85;
	}
	.charts[data-appearance='contrast'] :global(:is(.sign, .number)) {
		fill: var(--ink);
	}
	.charts[data-appearance='contrast'] :global(.returns .face) {
		stroke-width: 7;
	}
	.charts[data-appearance='contrast'] :global(.returns :is(.rings, .cusp)) {
		stroke-width: 3;
	}
	.charts[data-appearance='contrast'] :global(.returns .angle:not(.selected) line) {
		stroke-opacity: 1;
		stroke-width: 6;
	}
	.charts[data-appearance='contrast'] :global(.returns .body:not(.selected) :is(.planet, .letters)) {
		fill: var(--ink);
	}
	.charts[data-appearance='contrast'] :global(.connections .face) {
		stroke-width: 2.5px;
	}
	.charts[data-appearance='contrast'] :global(.connections .rings) {
		stroke-width: 1.25px;
	}
	.charts[data-appearance='contrast'] :global(.connections .axis) {
		stroke-width: 2px;
	}
	.charts[data-appearance='contrast'] :global(.connections :is(.natal, .lead) line) {
		stroke-opacity: 1;
	}
	.charts[data-appearance='contrast'] :global(.lines.quiet) {
		opacity: 0.45;
	}
	.charts[data-appearance='contrast'] :global(.lines .thin) {
		stroke-width: 1.75px;
	}
	.charts[data-appearance='contrast'] :global(.lines .hard .thin) {
		stroke-width: 2.5px;
	}
	.charts[data-appearance='contrast'] :global(.lines .core) {
		stroke-width: 3px;
	}
	.charts[data-appearance='contrast'] :global(.lines .hard .core) {
		stroke-width: 4px;
	}
	.charts[data-appearance='contrast'] :global(.sector) {
		stroke-opacity: 1;
		stroke-width: 1.25px;
	}
	.charts[data-appearance='contrast'] :global(.sector.odd:not(.current, :hover)) {
		fill-opacity: 0;
	}
	p {
		margin: 0.5rem 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	@container (max-width: 32rem) {
		summary {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		time {
			grid-row: 2;
			grid-column: 1;
		}
		.chevron {
			grid-row: 1 / span 2;
			grid-column: 2;
		}
	}
	@container mini-wheel (min-width: 16rem) {
		.connection-control,
		.methods {
			display: none;
		}
		.charts {
			padding-block: 0;
		}
		/* The small pane draws the aspect wheel at a fraction of its size, so pixel strokes and the shine shrink too. */
		.charts[data-appearance='luminous'] :global(svg:has(.face)) {
			filter: drop-shadow(0 0 0.25rem var(--wheel-shine));
		}
		.charts[data-appearance='luminous'] :global(.connections .face) {
			stroke-width: 1.75px;
		}
		.charts[data-appearance='luminous'] :global(.lines .glow) {
			stroke-width: 9px;
		}
		.charts[data-appearance='contrast'] :global(.connections .face) {
			stroke-width: 2px;
		}
		.charts[data-appearance='contrast'] :global(.connections .rings) {
			stroke-width: 1px;
		}
		.charts[data-appearance='contrast'] :global(.lines .thin) {
			stroke-width: 1.25px;
		}
		.charts[data-appearance='contrast'] :global(.lines .hard .thin) {
			stroke-width: 2px;
		}
		.charts[data-appearance='contrast'] :global(.lines .core) {
			stroke-width: 2.5px;
		}
		.charts[data-appearance='contrast'] :global(.lines .hard .core) {
			stroke-width: 3.5px;
		}
		summary {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0;
		}
		.title {
			display: none;
		}
		time {
			grid-row: 1;
			grid-column: 1;
		}
		.chevron {
			grid-row: 1;
			grid-column: 2;
		}
	}
</style>

<script lang="ts">
	import type ReturnChartsComponent from './ReturnCharts.svelte';
	import { buildChart } from '$lib/astro/chart';
	import { julianDayUT } from '$lib/astro/julian';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	interface Props {
		chart: Chart;
		/** Selected UTC minute, as a Julian day. */
		moment: number;
		/** Whether the panel around this one is open. Closed, nothing is calculated. */
		active: boolean;
	}
	let { chart, moment, active }: Props = $props();

	/** The ephemeris range offered here: 2 January 1800 through the end of 31 December 2399, UTC. */
	const FROM = julianDayUT(1800, 1, 2, 0);
	const UNTIL = julianDayUT(2400, 1, 1, 0);
	/** Where the chart opens by itself: wide enough for the side column, high enough for the whole wheel. */
	const ROOMY = '(min-width: 80em) and (min-height: 45em)';

	const m = $derived(i18n.m);
	let open = $state(false);
	/** Set the first time the panel around this one opens. After that only the reader opens or closes the chart. */
	let decided = false;
	$effect(() => {
		if (!active || decided) return;
		decided = true;
		if (matchMedia(ROOMY).matches) open = true;
	});
	let ReturnCharts = $state.raw<typeof ReturnChartsComponent | null>(null);
	let loadFailed = $state(false);

	const inside = $derived(moment >= FROM && moment < UNTIL);
	/** The sky over the birthplace, worked out on the device and only while the panel is open. */
	const selected = $derived.by(() => {
		if (!active || !open || !inside) return null;
		try {
			return buildChart({ ...chart.input, jdUT: moment });
		} catch {
			return null;
		}
	});

	const instant = $derived(new Date(Math.round((moment - 2440587.5) * 86400000)));
	const format = $derived(
		new Intl.DateTimeFormat(LOCALE_INFO[i18n.locale].intl, {
			timeZone: 'UTC',
			year: 'numeric',
			month: 'short',
			day: 'numeric',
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

<details class="timing-sky" bind:open ontoggle={(e) => load(e.currentTarget.open)}>
	<summary>
		<span class="title">{m.releasing.chart}</span>
		<time datetime={instant.toISOString()}>{format.format(instant)} UTC</time>
		<span class="chevron" aria-hidden="true">⌄</span>
	</summary>
	{#if active && open}
		{#if !inside}
			<p role="status">{m.releasing.outside}</p>
		{:else if loadFailed}
			<p role="alert">{m.errors.engine}</p>
		{:else if !selected}
			<p role="alert">{m.errors.calculation}</p>
		{:else if ReturnCharts}
			<div class="charts">
				<ReturnCharts natal={chart} returned={selected} body="sun" returnedLabel={m.releasing.chart} compact />
			</div>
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
		color: var(--metal);
		font: 1.25rem var(--sans);
	}
	[open] .chevron {
		transform: rotate(180deg);
	}
	.charts {
		min-width: 0;
		padding-block: 0.5rem 0.75rem;
	}
	p {
		margin: 0.25rem 0 0.75rem;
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
</style>

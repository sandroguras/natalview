<script lang="ts">
	import type { CrossAspect } from '$lib/astro/synastry';
	import type { Chart } from '$lib/astro/types';
	import type { PairLabels } from '$lib/content/pair';
	import { i18n } from '$lib/i18n/locale.svelte';
	import ChartTable from './ChartTable.svelte';
	import CrossHalves from './CrossHalves.svelte';
	import PairPersonSwitch from './PairPersonSwitch.svelte';
	import PairPositions from './PairPositions.svelte';
	import SynastryGrid from './SynastryGrid.svelte';

	/**
	 * Layout C: both people's positions and the synastry grid at once, then the aspects as a list, closest first,
	 * then the natal table of whoever `show` names, with a small switch right above it.
	 */
	let {
		a, b, labels, cross, signA, signB, show = $bindable()
	}: { a: Chart; b: Chart; labels: PairLabels; cross: CrossAspect[]; signA: number; signB: number; show: 'a' | 'b' } = $props();

	const m = $derived(i18n.m);
	const shown = $derived(show === 'a' ? a : b);
</script>

<div class="sec">
	<h2>{m.pair.crossTitle}</h2>
	<span>{m.pair.crossCount(cross.length)}</span>
</div>
<div class="row">
	<PairPositions chart={a} who="a" sign={signA} label={labels.a} />
	<PairPositions chart={b} who="b" sign={signB} label={labels.b} />
	<div class="grid"><SynastryGrid {a} {b} {cross} {labels} /></div>
</div>
<div class="list">
	<CrossHalves {cross} {labels} {signA} {signB} />
</div>
<div class="sec second">
	<h2>{m.pair.chartDataOf(show === 'a' ? labels.a : labels.b)}</h2>
	<PairPersonSwitch {labels} {signA} {signB} bind:show />
</div>
<p class="meta">{m.table.counts(shown.points.length, shown.aspects.length)}</p>
<ChartTable chart={shown} t={Infinity} />

<style>
	.sec { display: flex; justify-content: space-between; align-items: baseline; border-top: 1px solid var(--line); padding-top: 0.75rem; margin-bottom: 0.875rem; gap: 0.75rem; flex-wrap: wrap; }
	.sec h2 { font: 400 1.625rem/1 var(--serif); margin: 0; }
	.sec span { font: 400 0.75rem var(--mono); color: var(--dim); }
	.sec.second { margin-top: 2.5rem; align-items: center; margin-bottom: 0.5rem; }
	.meta { margin: 0 0 0.875rem; font: 400 0.75rem var(--mono); color: var(--dim); }
	/* Wide: the two position tables and the grid in one row, the grid taking what is left. */
	.row { display: flex; align-items: flex-start; gap: 2rem; }
	.row > :global(.pos) { flex: none; }
	.grid { flex: 1 1 auto; min-width: 0; padding-top: 0.25rem; }
	.list { margin-top: 2.5rem; }
	/* Narrow: the two position tables side by side, the grid full width under them. */
	@media (max-width: 56em) {
		.row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem 1rem; }
		.grid { grid-column: 1 / -1; padding-top: 0; }
		.row :global(.pos) { width: 100%; }
	}
</style>

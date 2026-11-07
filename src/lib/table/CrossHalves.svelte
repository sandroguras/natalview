<script lang="ts">
	import type { CrossAspect } from '$lib/astro/synastry';
	import type { PairLabels } from '$lib/content/pair';
	import CrossTable from './CrossTable.svelte';

	/**
	 * The aspects between the charts, closest first. On wide screens in two halves side by side (down the left,
	 * then down the right), so the list fills the width instead of leaving it empty; one list on narrower ones.
	 */
	let { cross, labels, signA, signB }: { cross: CrossAspect[]; labels: PairLabels; signA: number; signB: number } = $props();

	const half = $derived(Math.ceil(cross.length / 2));
</script>

<div class="halves">
	<CrossTable cross={cross.slice(0, half)} {labels} {signA} {signB} compact />
	{#if cross.length > 1}<CrossTable cross={cross.slice(half)} {labels} {signA} {signB} compact />{/if}
</div>
<div class="whole"><CrossTable {cross} {labels} {signA} {signB} /></div>

<style>
	.halves { display: none; }
	@media (min-width: 64em) {
		.halves { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 3rem; align-items: start; }
		.whole { display: none; }
	}
</style>

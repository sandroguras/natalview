<script lang="ts">
	// Compact progress line under the wheel on narrow screens, where the table is below the fold.
	import { formatDegMin } from '$lib/astro/format';
	import { SIGN_GLYPHS } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Chart } from '$lib/astro/types';
	import { totalDuration } from '$lib/wheel/timeline';
	import { rowPhase } from './tableModel';

	let { chart, t }: { chart: Chart; t: number } = $props();
	const running = $derived(t !== Infinity && t < totalDuration(chart.points.length, chart.aspects.length));
	const last = $derived(
		[...chart.points].reverse().find((p) => rowPhase(chart.points.indexOf(p), p.id === 'asc' || p.id === 'mc', t) !== 'waiting')
	);
	const m = $derived(i18n.m);
</script>

{#if running}
	<p class="strip" aria-live="polite">
		{#if last}<span>{m.bodies[last.id]} {formatDegMin(last.lon)} <span class="sym">{SIGN_GLYPHS[last.sign]}</span></span>{/if}
		<span class="dim">{m.table.calculating}</span>
	</p>
{/if}

<style>
	.strip { display: none; margin: 0.25rem 0 0; justify-content: center; gap: 0.625rem; font: 500 0.8125rem var(--mono); color: var(--metal); }
	.dim { color: var(--dim); }
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) { .strip { display: flex; } }
</style>

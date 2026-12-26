<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { ChartStyle } from './chartStyle';

	/** North or South Indian chart. It only switches and shows; the page remembers the choice. `locked` disables North (a chart without houses has no North drawing). */
	let { style = $bindable(), locked = false }: { style: ChartStyle; locked?: boolean } = $props();
	const m = $derived(i18n.m);
	const STYLES: ChartStyle[] = ['north', 'south'];
	const id = $props.id();

	const allowed = (s: ChartStyle) => !(locked && s === 'north');
	/** What the pills show: a locked chart is South whatever was chosen, and the choice itself is left alone. */
	const shown = $derived<ChartStyle>(locked ? 'south' : style);

	// Arrow keys move between the pills, as in any tab list; a locked pill is skipped.
	function onkey(e: KeyboardEvent) {
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		const open = STYLES.filter(allowed);
		const i = open.indexOf(shown);
		const next =
			e.key === 'Home'
				? 0
				: e.key === 'End'
					? open.length - 1
					: (i + (e.key === 'ArrowRight' ? 1 : -1) + open.length) % open.length;
		style = open[next];
		document.getElementById(`${id}-${open[next]}`)?.focus();
	}
</script>

<div class="tabs" role="tablist" aria-label={m.vedic.style.label} tabindex="-1" onkeydown={onkey}>
	{#each STYLES as key (key)}
		<button
			type="button"
			class="tab"
			class:on={shown === key}
			id="{id}-{key}"
			role="tab"
			aria-selected={shown === key}
			disabled={!allowed(key)}
			tabindex={shown === key ? 0 : -1}
			onclick={() => (style = key)}
		>
			{m.vedic.style[key]}
		</button>
	{/each}
</div>

<style>
	/* The home page's pair switch: two separate pills, the chosen one outlined in gold. Each pill is filled with the
	   page colour, so the sky never shows through its text. */
	.tabs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
		padding: 0;
		border: 0;
	}
	.tabs:focus {
		outline: none;
	}
	.tab {
		min-width: 0;
		min-height: 2.5rem;
		padding: 0 0.75rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: var(--bg);
		font: 500 0.875rem var(--sans);
		color: var(--dim);
		white-space: normal;
		overflow-wrap: anywhere;
		line-height: 1.25;
	}
	.tab:hover:not(:disabled) {
		border-color: var(--metal);
		color: var(--ink);
		transform: none;
	}
	.tab:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.tab:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.tab.on {
		background: color-mix(in srgb, var(--metal) 16%, transparent);
		border-color: var(--metal);
		color: var(--ink);
	}
	/* Touch: 44px targets. */
	@media (pointer: coarse) {
		.tab {
			min-height: 2.75rem;
			padding: 0.25rem 0.375rem;
			font-size: 0.9375rem;
		}
	}
</style>

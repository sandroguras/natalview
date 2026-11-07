<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';

	/** "Compatibility: add a second person", under the Download / Share row (and again under the chart data). */
	let { onclick }: { onclick: () => void } = $props();
</script>

<button class="add" {onclick}>
	<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></svg>
	{i18n.m.pair.add}
</button>

<style>
	.add { width: 100%; margin-top: 0.75rem; padding: 0.75rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem; background: transparent; border: 1px solid var(--line); color: var(--ink); text-align: center; }
	.add:hover { border-color: var(--metal); }
	.add svg { width: 1.25rem; height: 1.25rem; flex: none; fill: none; stroke: var(--metal); stroke-width: 1.5; }
	@media (pointer: coarse) {
		.add { min-height: 3rem; }
	}
</style>

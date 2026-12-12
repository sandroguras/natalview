<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';

	/** "Compatibility: add a second person", under the Download / Share row (and again under the chart data). */
	let { onclick }: { onclick: () => void } = $props();
</script>

<button class="add" {onclick}>
	<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></svg>
	<span>{i18n.m.actions.compatibility}<small>{i18n.m.actions.add}</small></span>
	<span class="next" aria-hidden="true"></span>
</button>

<style>
	.add svg { width: 1.25rem; height: 1.25rem; flex: none; fill: none; stroke: var(--metal); stroke-width: 1.5; }
	@media (pointer: coarse) {
		.add { min-height: 3rem; }
	}
	.add { display: flex; align-items: center; width: 100%; background: transparent; color: var(--ink); padding: .875rem .125rem; gap: .875rem; text-align: left; justify-content: flex-start; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; font: 600 .9375rem var(--sans); }
	.add:hover { color: var(--metal); }
	small { display: block; margin-top: .25rem; color: var(--dim); font: 400 .8125rem var(--sans); }
	.next { margin: 0 .375rem 0 auto; width: .45rem; height: .45rem; flex: none; transform: rotate(45deg); border-top: 1.5px solid var(--dim); border-right: 1.5px solid var(--dim); }
</style>

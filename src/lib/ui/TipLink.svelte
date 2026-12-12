<script lang="ts">
	import { track } from '$lib/analytics';
	import { TIP_URL } from '$lib/site';

	/**
	 * "Buy me a coffee": the service's own name, the same in every language (the owner's choice). Drawn in the site's
	 * colours, not the service's yellow. `button` is the outlined full-width look of the Deep reading dialog; without
	 * it, a quiet footer link.
	 */
	let { place, button = false }: { place: 'footer' | 'deep' | 'reading'; button?: boolean } = $props();
</script>

<a class="tip" class:button href={TIP_URL} target="_blank" rel="noopener" onclick={() => track('click_tip', { place })}>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path d="M10 2v2M14 2v2M6 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
	</svg>Buy me a coffee
</a>

<style>
	.tip { display: inline-flex; align-items: center; gap: 0.4375rem; color: var(--dim); text-decoration: none; }
	.tip:hover { color: var(--metal); }
	svg { width: 1rem; height: 1rem; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
	.button { justify-content: center; width: 100%; min-height: 2.75rem; padding: 0.625rem 0.75rem; border: 1px solid var(--line); border-radius: var(--control-radius); font-weight: 600; color: var(--ink); }
	.button:hover { border-color: var(--metal); color: var(--ink); }
	.button svg { width: 1.125rem; height: 1.125rem; color: var(--metal); }
	.tip:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	/* Touch: a 44px target, like the other footer links. */
	@media (pointer: coarse) { .tip { min-height: 2.75rem; } }
</style>

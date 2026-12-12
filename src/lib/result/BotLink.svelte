<script lang="ts">
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { BOT_URL } from '$lib/site';

	let { place, label }: { place: 'result' | 'pair' | 'vedic' | 'question' | 'map'; label?: string } = $props();
	const m = $derived(i18n.m);
</script>

<a class="bot" class:button={!!label} href={BOT_URL} target="_blank" rel="noopener" onclick={() => track('click_bot', { place })}>
	<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>
	{#if label}
		<span>{label}</span>
	{:else}
		<span>{place === 'pair' ? m.bot.pairTitle : m.actions.telegram}</span>
		<span class="next" aria-hidden="true"></span>
	{/if}
</a>

<style>
	.bot { display: flex; align-items: center; gap: 0.625rem; color: var(--ink); text-decoration: none; }
	/* The same box and line as the question's icon above it on the panel. */
	svg { width: 1.25rem; height: 1.25rem; flex: none; fill: none; stroke: var(--metal); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
	/* Where the free questions run out: a button. */
	.button { border-radius: var(--control-radius); justify-content: center; padding: 0.625rem 1rem; border: 1px solid var(--metal); color: var(--metal); font: 500 0.875rem var(--sans); }
	.button:hover { background: color-mix(in srgb, var(--metal) 10%, transparent); }
	.bot:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	@media (pointer: coarse) {
		.bot { min-height: 3rem; }
	}
	.bot:not(.button) { margin: 0; border: 0; padding: 1rem .125rem; gap: .875rem; font: 600 .9375rem var(--sans); }
	.bot:not(.button):hover { color: var(--metal); }
	.next { margin: 0 .375rem 0 auto; width: .45rem; height: .45rem; flex: none; transform: rotate(45deg); border-top: 1.5px solid var(--dim); border-right: 1.5px solid var(--dim); }
</style>

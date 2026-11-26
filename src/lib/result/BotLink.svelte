<script lang="ts">
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { BOT_URL } from '$lib/site';

	/**
	 * The chart bot on Telegram, where readings are sold for Stars. On the result panels (the chart, the pair, the
	 * Vedic chart, the map) a quiet row with a line under its name, the pair's about the bot's compatibility reading; where the
	 * free questions run out, an outlined button with `label`. Counted as click_bot by `place`.
	 */
	let { place, label }: { place: 'result' | 'pair' | 'vedic' | 'question' | 'map'; label?: string } = $props();
	const m = $derived(i18n.m);
	const title = $derived(place === 'pair' ? m.bot.pairTitle : m.bot.title);
	const sub = $derived(place === 'pair' ? m.bot.pairSub : m.bot.sub);
</script>

<a class="bot" class:button={!!label} href={BOT_URL} target="_blank" rel="noopener" onclick={() => track('click_bot', { place })}>
	<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>
	{#if label}
		<span>{label}</span>
	{:else}
		<span class="t"><strong>{title}</strong><small>{sub}</small></span>
		<span class="go" aria-hidden="true">→</span>
	{/if}
</a>

<style>
	.bot { display: flex; align-items: center; gap: 0.625rem; color: var(--ink); text-decoration: none; }
	/* The same box and line as the question's icon above it on the panel. */
	svg { width: 1.25rem; height: 1.25rem; flex: none; fill: none; stroke: var(--metal); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
	/* On the panel: a row 0.75rem under the one above, like every stacked button there, its text on two lines. */
	.bot:not(.button) { width: 100%; box-sizing: border-box; margin-top: 0.75rem; padding: 0.625rem 0.75rem; border: 1px solid var(--line); }
	.bot:not(.button):hover { border-color: var(--metal); }
	.t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.0625rem; text-align: left; }
	strong { font: 500 0.875rem var(--sans); }
	small { color: var(--dim); font-size: 0.75rem; line-height: 1.35; }
	.go { color: var(--metal); }
	/* Where the free questions run out: a button. */
	.button { justify-content: center; padding: 0.625rem 1rem; border: 1px solid var(--metal); color: var(--metal); font: 500 0.875rem var(--sans); }
	.button:hover { background: color-mix(in srgb, var(--metal) 10%, transparent); }
	.bot:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	@media (pointer: coarse) {
		.bot { min-height: 3rem; }
	}
</style>

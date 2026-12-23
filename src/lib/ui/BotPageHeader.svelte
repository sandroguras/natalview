<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO, localePath, type Locale } from '$lib/i18n/locales';
	import Wordmark from './Wordmark.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	/**
	 * The header of the bot's terms and privacy pages: the word mark (to the home page), links to the page in the
	 * bot's own languages only (the site's language menu would lead to home pages, not this page), and the theme.
	 */
	let { locales, path }: { locales: readonly Locale[]; path: 'bot-terms' | 'bot-privacy' } = $props();
</script>

<header class="top">
	<a class="word" href={localePath(i18n.locale)}><Wordmark /></a>
	<div class="right">
		<nav class="langs" aria-label={i18n.m.header.language}>
			{#each locales as l (l)}
				<a
					href="{l === 'en' ? '' : `/${l}`}/{path}/"
					lang={l}
					hreflang={l}
					aria-current={l === i18n.locale ? 'page' : undefined}
				>
					{LOCALE_INFO[l].short}
				</a>
			{/each}
		</nav>
		<ThemeToggle />
	</div>
</header>

<style>
	/* Header as on the home page. */
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		width: 100%;
		max-width: 100rem;
		margin: 0 auto;
		padding: 1.375rem 1.75rem 0;
	}
	.word {
		width: 9em;
		min-width: 0;
		height: 2.75rem;
	}
	.right {
		display: flex;
		align-items: center;
		gap: 1rem;
		min-width: 0;
	}
	.langs {
		display: flex;
		gap: 0.25rem;
	}
	.langs a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 2.25rem;
		padding: 0.375rem 0.5rem;
		border: 1px solid transparent;
		border-radius: var(--control-radius);
		color: var(--dim);
		text-decoration: none;
		font: 500 0.75rem var(--sans);
		letter-spacing: 0.04em;
	}
	.langs a:hover {
		color: var(--metal);
	}
	.langs a[aria-current] {
		color: var(--ink);
		border-color: var(--line);
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.top {
			padding: 1rem 1rem 0;
			padding-top: max(1rem, calc(env(safe-area-inset-top, 0px) + 0.75rem));
		}
		.right {
			gap: 0.5rem;
		}
	}
	@media (pointer: coarse) {
		.langs a {
			min-width: 2.75rem;
			min-height: 2.75rem;
			padding: 0 0.5rem;
		}
	}
	/* Narrow phones: the theme switch keeps only its icon, a square button (its label stays for screen readers), as in
	   the site's own header; its word ("Тёмная", "Світла") pushed the row past the screen's edge. */
	@media (max-width: 26em) {
		.right {
			gap: 0.375rem;
		}
		.langs {
			gap: 0;
		}
		.right :global(.mode span) {
			display: none;
		}
		.right :global(.mode) {
			box-sizing: border-box;
			width: 2.75rem;
			height: 2.75rem;
			min-height: 2.75rem;
			padding: 0;
			justify-content: center;
		}
	}
	@media (max-width: 21em) {
		.word {
			width: 7rem;
		}
	}
</style>

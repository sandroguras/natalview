<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath, type SitePage } from '$lib/i18n/locales';
	import { SITE_NAME } from '$lib/site';
	import LanguageSwitcher from './LanguageSwitcher.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	/** The bar over every page: the logo, the tagline, the language and the theme. `page` keeps a language switch on it. */
	let { page = 'home' }: { page?: SitePage } = $props();
	const msg = $derived(i18n.m);
</script>

<!-- The logo in both themes: the page shows the one that matches (gold on night, rust on paper). -->
{#snippet logo()}
	<img class="logo dark" src="/brand/logo-dark.webp" alt={SITE_NAME} width="510" height="160" />
	<img class="logo light" src="/brand/logo-light.webp" alt={SITE_NAME} width="513" height="160" />
{/snippet}

<header class="top">
	<!-- Elsewhere than the home page, the logo leads back to it (the Western chart). -->
	{#if page === 'vedic'}
		<a class="word home" href={pagePath(i18n.locale, 'home')} data-sveltekit-reload>{@render logo()}</a>
	{:else}
		<div class="word">{@render logo()}</div>
	{/if}
	<div class="right"><span class="tag">{msg.header.tagline}</span><LanguageSwitcher {page} /><ThemeToggle /></div>
</header>

<style>
	.top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; width: 100%; max-width: 100rem; margin: 0 auto; padding: 1.375rem 1.75rem 0; }
	.word { display: flex; align-items: center; flex-shrink: 0; }
	.logo { display: block; height: 3.25rem; width: auto; }
	:global(:root[data-theme='light']) .logo.dark, :global(:root:not([data-theme='light'])) .logo.light { display: none; }
	.home { color: inherit; text-decoration: none; border-radius: 0.375rem; }
	.home:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	.right { display: flex; align-items: center; gap: 1rem; }
	.tag { font-size: 0.75rem; color: var(--dim); letter-spacing: 0.02em; }
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.top { padding: 1rem 1rem 0; }
		.tag { display: none; }
		.logo { height: 2.75rem; }
	}
	/* Phones: when iOS Safari draws the page up under the status bar, the header must clear the Dynamic
	   Island, and only then. The safe-area inset is that status bar's height (0 when the page starts below it;
	   needs viewport-fit=cover in app.html), so the room on top follows what the phone really does instead of a
	   fixed 2.5rem that doubled up with the status bar. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.top { padding-top: max(1rem, calc(env(safe-area-inset-top, 0px) + 0.75rem)); }
	}
</style>

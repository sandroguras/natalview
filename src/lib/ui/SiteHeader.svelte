<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { SitePage } from '$lib/i18n/locales';
	import LanguageSwitcher from './LanguageSwitcher.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	/** The bar over every page: the name, the tagline, the language and the theme. `page` keeps a language switch on it. */
	let { page = 'home' }: { page?: SitePage } = $props();
	const msg = $derived(i18n.m);
</script>

<header class="top">
	<div class="word"><b>Natal</b>View</div>
	<div class="right"><span class="tag">{msg.header.tagline}</span><LanguageSwitcher {page} /><ThemeToggle /></div>
</header>

<style>
	.top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; width: 100%; max-width: 100rem; margin: 0 auto; padding: 1.375rem 1.75rem 0; }
	.word { font: italic 400 1.625rem/1 var(--serif); }
	.word b { font-style: normal; font-weight: 500; color: var(--metal); }
	.right { display: flex; align-items: center; gap: 1rem; }
	.tag { font-size: 0.75rem; color: var(--dim); letter-spacing: 0.02em; }
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.top { padding: 1rem 1rem 0; }
		.tag { display: none; }
	}
	/* Phones: when iOS Safari draws the page up under the status bar, the header must clear the Dynamic
	   Island, and only then. The safe-area inset is that status bar's height (0 when the page starts below it;
	   needs viewport-fit=cover in app.html), so the room on top follows what the phone really does instead of a
	   fixed 2.5rem that doubled up with the status bar. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.top { padding-top: max(1rem, calc(env(safe-area-inset-top, 0px) + 0.75rem)); }
	}
</style>

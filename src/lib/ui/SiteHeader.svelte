<script lang="ts">
	import { page as current } from '$app/state';
	import { BLOG, guidePath } from '$lib/content/guides';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath, type SitePage } from '$lib/i18n/locales';
	import { visitor } from '$lib/i18n/visitor.svelte';
	import Wordmark from './Wordmark.svelte';
	import LanguageSwitcher from './LanguageSwitcher.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import { people } from '$lib/people/store.svelte';
	import { warmLink } from './warm';

	/**
	 * The bar over every page: the logo, the language and the theme. `page` keeps a language switch on it.
	 * `lost` is the error page: its logo leads home, and it has no People list to open. `guide` is an article: the
	 * same, with a language menu for translated articles and a logo that leads back to the chart.
	 */
	let {
		page = 'home',
		lost = false,
		guide = false,
		wheelMode,
		onWheelMode
	}: {
		page?: SitePage;
		lost?: boolean;
		guide?: boolean;
		wheelMode?: '2D' | '3D';
		onWheelMode?: () => void;
	} = $props();
	const msg = $derived(i18n.m);
	/** My people: the button that opens the list, on the home screen (either tab) and the Vedic page once someone is saved. */
	const peopleButton = $derived(!lost && !guide && people.list.length > 0);
</script>

<header class="top">
	<!-- Elsewhere than the home page, the logo leads back to it (the Western chart). -->
	{#if lost || guide || page === 'vedic' || page === 'astrocartography'}
		<a
			class="word home"
			href={pagePath(guide && !current.data.translatedGuide ? visitor.locale : i18n.locale, 'home')}
			data-sveltekit-reload
			data-warm
			{@attach warmLink}
		>
			<span class="logo"><Wordmark /></span>
		</a>
	{:else}
		<div class="word"><span class="logo"><Wordmark /></span></div>
	{/if}
	<div class="right" class:crowded={peopleButton} class:with-wheel={!!wheelMode}>
		<!-- In English only, so it loads afresh: the page's language is set with the page (src/hooks.server.ts). -->
		<a
			class="blog"
			href={BLOG.path}
			hreflang="en"
			aria-label={msg.header.blogFull}
			aria-current={current.url.pathname === BLOG.path ? 'page' : undefined}
			data-sveltekit-reload
		>
			{msg.header.blog}
		</a>
		{#if peopleButton}
			<button
				type="button"
				class="people"
				aria-haspopup="dialog"
				aria-label="{msg.people.title}: {people.list.length}"
				onclick={() => people.openSheet()}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19c.6-3.4 2.8-5.3 5.5-5.3s4.9 1.9 5.5 5.3" /><circle
						cx="16.5"
						cy="9.5"
						r="2.6"
					/><path d="M15.2 14.1c2.6-.4 4.6 1.3 5.3 4.4" />
				</svg>
				<span class="label" aria-hidden="true">{msg.people.header}</span><span class="n" aria-hidden="true">
					{people.list.length}
				</span>
			</button>
		{/if}
		{#if wheelMode && onWheelMode}
			<button
				type="button"
				class="dimension"
				onclick={onWheelMode}
				aria-label="{msg.wheel.label} · {wheelMode} → {wheelMode === '3D' ? '2D' : '3D'}"
			>
				<svg viewBox="0 0 20 20" aria-hidden="true">
					{#if wheelMode === '3D'}
						<path d="M10 1.5 18 6v8l-8 4.5L2 14V6Z M2 6l8 4.5L18 6 M10 10.5v8" />
					{:else}
						<circle cx="10" cy="10" r="8" /><circle cx="10" cy="10" r="5" />
					{/if}
				</svg>
				{wheelMode}
			</button>
		{/if}
		{#if current.data.translatedGuide}
			<LanguageSwitcher articleHref={(l) => guidePath(current.data.translatedGuide, l)} />
		{:else if !guide}<LanguageSwitcher {page} />{/if}<ThemeToggle />
	</div>
</header>

<style>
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
		display: flex;
		align-items: center;
		flex: 0 1 auto;
		min-width: 0;
	}
	/* When the buttons need the room (a long language name, a two-digit People count, a narrow phone), the logo gives
	   way: its box narrows and the picture scales down inside it, never the buttons below 44 px. */
	.logo {
		display: block;
		height: 2.625rem;
		width: 11.75rem;
		max-width: 100%;
	}
	.home {
		color: inherit;
		text-decoration: none;
		border-radius: 0.375rem;
	}
	.home:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.right {
		display: flex;
		align-items: center;
		gap: 1rem;
	}
	/* A plain word beside the buttons: it leads to a page, they change this one. */
	.blog {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0 0.5rem;
		border-radius: var(--control-radius);
		color: var(--ink);
		font: 500 0.875rem var(--sans);
		text-decoration: none;
		white-space: nowrap;
	}
	.blog:hover,
	.blog[aria-current] {
		color: var(--metal);
	}
	.blog:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: -2px;
	}
	.dimension {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		min-width: 2.75rem;
		min-height: 2.25rem;
		padding: 0 0.65rem;
		font: 500 0.8125rem var(--sans);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		color: var(--ink);
		background: transparent;
	}
	.dimension svg {
		width: 1rem;
		height: 1rem;
		stroke: var(--metal);
		fill: none;
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	.dimension:hover {
		border-color: var(--metal);
	}
	.dimension:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.people {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2.25rem;
		padding: 0 0.75rem;
		border: 1px solid var(--metal);
		border-radius: var(--control-radius);
		background: color-mix(in srgb, var(--metal) 12%, transparent);
		color: var(--ink);
		font: 500 0.8125rem var(--sans);
		white-space: nowrap;
	}
	.people .n {
		font: 500 0.75rem var(--mono);
		color: var(--metal);
	}
	.people svg {
		width: 1.125rem;
		height: 1.125rem;
		fill: none;
		stroke: var(--metal);
		stroke-width: 1.5;
		stroke-linecap: round;
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.top {
			padding: 1rem 1rem 0;
		}
		.right {
			gap: 0.5rem;
		}
		/* Phones: the icon and the count; the word doesn't fit beside the language and the theme. */
		.people .label {
			display: none;
		}
		.people {
			padding: 0 0.75rem;
			gap: 0.3125rem;
		}
		/* The three buttons on one line, one height (44 px touch targets): the People button was 36 px beside 44 px ones. */
		.dimension,
		.people,
		.right :global(.trigger),
		.right :global(.mode) {
			box-sizing: border-box;
			height: 2.75rem;
			min-height: 2.75rem;
		}
		/* With the People button there, the theme switch keeps only its icon (its label stays for screen readers). */
		.crowded :global(.mode span) {
			display: none;
		}
		/* Icon only: a square button, as wide as it is tall. */
		.crowded :global(.mode) {
			width: 2.75rem;
			padding: 0;
			justify-content: center;
		}
		.logo {
			width: 9.5rem;
			height: 2.75rem;
		}
	}
	/* Phones: beside the Blog link the theme button is a single icon on every page; its word ("Тёмная", "Dunkel")
	   squeezed the logo. With the People button there too, the language button is its code alone ("EN"): the globe
	   and the arrow make room. Each still says what it is to screen readers. */
	@media (max-width: 30em) {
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
		.crowded :global(.trigger) {
			justify-content: center;
			min-width: 2.75rem;
			padding: 0 0.5rem;
		}
		.crowded :global(.trigger > svg),
		.crowded :global(.caret) {
			display: none;
		}
		.top:has(.crowded) {
			gap: 0.5rem;
		}
		.crowded .people {
			padding: 0 0.5rem;
		}
		/* The Japanese word is the longest. */
		.blog:lang(ja) {
			padding: 0 0.25rem;
		}
	}
	/* Narrow phones: the buttons keep their 44 px and give up some padding and air, so the logo stays readable. */
	@media (max-width: 24em) {
		.top:has(.crowded) .logo {
			height: 2.25rem;
		}
		.top {
			gap: 0.5rem;
		}
		.right {
			gap: 0.375rem;
		}
		.right :global(.trigger) {
			padding: 0 0.5rem;
		}
		/* Japanese and Chinese: the language's name and its caret say what the button is; the globe makes room. */
		:global(:root:lang(ja)) .right :global(.trigger > svg),
		:global(:root:lang(zh)) .right :global(.trigger > svg) {
			display: none;
		}
	}
	/* The narrowest phones (320 px): with the People button there too, the Blog link is in the footer only. */
	@media (max-width: 22em) {
		.crowded .blog {
			display: none;
		}
	}
	/* Tablets: the People button is as tall for a finger as its neighbours. */
	@media (pointer: coarse) {
		.dimension,
		.people {
			min-height: 2.75rem;
		}
	}
	/* Phones: when iOS Safari draws the page up under the status bar, the header must clear the Dynamic
	   Island, and only then. The safe-area inset is that status bar's height (0 when the page starts below it;
	   needs viewport-fit=cover in app.html), so the room on top follows what the phone really does instead of a
	   fixed 2.5rem that doubled up with the status bar. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.top {
			padding-top: max(1rem, calc(env(safe-area-inset-top, 0px) + 0.75rem));
		}
	}
	@media (max-width: 30em) {
		.dimension svg,
		.with-wheel :global(.trigger > svg),
		.with-wheel :global(.caret) {
			display: none;
		}
		.dimension,
		.with-wheel :global(.trigger) {
			padding: 0 0.375rem;
			min-width: 2.75rem;
			justify-content: center;
		}
		.top:has(.with-wheel) {
			gap: 0.5rem;
		}
		.with-wheel.crowded .blog {
			display: none;
		}
	}
	@media (max-width: 22em) {
		.with-wheel .blog {
			display: none;
		}
		.with-wheel.crowded .people {
			padding: 0 0.25rem;
		}
	}
</style>

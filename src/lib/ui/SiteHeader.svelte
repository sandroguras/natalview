<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath, type SitePage } from '$lib/i18n/locales';
	import { SITE_NAME } from '$lib/site';
	import LanguageSwitcher from './LanguageSwitcher.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import { people } from '$lib/people/store.svelte';
	import { warmLink } from './warm';

	/**
	 * The bar over every page: the logo, the language and the theme. `page` keeps a language switch on it.
	 * `lost` is the error page: its logo leads home, and it has no People list to open. `guide` is an article: the
	 * same, and with no language menu, since it is in English only.
	 */
	let { page = 'home', lost = false, guide = false }: { page?: SitePage; lost?: boolean; guide?: boolean } = $props();
	const msg = $derived(i18n.m);
	/** My people: the button that opens the list, on the home screen (either tab) and the Vedic page once someone is saved. */
	const peopleButton = $derived(!lost && !guide && people.list.length > 0);
</script>

<!-- The logo in both themes: the page shows the one that matches (gold on night, rust on paper). -->
{#snippet logo()}
	<img class="logo dark" src="/brand/logo-dark.webp" alt={SITE_NAME} width="510" height="160" />
	<img class="logo light" src="/brand/logo-light.webp" alt={SITE_NAME} width="513" height="160" />
{/snippet}

<header class="top">
	<!-- Elsewhere than the home page, the logo leads back to it (the Western chart). -->
	{#if lost || guide || page === 'vedic' || page === 'astrocartography'}
		<a class="word home" href={pagePath(i18n.locale, 'home')} data-sveltekit-reload data-warm {@attach warmLink}>
			{@render logo()}
		</a>
	{:else}
		<div class="word">{@render logo()}</div>
	{/if}
	<div class="right" class:crowded={peopleButton}>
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
		{#if !guide}<LanguageSwitcher {page} />{/if}<ThemeToggle />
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
		height: 3.25rem;
		width: auto;
		max-width: 100%;
		object-fit: contain;
		object-position: left center;
	}
	:global(:root[data-theme='light']) .logo.dark,
	:global(:root:not([data-theme='light'])) .logo.light {
		display: none;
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
			height: 2.75rem;
		}
	}
	/* Narrow phones: with the People button there too, the logo gives up some width. The theme button is a single
	   icon on every page here: its word ("Тёмная", "Dunkel") pushed the row past the screen's edge. */
	@media (max-width: 24em) {
		.top:has(.crowded) .logo {
			height: 2.25rem;
		}
		.crowded {
			gap: 0.375rem;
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
		.top:has(.crowded) .logo {
			height: 1.875rem;
		}
		/* 320 px: the buttons keep their 44 px height and give up some padding, so the row stays inside the margin. */
		.crowded .people {
			padding: 0 0.5rem;
		}
		.crowded :global(.trigger) {
			padding: 0 0.5rem;
		}
		/* Japanese and Chinese: the language's name and its caret say what the button is; the globe makes room. */
		:global(:root:lang(ja)) .right :global(.trigger > svg),
		:global(:root:lang(zh)) .right :global(.trigger > svg) {
			display: none;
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
</style>

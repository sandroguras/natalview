<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { recallVisitor } from '$lib/i18n/visitor.svelte';
	import Footer from '$lib/ui/Footer.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';

	/**
	 * Around the blog's list and its articles: the site's header without the language menu, and the text on one plate.
	 * `wide` is the list, where a picture stands beside the words; an article is one column of text.
	 */
	let { wide = false, children }: { wide?: boolean; children: Snippet } = $props();
	onMount(recallVisitor);
</script>

<SiteHeader guide />

<!-- From the list to an article and back, only the text on the plate changes: no page load, and an article's code is
     there as soon as its link is in view. Links to the tools load their page (toolLink.ts). -->
<main class:wide data-sveltekit-preload-code="viewport">
	{@render children()}
</main>

<Footer />

<style>
	/* A plate like the home page's form card (as the bot's privacy page), so the moving sky never runs through the text. */
	main {
		position: relative;
		width: calc(100% - 3.5rem);
		max-width: 46rem;
		margin: 2.5rem auto 4rem;
		padding: 2.75rem 3rem 3rem;
		background: linear-gradient(
			160deg,
			color-mix(in srgb, var(--bg) 96%, transparent),
			color-mix(in srgb, var(--bg2) 94%, transparent)
		);
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.875rem 5.625rem -1.875rem color-mix(in srgb, var(--bg) 95%, transparent);
		overflow-wrap: break-word;
	}
	.wide {
		max-width: 70rem;
	}
	main :global(h1) {
		margin: 0 0 1.25rem;
		font: 400 clamp(2rem, 4vw, 2.75rem)/1.1 var(--serif);
		letter-spacing: -0.01em;
		text-wrap: balance;
	}
	main :global(a:focus-visible) {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		/* Edges in line with the header and footer (1rem), as the home page's form card. */
		main {
			width: auto;
			margin: 1.5rem 1rem 2.5rem;
			padding: 1.75rem 1.25rem 2rem;
		}
	}
</style>

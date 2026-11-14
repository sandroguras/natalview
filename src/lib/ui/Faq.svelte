<script lang="ts">
	import { faqJsonLd, type FaqItem } from './faq';

	/**
	 * "Questions people ask" at the bottom of a page, over the footer: rows that open and close. The same questions
	 * go into the page's FAQPage markup for search engines and answer engines.
	 */
	let { title, items }: { title: string; items: FaqItem[] } = $props();
	const id = $props.id();
	const jsonLd = $derived(faqJsonLd(items));
</script>

<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- built from our own texts, with "<" escaped -->
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<section class="faq" aria-labelledby="{id}-title">
	<h2 id="{id}-title">{title}</h2>
	<div class="rows">
		{#each items as item, i (i)}
			<details open={i === 0}>
				<summary>{item.q}</summary>
				<p>{item.a}</p>
			</details>
		{/each}
	</div>
</section>

<style>
	/* Lined up with the page above: the same width and side padding as the home screen. */
	.faq { width: 100%; max-width: 100rem; margin: 0 auto; padding: 3rem 1.75rem 3.5rem; display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(20rem, 1fr); gap: 1.5rem clamp(1.75rem, 3vw, 3.5rem); align-items: start; }
	h2 { margin: 0; justify-self: end; max-width: 22ch; text-align: right; font: 400 clamp(1.875rem, 3vw, 2.5rem)/1.08 var(--serif); color: var(--ink); }
	.rows { border-top: 1px solid var(--line); }
	details { border-bottom: 1px solid var(--line); }
	/* The footer's own line comes next: no second line just above it. */
	details:last-child { border-bottom: 0; }
	summary { list-style: none; min-height: 3.25rem; display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.75rem 0; cursor: pointer; font: 500 0.9375rem/1.35 var(--sans); color: var(--ink); }
	summary::-webkit-details-marker { display: none; }
	/* A gold plus that turns into a minus. */
	summary::after { content: ''; flex: none; width: 0.75rem; height: 0.75rem; background: linear-gradient(var(--metal), var(--metal)) center / 100% 1.5px no-repeat, linear-gradient(var(--metal), var(--metal)) center / 1.5px 100% no-repeat; transition: transform 0.2s; }
	details[open] summary::after { background: linear-gradient(var(--metal), var(--metal)) center / 100% 1.5px no-repeat; }
	summary:hover { color: var(--metal); }
	summary:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	p { margin: 0 0 1.125rem; max-width: 60ch; color: var(--dim); font-size: 0.875rem; }
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.faq { grid-template-columns: minmax(0, 1fr); padding: 2.25rem 1rem 2.5rem; gap: 1rem; }
		h2 { justify-self: start; text-align: left; max-width: none; }
	}
</style>

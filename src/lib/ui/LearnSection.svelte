<script lang="ts">
	import type { Snippet } from 'svelte';
	import { faqJsonLd, type FaqItem } from './faq';
	import { spans } from './inline';

	/**
	 * The page's last section, over the footer (as in mockups/big-three.html): a short explainer with three facts on
	 * the left, "Questions people ask" on the right as rows that open and close. The questions also go into the
	 * page's FAQPage markup for search engines and answer engines. `children` is the last row, under both columns.
	 */
	let {
		label,
		intro,
		items,
		children
	}: {
		label: string;
		intro: { title: string; body: string[]; facts: { value: string; label: string }[] };
		items: FaqItem[];
		children?: Snippet;
	} = $props();
	const id = $props.id();
	const jsonLd = $derived(faqJsonLd(items));
</script>

<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- built from our own texts, with "<" escaped -->
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

{#snippet marked(text: string)}{#each spans(text) as s, i (i)}{#if s.b}<b>{s.text}</b>{:else if s.em}<em>
				{s.text}
			</em>{:else}{s.text}{/if}{/each}{/snippet}

<section class="learn" data-place="learn" aria-labelledby="{id}-title">
	<div class="intro">
		<h2 id="{id}-title">{@render marked(intro.title)}</h2>
		{#each intro.body as p, i (i)}<p>{@render marked(p)}</p>{/each}
		<ul class="facts">
			{#each intro.facts as f, i (i)}<li><strong>{f.value}</strong><span>{f.label}</span></li>{/each}
		</ul>
	</div>
	<div class="faq">
		<h3>{label}</h3>
		<div>
			{#each items as item, i (i)}
				<details open={i === 0}>
					<summary>{item.q}</summary>
					<p>{item.a}</p>
				</details>
			{/each}
		</div>
	</div>
	{#if children}<div class="more">{@render children()}</div>{/if}
</section>

<style>
	/* Lined up with the page above: the same width, side padding and columns as the home screen, so the questions
	   sit under the form card. A line above, the footer's own line below. */
	.learn {
		width: 100%;
		max-width: 100rem;
		margin: 1rem auto 0;
		padding: 3rem 1.75rem 4rem;
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(20rem, 1fr);
		gap: 2.5rem clamp(1.75rem, 3vw, 3.5rem);
		align-items: start;
		border-top: 1px solid var(--line);
	}
	/* A chart page reloaded, or come back to, starts as tall as it was left (src/lib/ui/readingPlace.ts): this section
	   stays where it was, with the room for the chart above it, and the browser must not follow it as the chart
	   comes in. */
	:global(html[data-page-room]) {
		overflow-anchor: none;
	}
	:global(html[data-page-room] body) {
		min-height: max(100svh, var(--page-room, 0px));
	}
	:global(html[data-page-room] .hero) {
		flex: none;
		margin-bottom: auto;
	}
	:global(html[data-page-room] footer) {
		margin-top: 0;
	}
	.intro {
		max-width: 52rem;
	}
	.more {
		grid-column: 1 / -1;
	}
	h2 {
		margin: 0 0 1rem;
		font: 400 clamp(1.75rem, 3vw, 2.25rem)/1.1 var(--serif);
		color: var(--ink);
	}
	h2 :global(em) {
		color: var(--metal);
	}
	.intro p {
		margin: 0 0 1rem;
		max-width: 58ch;
		color: var(--dim);
	}
	.intro p :global(b) {
		color: var(--ink);
		font-weight: 500;
	}
	.facts {
		list-style: none;
		margin: 1.75rem 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1rem;
	}
	.facts li {
		border: 1px solid var(--line);
		border-radius: 0.375rem;
		padding: 1rem;
		background: var(--bg2);
	}
	/* Lining figures: Cormorant's default old-style 0 reads as a small o. */
	.facts strong {
		display: block;
		margin-bottom: 0.5rem;
		font: 400 1.75rem/1 var(--serif);
		font-variant-numeric: lining-nums;
		color: var(--metal);
	}
	.facts span {
		font-size: 0.8125rem;
		color: var(--dim);
	}

	h3 {
		margin: 0.5rem 0;
		font: 600 0.625rem var(--sans);
		letter-spacing: 0.13em;
		text-transform: uppercase;
		color: var(--dim);
	}
	/* Chinese and Japanese have no capitals to carry a tiny spaced label: a readable size instead. */
	h3:lang(zh),
	h3:lang(ja) {
		font-size: 0.8125rem;
		letter-spacing: 0.04em;
	}
	details {
		border-bottom: 1px solid var(--line);
	}
	summary {
		list-style: none;
		min-height: 3.25rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem 0;
		cursor: pointer;
		font: 500 0.9375rem/1.35 var(--sans);
		color: var(--ink);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	/* A gold plus, drawn (the serif "+" was thin and small), that folds into a minus when the answer opens. */
	summary::after {
		content: '';
		flex: none;
		width: 1.125rem;
		height: 1.125rem;
		margin-right: 0.5rem;
		background:
			linear-gradient(var(--metal), var(--metal)) center / 100% 1.5px no-repeat,
			linear-gradient(var(--metal), var(--metal)) center / 1.5px 100% no-repeat;
		transition: background-size 0.2s ease;
	}
	details[open] summary::after {
		background-size:
			100% 1.5px,
			1.5px 0;
	}
	summary:hover {
		color: var(--metal);
	}
	summary:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	details p {
		margin: 0 0 1rem;
		color: var(--dim);
		font-size: 0.875rem;
	}

	/* Between phone and wide screens the left column is too narrow for three cards side by side: rows instead. */
	@media (max-width: 75em) {
		.facts {
			grid-template-columns: minmax(0, 1fr);
			gap: 1rem;
		}
		.facts li {
			display: flex;
			align-items: baseline;
			gap: 1rem;
		}
		.facts strong {
			margin: 0;
			min-width: 3.5rem;
		}
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.learn {
			grid-template-columns: minmax(0, 1fr);
			margin-top: 0.5rem;
			padding: 2rem 1rem 3rem;
			gap: 2.5rem;
		}
	}
</style>

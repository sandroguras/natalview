<script lang="ts">
	import type { Snippet } from 'svelte';
	import { BLOG, articleJsonLd, tagHash, type Article } from '$lib/content/blog';
	import { SITE_NAME, SITE_URL } from '$lib/site';
	import ArticleMeta from './ArticleMeta.svelte';
	import BlogHead from './BlogHead.svelte';

	/**
	 * What every article has around its own text: the head, the title, the picture, and the way back at the end. The
	 * look of the text is here too, the same for articles in the code and those from the blog API. `preview` is a
	 * draft's private page: nothing for search engines or link previews.
	 */
	let { article, preview = false, children }: { article: Article; preview?: boolean; children: Snippet } = $props();
	const jsonLd = $derived(articleJsonLd(article, { name: SITE_NAME, url: SITE_URL }));
</script>

{#if !preview}<BlogHead page={article} {article} />{/if}
<svelte:head>
	{#if preview}
		<title>{article.title}</title>
		<meta name="robots" content="noindex, nofollow" />
	{:else}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON, with "<" escaped -->
		{@html `<script type="application/ld+json">${jsonLd}</script>`}
	{/if}
</svelte:head>

<article>
	<h1>{article.heading}</h1>
	<div class="meta"><ArticleMeta {article} whole /></div>
	{#if article.picture}
		{@const p = article.picture}
		<img src={p.src} width={p.width} height={p.height} alt={p.alt} />
	{/if}
	<div class="text">{@render children()}</div>
</article>

<nav aria-label={BLOG.heading}>
	<a class="back" href={BLOG.path}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
		Back to the blog
	</a>
	<ul aria-label="Tags">
		{#each article.tags as tag (tag)}
			<li><a href="{BLOG.path}{tagHash(tag)}">{tag}</a></li>
		{/each}
	</ul>
</nav>

<style>
	.meta {
		margin-bottom: 1.75rem;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		margin-bottom: 1.75rem;
		border-radius: var(--control-radius);
		background: var(--bg2);
	}

	/* The text. ":where" so that whatever an article's own page says about its parts wins. */
	.text {
		overflow-wrap: break-word;
	}
	:where(.text) :global(.lede) {
		font-size: 1.0625rem;
	}
	:where(.text) :global(section) {
		margin-top: 2.5rem;
	}
	:where(.text) :global(h2) {
		margin: 0 0 0.875rem;
		font: 500 1.625rem/1.2 var(--serif);
		text-wrap: balance;
	}
	:where(.text) :global(h3) {
		margin: 1.75rem 0 0.625rem;
		font: 600 1.0625rem/1.35 var(--sans);
		text-wrap: balance;
	}
	:where(.text) :global(:is(p, li)) {
		line-height: 1.65;
		text-wrap: pretty;
	}
	:where(.text) :global(p) {
		margin: 0 0 1rem;
	}
	:where(.text) :global(:is(ol, ul)) {
		display: grid;
		gap: 0.625rem;
		margin: 0 0 1.25rem;
		padding-left: 1.375rem;
	}
	/* A list in a list, and paragraphs in one: the space between the points is enough. */
	:where(.text) :global(li > :is(ol, ul)) {
		margin: 0.625rem 0 0;
	}
	:where(.text) :global(li > p:last-child) {
		margin: 0;
	}
	:where(.text) :global(li::marker) {
		color: var(--metal);
	}
	:where(.text) :global(:is(b, strong)) {
		font-weight: 600;
	}
	:where(.text) :global(a:not([class])) {
		color: var(--metal);
		text-underline-offset: 0.2em;
	}
	:where(.text) :global(table) {
		width: 100%;
		margin: 1.25rem 0 1.5rem;
		border-collapse: collapse;
		font-size: 0.9375rem;
		font-variant-numeric: tabular-nums;
	}
	:where(.text) :global(caption) {
		caption-side: bottom;
		padding-top: 0.625rem;
		text-align: left;
		color: var(--dim);
		font-size: 0.8125rem;
	}
	:where(.text) :global(:is(th, td)) {
		padding: 0.5rem 0.75rem 0.5rem 0;
		border-bottom: 1px solid var(--line);
		text-align: left;
		line-height: 1.35;
	}
	:where(.text) :global(thead th) {
		color: var(--dim);
		font-weight: 500;
		font-size: 0.8125rem;
	}
	:where(.text) :global(blockquote) {
		margin: 0 0 1.25rem;
		padding: 0.25rem 0 0.25rem 1.125rem;
		border-left: 2px solid var(--metal);
		font-size: 1.0625rem;
	}
	:where(.text) :global(blockquote > :last-child) {
		margin-bottom: 0;
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem 1.5rem;
		margin-top: 2.5rem;
		padding-top: 1.75rem;
		border-top: 1px solid var(--line);
	}
	nav a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 2.75rem;
		min-height: 2.75rem;
		text-decoration: none;
	}
	.back {
		gap: 0.625rem;
		padding: 0 1.125rem 0 0.875rem;
		border: 1px solid var(--metal);
		border-radius: var(--control-radius);
		color: var(--ink);
		font: 600 0.875rem var(--sans);
	}
	.back:hover {
		background: color-mix(in srgb, var(--metal) 12%, transparent);
	}
	svg {
		width: 1.125rem;
		height: 1.125rem;
		fill: none;
		stroke: var(--metal);
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li a {
		padding: 0 0.875rem;
		border: 1px solid var(--line);
		border-radius: var(--chip-radius);
		color: var(--dim);
		font: 500 0.8125rem var(--sans);
	}
	li a:hover {
		border-color: var(--metal);
		color: var(--metal);
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		:where(.text) :global(section) {
			margin-top: 2.25rem;
		}
	}
	@media (max-width: 30em) {
		/* Degrees and sign on one line, down to 320 px. */
		:where(.text) :global(table) {
			font-size: clamp(0.8125rem, 4vw, 0.9375rem);
		}
		:where(.text) :global(:is(th, td)) {
			padding-right: 0.5rem;
		}
		:where(.text) :global(thead th) {
			font-size: 0.75rem;
		}
		:where(.text) :global(:is(th, td):last-child) {
			padding-right: 0;
		}
	}
	/* Phones: the tags, then the button across the whole width, under the thumb. */
	@media (max-width: 30em) {
		nav {
			flex-direction: column-reverse;
			align-items: stretch;
		}
	}
</style>

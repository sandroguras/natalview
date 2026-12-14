<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ARTICLES, BLOG, articleJsonLd, tagHash, type Article } from '$lib/content/blog';
	import { SITE_NAME, SITE_URL } from '$lib/site';
	import ArticleMeta from './ArticleMeta.svelte';
	import BlogHead from './BlogHead.svelte';

	/** What every article has around its own text: the head, the title, the picture, and the way back at the end. */
	let { article, children }: { article: Article; children: Snippet } = $props();
	const jsonLd = $derived(articleJsonLd(article, { name: SITE_NAME, url: SITE_URL }));
</script>

<BlogHead page={article} {article} />
<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- built from our own texts, with "<" escaped -->
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<article>
	<h1>{article.heading}</h1>
	<div class="meta"><ArticleMeta {article} /></div>
	{#if article.picture}
		{@const p = article.picture}
		<img src={p.src} width={p.width} height={p.height} alt={p.alt} />
	{/if}
	{@render children()}
</article>

<nav aria-label={BLOG.heading}>
	<a class="back" href={BLOG.path}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
		Back to the blog
	</a>
	<!-- A tag leads to the others that have it, so not while there is one article. -->
	{#if ARTICLES.length > 1}
		<ul aria-label="Tags">
			{#each article.tags as tag (tag)}
				<li><a href="{BLOG.path}{tagHash(tag)}">{tag}</a></li>
			{/each}
		</ul>
	{/if}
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
	/* Phones: the tags, then the button across the whole width, under the thumb. */
	@media (max-width: 30em) {
		nav {
			flex-direction: column-reverse;
			align-items: stretch;
		}
	}
</style>

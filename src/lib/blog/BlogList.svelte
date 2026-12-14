<script lang="ts">
	import { onMount } from 'svelte';
	import { BLOG, rowsFor, tagFromHash, tagHash, tagsOf, topArticle, type Article, type Tag } from '$lib/content/blog';
	import ArticleMeta from './ArticleMeta.svelte';

	/** The blog's front page: one article on top, then the tags, then the rest as a list of titles. */
	let { articles }: { articles: readonly Article[] } = $props();
	const top = $derived(topArticle(articles));
	const tags = $derived(tagsOf(articles));
	let chosen = $state<Tag | null>(null);
	const rows = $derived(rowsFor(articles, chosen));

	// The address keeps the tag ("/blog/#vedic"): an article's tags lead to it, and Back from an article returns to it.
	onMount(() => {
		const read = () => {
			const tag = tagFromHash(location.hash);
			chosen = tag && tags.includes(tag) ? tag : null;
		};
		read();
		addEventListener('hashchange', read);
		return () => removeEventListener('hashchange', read);
	});
	// A tag with few articles must not pull the page up under the finger: the list keeps the height it had, until its
	// width changes (a turned phone) and that height no longer means anything.
	let list = $state<HTMLElement>();
	let width = $state(0);
	let held = $state({ width: 0, height: 0 });
	const room = $derived(held.width === width ? held.height : 0);
	function choose(tag: Tag | null) {
		held = { width, height: Math.max(room, list?.offsetHeight ?? 0) };
		chosen = tag;
		history.replaceState(history.state, '', location.pathname + location.search + (tag ? tagHash(tag) : ''));
	}

	// Phones: the tags are one line that scrolls sideways. An edge fades while there is more behind it.
	let line = $state<HTMLElement>();
	let before = $state(false);
	let after = $state(false);
	/** Brings a tag to the middle, clear of the fades. Sideways only: the page itself stays where it is. */
	function center(button: HTMLElement | null | undefined) {
		if (!line || !button) return;
		line.scrollTo({ left: button.offsetLeft - (line.clientWidth - button.offsetWidth) / 2 });
	}
	const centerChosen = () => center(line?.querySelector<HTMLElement>('[aria-pressed="true"]'));
	$effect(() => {
		void chosen;
		centerChosen();
	});
	function scroller(node: HTMLElement) {
		const measure = () => {
			before = node.scrollLeft > 1;
			after = node.scrollLeft + node.clientWidth < node.scrollWidth - 1;
		};
		// The tags grow when the site's font arrives, after a tag in the address was already brought into view.
		const resized = new ResizeObserver(() => {
			centerChosen();
			measure();
		});
		resized.observe(node);
		for (const button of node.children) resized.observe(button);
		node.addEventListener('scroll', measure, { passive: true });
		return () => {
			resized.disconnect();
			node.removeEventListener('scroll', measure);
		};
	}
	/** Keyboard only: moving the line under a mouse or a finger that is pressing a tag would make it miss. */
	function focused(event: FocusEvent & { currentTarget: HTMLElement }) {
		if (event.currentTarget.matches(':focus-visible')) center(event.currentTarget);
	}
</script>

{#snippet option(tag: Tag | null, label: string)}
	<button type="button" aria-pressed={chosen === tag} onclick={() => choose(tag)} onfocus={focused}>
		{label}
	</button>
{/snippet}

<h1>{BLOG.heading}</h1>

{#if top}
	<article class="top" class:pictured={top.picture}>
		{#if top.picture}
			<img src={top.picture.src} width={top.picture.width} height={top.picture.height} alt="" />
		{/if}
		<div>
			<h2><a href={top.path}>{top.heading}</a></h2>
			<p>{top.description}</p>
			<ArticleMeta article={top} />
		</div>
	</article>
{/if}

<!-- With a single article there is nothing to list or to sort. -->
{#if articles.length > 1}
	<div class="tags">
		<div
			class="line"
			class:before
			class:after
			role="group"
			aria-label="Show articles about"
			bind:this={line}
			{@attach scroller}
		>
			{@render option(null, 'All')}
			{#each tags as tag (tag)}{@render option(tag, tag)}{/each}
		</div>
	</div>
	<ul bind:this={list} bind:clientWidth={width} style:min-height="{room}px">
		{#each rows as row (row.path)}
			<li>
				<h2><a href={row.path}>{row.heading}</a></h2>
				<ArticleMeta article={row} />
			</li>
		{/each}
	</ul>
{/if}

<style>
	p {
		margin: 0;
		line-height: 1.65;
		text-wrap: pretty;
	}
	h2 {
		margin: 0;
		font: 400 1.75rem/1.15 var(--serif);
		text-wrap: balance;
	}
	h2 a {
		color: var(--ink);
		text-decoration: none;
	}

	/* The whole block is the link's target, a finger's or a mouse's. */
	.top,
	li {
		position: relative;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	/* So the ring goes around the whole block, not the title's lines alone. */
	.top h2 a:focus-visible,
	li h2 a:focus-visible {
		outline: none;
	}
	h2 a:focus-visible::after {
		outline: 2px solid var(--metal);
		outline-offset: 0.375rem;
		border-radius: var(--control-radius);
	}
	li h2 a:focus-visible::after {
		inset: 0.5rem 0;
		outline-offset: 0.25rem;
	}
	/* The last one has no space of its own below it. */
	li:last-child h2 a:focus-visible::after {
		bottom: -0.5rem;
	}
	.top:hover h2 a,
	li:hover h2 a {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.15em;
	}

	.top {
		max-width: 46rem;
		margin-top: 2.25rem;
	}
	.top h2 {
		margin-bottom: 0.875rem;
		font-size: 2.25rem;
		letter-spacing: -0.01em;
	}
	.top p {
		margin-bottom: 1.25rem;
		color: var(--dim);
	}
	.pictured {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
		gap: 2.5rem;
		align-items: center;
		max-width: none;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: var(--control-radius);
		background: var(--bg2);
	}

	/* The look of the switch over the form (HomeTabs). */
	.tags {
		width: fit-content;
		max-width: 100%;
		margin-top: 3rem;
		padding: 0.25rem;
		border-radius: var(--menu-radius);
		background: var(--bg2);
	}
	.line {
		position: relative;
		display: flex;
		gap: 0.25rem;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
		border-radius: var(--control-radius);

		--left: #000;
		--right: #000;

		mask-image: linear-gradient(90deg, var(--left), #000 2.5rem calc(100% - 2.5rem), var(--right));
	}
	.before {
		--left: transparent;
	}
	.after {
		--right: transparent;
	}
	button {
		flex: none;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 0;
		background: transparent;
		color: var(--dim);
		font-weight: 500;
		white-space: nowrap;
	}
	button:hover {
		color: var(--ink);
		transform: none;
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: -2px;
	}
	button[aria-pressed='true'] {
		background: var(--panel);
		color: var(--metal);
		font-weight: 600;
	}

	ul {
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		padding: 1.75rem 0;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	li:last-child {
		padding-bottom: 0;
	}
	li h2 {
		margin-bottom: 0.5rem;
	}
	@media (max-width: 42em) {
		.top {
			margin-top: 1.75rem;
		}
		.pictured {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.25rem;
		}
		.top h2 {
			font-size: 1.75rem;
		}
		.tags {
			margin-top: 2.25rem;
		}
		li {
			padding: 1.375rem 0;
		}
		li h2 {
			font-size: 1.4375rem;
		}
	}
</style>

<script lang="ts">
	import { articleDay, type Article } from '$lib/content/blog';

	/**
	 * The small line of an article: its tags, its day and how long it takes to read. `whole` is the article's own page,
	 * which also says when it was corrected.
	 */
	let { article, whole = false }: { article: Article; whole?: boolean } = $props();
</script>

<p>
	<span class="parts">
		<span class="tags">{article.tags.join(', ')}</span>
		<time datetime={article.published}>{articleDay(article.published)}</time>
		{#if whole && article.updated && article.updated !== article.published}
			<span>Updated <time datetime={article.updated}>{articleDay(article.updated)}</time></span>
		{/if}
		<span>{article.minutes} min read</span>
	</span>
</p>

<style>
	/* Each part has a dot before it. The line starts one dot too far left and that much is cut off, so a part that
	   begins a line, the first or after a wrap, shows none. */
	p {
		margin: 0;
		overflow: hidden;
		color: var(--dim);
		font-size: 0.8125rem;
		line-height: 1.5;
	}
	.parts {
		display: flex;
		flex-wrap: wrap;
		row-gap: 0.125rem;
		margin-left: -1.4375rem;
	}
	.parts > * {
		white-space: nowrap;
	}
	.parts > *::before {
		content: '';
		display: inline-block;
		width: 0.1875rem;
		height: 0.1875rem;
		margin: 0 0.625rem;
		border-radius: 50%;
		background: var(--dim);
		vertical-align: 0.2em;
	}
	.tags {
		color: var(--metal);
		font-weight: 500;
	}
</style>

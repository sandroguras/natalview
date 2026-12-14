<script lang="ts">
	import ArticleBody from '$lib/blog/ArticleBody.svelte';
	import ArticleFrame from '$lib/blog/ArticleFrame.svelte';

	let { data } = $props();
</script>

<p class="note">
	{data.status === 'published'
		? 'Private preview. This article is online.'
		: 'Private preview. This article is not online.'}
</p>
<ArticleFrame article={data.article} preview><ArticleBody blocks={data.blocks} /></ArticleFrame>

<style>
	.note {
		margin: 0 0 1.75rem;
		padding: 0.625rem 0.875rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: var(--bg2);
		color: var(--dim);
		font-size: 0.875rem;
	}
</style>

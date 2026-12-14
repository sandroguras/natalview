<script lang="ts">
	import ArticleBody from '$lib/blog/ArticleBody.svelte';
	import ArticleFrame from '$lib/blog/ArticleFrame.svelte';

	let { data } = $props();
</script>

<ArticleFrame article={data.article}><ArticleBody blocks={data.blocks} /></ArticleFrame>

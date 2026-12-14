<script lang="ts">
	import BlogList from '$lib/blog/BlogList.svelte';
	import { ARTICLES, BLOG } from '$lib/content/blog';
	import BlogHead from '$lib/blog/BlogHead.svelte';
</script>

<BlogHead page={BLOG} />

<BlogList articles={ARTICLES} />

<script lang="ts">
	import BlogHead from '$lib/blog/BlogHead.svelte';
	import BlogList from '$lib/blog/BlogList.svelte';
	import { BLOG } from '$lib/content/blog';

	let { data } = $props();
</script>

<BlogHead page={BLOG} />

<BlogList articles={data.articles} />

<script lang="ts">
	import { page } from '$app/state';
	import BlogShell from '$lib/blog/BlogShell.svelte';

	let { children } = $props();
</script>

<BlogShell wide={page.route.id === '/blog'}>{@render children()}</BlogShell>

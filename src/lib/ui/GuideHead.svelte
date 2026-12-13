<script lang="ts">
	import type { GuidePage } from '$lib/content/guides';
	import { SITE_NAME, SITE_URL } from '$lib/site';

	/** The head of the blog's pages: their own title and address, and no language versions. `type` is for link previews. */
	let { guide, type }: { guide: GuidePage; type: 'website' | 'article' } = $props();
	const canonical = $derived(SITE_URL + guide.path);
</script>

<svelte:head>
	<title>{guide.title}</title>
	<meta name="description" content={guide.description} />
	<link rel="canonical" href={canonical} />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={type === 'article' ? guide.heading : guide.title} />
	<meta property="og:description" content={guide.description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content="en_US" />
	<meta property="og:image" content="{SITE_URL}/brand/og.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={SITE_NAME} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

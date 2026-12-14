<script lang="ts">
	import type { Article, BlogPage } from '$lib/content/blog';
	import { SITE_NAME, SITE_URL } from '$lib/site';

	/**
	 * The head of the blog's pages: their own title and address, and no language versions. An article's link preview
	 * shows its own picture, if it has one.
	 */
	let { page, article }: { page: BlogPage; article?: Article } = $props();
	const canonical = $derived(SITE_URL + page.path);
	const image = $derived(article?.picture ?? { src: '/brand/og.jpg', width: 1200, height: 630, alt: SITE_NAME });
</script>

<svelte:head>
	<title>{page.title}</title>
	<meta name="description" content={page.description} />
	<link rel="canonical" href={canonical} />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content={article ? 'article' : 'website'} />
	<meta property="og:title" content={article ? page.heading : page.title} />
	<meta property="og:description" content={page.description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content="en_US" />
	<meta property="og:image" content={SITE_URL + image.src} />
	<meta property="og:image:width" content={String(image.width)} />
	<meta property="og:image:height" content={String(image.height)} />
	<meta property="og:image:alt" content={image.alt} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

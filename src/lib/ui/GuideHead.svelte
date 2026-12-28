<script lang="ts">
	import { OG_LOCALE } from '$lib/i18n/head';
	import { HREFLANG, LOCALES, type Locale } from '$lib/i18n/locales';
	import { guidePath, type Guide, type GuidePage } from '$lib/content/guides';
	import { SITE_NAME, SITE_URL } from '$lib/site';

	/** The head of the blog's pages: each article has its own title, address and optional language versions. `type` is for link previews. */
	let {
		guide,
		type,
		original,
		locale = 'en'
	}: { guide: GuidePage; original?: Guide; locale?: Locale; type: 'website' | 'article' } = $props();
	const canonical = $derived(SITE_URL + guide.path);
</script>

<svelte:head>
	<title>{guide.title}</title>
	<meta name="description" content={guide.description} />
	<link rel="canonical" href={canonical} />
	{#if original?.translated}
		{#each LOCALES as lang (lang)}
			<link rel="alternate" hreflang={HREFLANG[lang]} href={SITE_URL + guidePath(original, lang)} />
		{/each}
		<link rel="alternate" hreflang="x-default" href={SITE_URL + original.path} />
	{/if}
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={type === 'article' ? guide.heading : guide.title} />
	<meta property="og:description" content={guide.social} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content={OG_LOCALE[locale]} />
	<meta property="og:image" content={SITE_URL + guide.image} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={guide.heading} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

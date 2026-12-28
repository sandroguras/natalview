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
		cardTitle,
		locale = 'en'
	}: {
		guide: GuidePage | Guide;
		cardTitle?: string;
		original?: GuidePage;
		locale?: Locale;
		type: 'website' | 'article';
	} = $props();
	const canonical = $derived(SITE_URL + guide.path);
	const title = $derived(cardTitle ?? (type === 'article' ? guide.heading : guide.title));
	const alt = $derived(cardTitle ? SITE_NAME + ' · ' + cardTitle : guide.heading);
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
	<meta property="og:title" content={title} />
	<meta property="og:description" content={guide.social} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content={OG_LOCALE[locale]} />
	<meta property="og:image" content={SITE_URL + guide.image} />
	<meta property="og:image:type" content="image/jpeg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={alt} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={guide.social} />
	<meta name="twitter:image" content={SITE_URL + guide.image} />
	<meta name="twitter:image:alt" content={alt} />
	{#if type === 'article' && 'published' in guide}
		<meta property="article:published_time" content={guide.published} />
	{/if}
</svelte:head>

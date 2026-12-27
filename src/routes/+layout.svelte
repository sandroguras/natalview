<script lang="ts">
	import '../app.css';
	import { retryStartup } from '$lib/ui/retryStartup';
	import { checkReadingAccess } from '$lib/reading/access.svelte';
	import { onMount } from 'svelte';
	import { inject } from '@vercel/analytics';
	import { dev } from '$app/environment';
	import { page } from '$app/state';
	import { beforeSend } from '$lib/analytics';
	import SkyBackground from '$lib/sky/SkyBackground.svelte';
	import { headFor, sitePageOf } from '$lib/i18n/head';
	import { SITE_URL } from '$lib/site';
	import { setLocale } from '$lib/i18n/locale.svelte';

	let { data, children } = $props();
	// Before anything renders (also while prerendering), so the whole page is in one language.
	// svelte-ignore state_referenced_locally
	setLocale(data.locale, data.messages, data.texts);
	$effect.pre(() => setLocale(data.locale, data.messages, data.texts));
	/** Which page this is, for its title, description and language links. */
	const sitePage = $derived(sitePageOf(page.route.id));
	const head = $derived(headFor(data.locale, data.messages, sitePage));
	// Background under test: ?bg=stars (stars only), ?bg=off (none); default is the astrolabe sky with planets.
	let sky = $state<'astrolabe' | 'stars' | 'off' | null>(null);

	onMount(() => {
		void checkReadingAccess();
		window.removeEventListener('vite:preloadError', retryStartup);
		const bg = new URLSearchParams(location.search).get('bg');
		sky = bg === 'stars' || bg === 'off' ? bg : 'astrolabe';
		// Local production previews and independent hosts don't serve Vercel's analytics script.
		if (!dev && (location.origin === SITE_URL || location.hostname.endsWith('.vercel.app'))) {
			inject({ mode: 'production', beforeSend });
		}
	});
</script>

<svelte:head>
	<!-- A page with its own head (the bot's privacy policy, the error page) is not the home page in every language. -->
	{#if !page.data.ownHead && !page.error}
		<title>{head.title}</title>
		<meta name="description" content={head.description} />
		<link rel="canonical" href={head.canonical} />
		{#each head.alternates as a (a.hreflang)}<link rel="alternate" hreflang={a.hreflang} href={a.href} />{/each}
		<meta property="og:site_name" content={head.og.siteName} />
		<meta property="og:type" content="website" />
		<meta property="og:title" content={head.title} />
		<meta property="og:description" content={head.og.description} />
		<meta property="og:url" content={head.canonical} />
		<meta property="og:locale" content={head.og.locale} />
		<meta property="og:image" content={head.og.image} />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content={head.title} />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
</svelte:head>

{#if sky && sky !== 'off'}<SkyBackground mode={sky} />{/if}

{@render children()}

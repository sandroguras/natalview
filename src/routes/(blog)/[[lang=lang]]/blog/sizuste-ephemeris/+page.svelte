<script lang="ts">
	import { articleJsonLd } from '$lib/content/guides';
	import { pagePath } from '$lib/i18n/locales';
	import { SITE_NAME, SITE_URL } from '$lib/site';
	import ArticleMeta from '$lib/ui/ArticleMeta.svelte';
	import GuideHead from '$lib/ui/GuideHead.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const { guide, copy: c, locale, messages: m } = $derived(data);
	const jsonLd = $derived(articleJsonLd(guide, { name: SITE_NAME, url: SITE_URL }, locale));
</script>

<GuideHead {guide} {locale} original={data.translatedGuide} type="article" />
<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- articleJsonLd escapes "<" in the site's own text -->
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<article>
	<h1>{guide.heading}</h1>
	<ArticleMeta {guide} {locale} messages={m} />
	<p class="lede"><strong>{c.lede}</strong></p>
	<section>
		<h2>{c.question}</h2>
		<p>{c.example}</p>
		<a href={pagePath(locale, 'home')}>{c.tryChart}</a>
	</section>
	<section>
		<h2>{c.how}</h2>
		<p>{c.math}</p>
		<p>{c.rise}</p>
	</section>
	<footer>
		<p>{c.reuse}</p>
		<a href="https://github.com/sandroguras/sizuste-ephemeris">{c.source}</a>
	</footer>
</article>

<style>
	article {
		line-height: 1.7;
		overflow-wrap: anywhere;
	}
	.lede {
		font-size: 1.125rem;
	}
	footer {
		border-top: 1px solid var(--line);
		padding-top: 0.5rem;
	}
	section,
	footer {
		margin-top: 2rem;
	}
	h2 {
		font: 500 1.65rem/1.2 var(--serif);
		text-wrap: balance;
	}
	a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--metal);
		text-underline-offset: 0.2em;
	}
</style>

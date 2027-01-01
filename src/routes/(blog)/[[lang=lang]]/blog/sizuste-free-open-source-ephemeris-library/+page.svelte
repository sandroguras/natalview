<script lang="ts">
	import { articleJsonLd } from '$lib/content/guides';
	import { localePath, pagePath } from '$lib/i18n/locales';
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

{#snippet inline(value: string)}
	{#each value.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/) as part, i (i)}
		{#if part.startsWith('**')}<strong>{part.slice(2, -2)}</strong>{:else if part.startsWith('*')}<em>
				{part.slice(1, -1)}
			</em>{:else}{part}{/if}
	{/each}
{/snippet}

<article>
	<h1>{guide.heading}</h1>
	<ArticleMeta {guide} {locale} messages={m} />
	<p class="lede">{c.intro}</p>
	<p>{c.decision}</p>
	<p>{@render inline(c.name)}</p>
	<p>{@render inline(c.promise)}</p>
	<section>
		<h2>{c.what}</h2>
		<p>{c.imagine}</p>
		<p>{c.answer}</p>
		<p>{c.foundation}</p>
		<p>{c.precision}</p>
	</section>
	<section>
		<h2>{c.why}</h2>
		<p>{c.alternatives}</p>
		<p>{c.vision}</p>
		<ul>
			{#each [c.accurate, c.fast, c.private, c.independent, c.open] as goal (goal)}
				<li>{@render inline(goal)}</li>
			{/each}
		</ul>
		<p>{c.origin}</p>
	</section>
	<section>
		<h2>{c.accuracy}</h2>
		<p>{c.comparison}</p>
		<p>{@render inline(c.sample)}</p>
		<p>{@render inline(c.median)}</p>
		<p>{c.scale}</p>
		<p>{c.caveat}</p>
		<p>{c.meaning}</p>
		<a href="https://github.com/sandroguras/sizuste-ephemeris#benchmarks">{c.results}</a>
	</section>
	<section>
		<h2>{c.impact}</h2>
		<p>
			{#each c.tools as part, i (i)}{#if typeof part === 'string'}{part}{:else}<a
						href={part.page === 'workspace'
							? localePath(locale) + 'workspace/'
							: pagePath(locale, part.page)}
					>
						{part.label}
					</a>{/if}{/each}
		</p>
		<p>{c.benefits}</p>
		<p>{c.privacy}</p>
	</section>
	<section>
		<h2>{c.free}</h2>
		<p>{c.belief}</p>
		<p>{c.people}</p>
		<p>{c.start}</p>
		<p>{@render inline(c.everyone)}</p>
		<p>{c.license}</p>
		<p>{c.limits}</p>
		<p>{c.beyond}</p>
		<p>{c.reason}</p>
		<p>{c.invitation}</p>
		<a href="https://github.com/sandroguras/sizuste-ephemeris"><strong>{c.source}</strong></a>
	</section>
</article>

<style>
	article {
		line-height: 1.7;
		overflow-wrap: anywhere;
	}
	.lede {
		font-size: 1.125rem;
	}
	section {
		margin-top: 2rem;
	}
	h2 {
		font: 500 1.65rem/1.2 var(--serif);
		text-wrap: balance;
	}
	ul {
		padding-inline-start: 1.25rem;
	}
	li + li {
		margin-top: 0.65rem;
	}
	section > a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}
	a {
		color: var(--metal);
		text-underline-offset: 0.2em;
	}
</style>

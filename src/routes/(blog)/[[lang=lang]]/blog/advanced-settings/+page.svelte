<script lang="ts">
	import { orbLimit, SYNASTRY_ORBS } from '$lib/astro/aspects';
	import { articleJsonLd } from '$lib/content/guides';
	import { pagePath } from '$lib/i18n/locales';
	import { SITE_NAME, SITE_URL } from '$lib/site';
	import ArticleMeta from '$lib/ui/ArticleMeta.svelte';
	import GuideHead from '$lib/ui/GuideHead.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const { guide, copy, locale, messages: m } = $derived(data);
	const jsonLd = $derived(articleJsonLd(guide, { name: SITE_NAME, url: SITE_URL }, locale));
	let limit = $state<number | null>(null);
	const examples = [
		{ tab: 'single', automatic: orbLimit('mars', 'jupiter', 'square') },
		{ tab: 'pair', automatic: orbLimit('mars', 'jupiter', 'square', SYNASTRY_ORBS) }
	] as const;
</script>

<GuideHead {guide} cardTitle={copy.cardTitle} {locale} original={data.translatedGuide} type="article" />
<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- articleJsonLd escapes "<" in the site's own text -->
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<article>
	<h1>{guide.heading}</h1>
	<ArticleMeta {guide} {locale} messages={m} />
	<p class="lede">{copy.lede}</p>
	<p>{copy.open}</p>
	<section>
		<h2>{copy.example}</h2>
		<p>{copy.angle}</p>
		<p>{copy.auto}</p>
		<fieldset>
			<legend>{m.bodies.mars} · 95° · {m.bodies.jupiter}</legend>
			<p>{copy.tryIt}</p>
			<div class="options">
				{#each [null, 5, 4] as value (value)}
					<button type="button" aria-pressed={value === limit} onclick={() => (limit = value)}>
						{value === null ? m.form.autoOrb : value + '°'}
					</button>
				{/each}
			</div>
			<div aria-live="polite" aria-atomic="true">
				{#each examples as row (row.tab)}
					{@const degrees = limit ?? row.automatic}
					<div class="result">
						<span>{m.home[row.tab]} · {degrees}°</span><b class:visible={degrees >= 5}>
							{degrees >= 5 ? copy.shown : copy.hidden}
						</b>
					</div>
				{/each}
			</div>
		</fieldset>
	</section>
	<section>
		<h2>{copy.control}</h2>
		<p>{copy.toggles}</p>
		<p>{copy.limits}</p>
	</section>
	<section>
		<h2>{copy.asteroids}</h2>
		<p>{copy.add}</p>
		<p>{copy.match}</p>
	</section>
	<section>
		<h2>{copy.save}</h2>
		<p>{copy.sharing}</p>
		<div class="links">
			<a href={pagePath(locale, 'home')}>{copy.cta}</a>
			<a href={pagePath(locale, 'compatibility')}>{m.home.pairFull}</a>
		</div>
	</section>
</article>

<style>
	.lede {
		font-size: 1.125rem;
	}
	section {
		margin-top: 2.25rem;
	}
	h2 {
		margin: 0 0 0.875rem;
		font: 500 1.7rem/1.2 var(--serif);
		text-wrap: balance;
	}
	article {
		overflow-wrap: anywhere;
	}
	p {
		margin: 0 0 1rem;
		line-height: 1.65;
		text-wrap: pretty;
	}
	fieldset {
		min-width: 0;
		margin: 1.5rem 0 0;
		padding: 1rem;
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		background: var(--panel);
	}
	legend {
		padding: 0 0.45rem;
		color: var(--metal);
		font-weight: 600;
	}
	fieldset p {
		font-size: 0.9375rem;
	}
	.options,
	.links,
	.result {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.options {
		margin-bottom: 0.75rem;
	}
	button,
	a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 2.75rem;
		padding: 0.625rem 0.875rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: var(--bg);
		color: var(--ink);
		text-align: center;
		text-decoration: none;
		font: 600 0.9375rem var(--sans);
	}
	button {
		flex: 1;
	}
	button[aria-pressed='true'],
	a:first-child {
		background: var(--metal);
		border-color: var(--metal);
		color: var(--btn-ink);
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.result {
		justify-content: space-between;
		border-top: 1px solid var(--line);
		padding-top: 0.75rem;
		margin-top: 0.75rem;
		font-size: 0.9375rem;
	}
	b {
		font-weight: 500;
		color: var(--dim);
	}
	b.visible {
		color: var(--metal);
	}
	.links {
		margin-top: 1.5rem;
	}
</style>

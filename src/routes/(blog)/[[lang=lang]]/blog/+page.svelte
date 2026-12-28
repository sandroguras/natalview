<script lang="ts">
	import { BLOG, guidePath } from '$lib/content/guides';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import GuideHead from '$lib/ui/GuideHead.svelte';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	const { locale, intro, messages } = $derived(data);
	const guide = $derived({
		...BLOG,
		image: `/brand/og/guides-${locale}.jpg`,
		path: guidePath(BLOG, locale),
		heading: messages.header.blog,
		title: intro ? messages.header.blog + ' | NatalView' : BLOG.title,
		description: intro ?? BLOG.description,
		social: intro ?? BLOG.social
	});
	const day = $derived(new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, { dateStyle: 'long', timeZone: 'UTC' }));
</script>

<GuideHead {guide} cardTitle={data.cardTitle} original={BLOG} {locale} type="website" />

<h1>{guide.heading}</h1>
<p class="lede">{intro ?? 'Learn how to read your birth chart and try the latest NatalView features.'}</p>
<ul>
	{#each data.guides as g (g.path)}
		<li>
			<h2><a href={g.path} hreflang={g.language}>{g.heading}</a></h2>
			<p>{g.description}</p>
			<time datetime={g.published}>{day.format(new Date(g.published))}</time>
		</li>
	{/each}
</ul>

<style>
	p {
		margin: 0;
		line-height: 1.65;
		text-wrap: pretty;
	}
	.lede {
		font-size: 1.0625rem;
	}
	ul {
		margin: 2rem 0 0;
		padding: 0;
		list-style: none;
	}
	/* The whole row is the link's target, a finger's or a mouse's. */
	li {
		position: relative;
		padding: 1.5rem 0;
		border-top: 1px solid var(--line);
	}
	li:last-child {
		padding-bottom: 0;
	}
	h2 {
		margin: 0 0 0.5rem;
		font: 500 1.5rem/1.2 var(--serif);
		text-wrap: balance;
	}
	h2 a {
		color: var(--metal);
		text-decoration: none;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	/* So the ring goes around the whole row, not the title's lines alone. */
	h2 a:focus-visible {
		outline: none;
	}
	h2 a:focus-visible::after {
		inset: 0.5rem -0.625rem;
		outline: 2px solid var(--metal);
		border-radius: var(--control-radius);
	}
	li:last-child h2 a:focus-visible::after {
		bottom: -0.75rem;
	}
	li:hover h2 a {
		text-decoration: underline;
		text-underline-offset: 0.15em;
	}
	li p {
		color: var(--dim);
	}
	time {
		display: block;
		margin-top: 0.75rem;
		color: var(--dim);
		font-size: 0.8125rem;
	}
</style>

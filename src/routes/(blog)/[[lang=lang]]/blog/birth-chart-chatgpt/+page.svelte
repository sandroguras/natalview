<script lang="ts">
	import { AI_GUIDE_SAMPLE, AI_GUIDE_TEST, articleJsonLd } from '$lib/content/guides';
	import { SIGN_NAMES_EN } from '$lib/astro/glyphs';
	import { pagePath } from '$lib/i18n/locales';
	import { SITE_NAME, SITE_URL } from '$lib/site';
	import ArticleMeta from '$lib/ui/ArticleMeta.svelte';
	import GuideHead from '$lib/ui/GuideHead.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const { guide, copy: c, locale, messages: m } = $derived(data);
	const jsonLd = $derived(articleJsonLd(guide, { name: SITE_NAME, url: SITE_URL }, locale));
	const labels = $derived({
		download: m.buttons.download,
		text: m.download.text,
		sky: m.sky.withSky,
		unknown: m.form.unknownTime
	});
	const points = $derived({
		Sun: m.bodies.sun,
		Moon: m.bodies.moon,
		Mercury: m.bodies.mercury,
		Venus: m.bodies.venus,
		Mars: m.bodies.mars,
		Jupiter: m.bodies.jupiter,
		Saturn: m.bodies.saturn,
		Rising: m.result.rising,
		Midheaven: m.pair.angles.mc
	});
	function position(value: string) {
		const [degrees, sign] = value.split(' ');
		return degrees + ' ' + m.signs[SIGN_NAMES_EN.indexOf(sign)];
	}
</script>

<GuideHead {guide} {locale} original={data.translatedGuide} type="article" />
<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- articleJsonLd escapes "<" in the site's own text -->
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<!-- Let translations order the links and the actual interface labels without injecting HTML. -->
{#snippet inline(text: string)}
	{#each text.split(/(\{\w+\}|\[\w+\|[^\]]+\]|\*\*[^*]+\*\*)/) as part, i (i)}
		{@const key = part.slice(1, -1)}
		{#if part.startsWith('**')}<b>{part.slice(2, -2)}</b>
		{:else if part.startsWith('[')}
			{@const [target, label] = key.split('|')}
			<a href={pagePath(locale, target === 'match' ? 'compatibility' : target === 'vedic' ? 'vedic' : 'home')}>
				{label}
			</a>
		{:else if part.startsWith('{') && (key === 'download' || key === 'text' || key === 'sky' || key === 'unknown')}<b>
				{labels[key]}
			</b>
		{:else}{part}{/if}
	{/each}
{/snippet}

<article>
	<h1>{guide.heading}</h1>
	<ArticleMeta {guide} {locale} messages={m} />
	<p class="lede">{c.lede}</p>
	<section>
		<h2>{c.quick}</h2>
		<ol>
			<li>{@render inline(c.make)}</li>
			<li>{c.focus}</li>
			<li>{@render inline(c.download)}</li>
			<li>{c.attach}</li>
			<li>{c.send}</li>
		</ol>
		<p>{c.prompt}</p>
	</section>
	<section>
		<h2>{c.why}</h2>
		<p>{c.test}</p>
		<table>
			<caption>{c.caption}</caption>
			<thead><tr><td></td><th scope="col">{c.memory}</th><th scope="col">{c.calculated}</th></tr></thead>
			<tbody>
				{#each AI_GUIDE_TEST as row (row.point)}
					<tr>
						<th scope="row">{points[row.point]}</th>
						<td>{position(row.memory)}</td>
						<td>
							{#if row.wrong}<b>{position(row.calculated)}</b>{:else}{position(row.calculated)}{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p>{c.result}</p>
		<p>{c.rising}</p>
		<p>{c.caveat}</p>
	</section>
	<section>
		<h2>{c.instead}</h2>
		<p>{c.sample}</p>
		<pre lang="en">{AI_GUIDE_SAMPLE}</pre>
		<p>{c.explain}</p>
	</section>
	<section>
		<h2>{c.questions}</h2>
		<p>{c.ask}</p>
		<ul>
			{#each [c.theme, c.tension, c.beginner, c.closest, c.journal] as question (question)}
				<li>{question}</li>
			{/each}
		</ul>
		<p>{c.example}</p>
	</section>
	<section>
		<h2>{c.check}</h2>
		<p>{c.request}</p>
		<blockquote><p>{c.verify}</p></blockquote>
		<p>{c.compare}</p>
		<p>{@render inline(c.sky)}</p>
	</section>
	<section>
		<h2>{c.privacy}</h2>
		<ul>
			{#each [c.birth, c.name, c.positions, c.chat, c.training] as item (item)}
				<li>{@render inline(item)}</li>
			{/each}
		</ul>
		<p>{c.checked}</p>
	</section>
	<section>
		<h2>{c.unknown}</h2>
		<p>{@render inline(c.time)}</p>
	</section>
	<section>
		<h2>{c.other}</h2>
		<p>{@render inline(c.charts)}</p>
	</section>
	<section>
		<h2>{c.tryIt}</h2>
		<p>{c.start}</p>
		<a class="start" href={pagePath(locale, 'home')}>{c.cta}</a>
		<p class="note">{c.note}</p>
	</section>
</article>

<style>
	article {
		overflow-wrap: anywhere;
	}

	.lede {
		font-size: 1.0625rem;
	}
	section {
		margin-top: 2.5rem;
	}
	h2 {
		margin: 0 0 0.875rem;
		font: 500 1.625rem/1.2 var(--serif);
		text-wrap: balance;
	}
	p,
	li {
		line-height: 1.65;
		text-wrap: pretty;
	}
	p {
		margin: 0 0 1rem;
	}
	ol,
	ul {
		display: grid;
		gap: 0.625rem;
		margin: 0 0 1.25rem;
		padding-left: 1.375rem;
	}
	li::marker {
		color: var(--metal);
	}
	b {
		font-weight: 600;
	}
	article a:not(.start) {
		color: var(--metal);
		text-underline-offset: 0.2em;
	}
	table {
		width: 100%;
		margin: 1.25rem 0 1.5rem;
		border-collapse: collapse;
		font-size: 0.9375rem;
		font-variant-numeric: tabular-nums;
	}
	caption {
		caption-side: bottom;
		padding-top: 0.625rem;
		text-align: left;
		color: var(--dim);
		font-size: 0.8125rem;
	}
	th,
	td {
		padding: 0.5rem 0.75rem 0.5rem 0;
		border-bottom: 1px solid var(--line);
		text-align: left;
		line-height: 1.35;
	}
	thead th {
		color: var(--dim);
		font-weight: 500;
		font-size: 0.8125rem;
	}
	tbody th {
		font-weight: 500;
	}
	td b {
		color: var(--metal);
	}
	/* The file as it is: columns line up in the type face of code, and only the long settings line may wrap. */
	pre {
		margin: 0 0 1.25rem;
		padding: 1.125rem 1.25rem;
		border: 1px solid var(--line);
		border-radius: 0.5rem;
		background: var(--panel);
		font: 400 0.8125rem/1.6 var(--mono);
		white-space: pre-wrap;
	}
	blockquote {
		margin: 0 0 1.25rem;
		padding: 0.25rem 0 0.25rem 1.125rem;
		border-left: 2px solid var(--metal);
		font-size: 1.0625rem;
	}
	blockquote p {
		margin: 0;
	}
	/* The primary button, as on the 404 page. */
	.start {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 3.125rem;
		margin: 0.5rem 0 1.5rem;
		padding: 0.75rem 1.5rem;
		border: 1px solid var(--metal);
		border-radius: var(--control-radius);
		background: var(--metal);
		color: var(--btn-ink);
		font: 600 1rem var(--sans);
		text-decoration: none;
	}
	.note {
		margin: 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		section {
			margin-top: 2.25rem;
		}
	}
	@media (max-width: 30em) {
		.start {
			display: flex;
		}
		/* Let long translated sign names wrap in their own columns. */
		table {
			table-layout: fixed;
			width: calc(100% + 1.5rem);
			margin-inline: -0.75rem;
			hyphens: auto;
			font-size: clamp(0.8125rem, 4vw, 0.9375rem);
		}
		th,
		td {
			padding-right: 0.25rem;
		}
		thead th {
			font-size: 0.75rem;
		}
		th:last-child,
		td:last-child {
			padding-right: 0;
		}
		/* Room for the sample's longest lines (39 characters; the settings line wraps), down to 320 px. */
		pre {
			margin-inline: -0.75rem;
			padding: 0.875rem 0.5rem;
			font-size: clamp(0.65rem, 3.3vw, 0.8125rem);
		}
	}
</style>

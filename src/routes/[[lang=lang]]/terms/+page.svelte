<script lang="ts">
	import { privacyPath } from '$lib/content/sitePrivacy';
	import { SITE_TERMS_CONTACT, SITE_TERMS_LOCALES, SITE_TERMS_PRIVACY_LINK, termsPath, type SiteTermsLocale } from '$lib/content/siteTerms';
	import { OG_LOCALE } from '$lib/i18n/head';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { HREFLANG, LOCALE_INFO, localePath } from '$lib/i18n/locales';
	import { SITE_NAME, SITE_URL } from '$lib/site';
	import Footer from '$lib/ui/Footer.svelte';
	import ThemeToggle from '$lib/ui/ThemeToggle.svelte';

	let { data } = $props();
	const p = $derived(data.terms);

	/** The contact address as a mail link and the privacy policy as a link to its page; the rest stays plain text. */
	const parts = (text: string): { text: string; href?: string }[] => {
		const policy = SITE_TERMS_PRIVACY_LINK[i18n.locale as SiteTermsLocale];
		return text
			.split(new RegExp(`(${SITE_TERMS_CONTACT.replace('.', '\\.')}|${policy})`))
			.filter(Boolean)
			.map((t) => (t === SITE_TERMS_CONTACT ? { text: t, href: `mailto:${t}` } : t === policy ? { text: t, href: privacyPath(i18n.locale) } : { text: t }));
	};
</script>

<svelte:head>
	<title>{p.title}</title>
	<meta name="description" content={p.description} />
	<link rel="canonical" href={SITE_URL + termsPath(i18n.locale)} />
	<!-- Only its three languages, each naming the others; x-default at the English one. -->
	{#each SITE_TERMS_LOCALES as l (l)}<link rel="alternate" hreflang={HREFLANG[l]} href={SITE_URL + termsPath(l)} />{/each}
	<link rel="alternate" hreflang="x-default" href={SITE_URL + termsPath('en')} />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={p.title} />
	<meta property="og:description" content={p.description} />
	<meta property="og:url" content={SITE_URL + termsPath(i18n.locale)} />
	<meta property="og:locale" content={OG_LOCALE[i18n.locale]} />
	<!-- The site's preview picture, as every other page has (see +layout.svelte). -->
	<meta property="og:image" content={`${SITE_URL}/brand/og.jpg`} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={SITE_NAME} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<header class="top">
	<a class="word" href={localePath(i18n.locale)}><b>Natal</b>View</a>
	<div class="right">
		<!-- Only the page's three languages: the site's language menu would lead to home pages, not these terms. -->
		<nav class="langs" aria-label={i18n.m.header.language}>
			{#each SITE_TERMS_LOCALES as l (l)}
				<a href={termsPath(l)} lang={l} hreflang={l} aria-current={l === i18n.locale ? 'page' : undefined}>{LOCALE_INFO[l].short}</a>
			{/each}
		</nav>
		<ThemeToggle />
	</div>
</header>

<main class="doc">
	<h1>{p.title}</h1>
	<p class="date">{p.updated}</p>
	{#each p.sections as s (s.heading)}
		<section>
			<h2>{s.heading}</h2>
			{#each s.body as text, i (i)}
				<p>
					{#each parts(text) as part, j (j)}
						{#if part.href}<a href={part.href}>{part.text}</a>{:else}{part.text}{/if}
					{/each}
				</p>
			{/each}
		</section>
	{/each}
</main>

<Footer />

<style>
	/* Laid out as the privacy page: the header as on the home page, the text on a plate. */
	.top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; width: 100%; max-width: 100rem; margin: 0 auto; padding: 1.375rem 1.75rem 0; }
	.word { font: italic 400 1.625rem/1 var(--serif); color: var(--ink); text-decoration: none; }
	.word b { font-style: normal; font-weight: 500; color: var(--metal); }
	.right { display: flex; align-items: center; gap: 1rem; }
	.langs { display: flex; gap: 0.25rem; }
	.langs a { display: inline-flex; align-items: center; justify-content: center; min-width: 2.25rem; padding: 0.375rem 0.5rem; border: 1px solid transparent; border-radius: 62.4375rem; color: var(--dim); text-decoration: none; font: 500 0.75rem var(--sans); letter-spacing: 0.04em; }
	.langs a:hover { color: var(--metal); }
	.langs a[aria-current] { color: var(--ink); border-color: var(--line); }
	/* A plate like the home page's form card, so the moving sky never runs through the text. */
	.doc {
		position: relative;
		width: calc(100% - 3.5rem);
		max-width: 44rem;
		margin: 2.5rem auto 4rem;
		padding: 2.5rem 2.75rem 2.75rem;
		background: linear-gradient(160deg, color-mix(in srgb, var(--bg) 96%, transparent), color-mix(in srgb, var(--bg2) 94%, transparent));
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.875rem 5.625rem -1.875rem color-mix(in srgb, var(--bg) 95%, transparent);
	}
	h1 { font: 400 clamp(2rem, 4vw, 2.75rem)/1.08 var(--serif); letter-spacing: -0.01em; margin: 0 0 0.75rem; }
	.date { font: 400 0.75rem var(--mono); color: var(--dim); margin: 0; }
	section { margin-top: 2.25rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
	h2 { font: 500 1.5rem/1.15 var(--serif); margin: 0 0 0.875rem; }
	p { margin: 0 0 0.75rem; line-height: 1.65; max-width: 62ch; }
	section p:last-child { margin-bottom: 0; }
	.doc a { color: var(--metal); text-underline-offset: 0.2em; }
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.top { padding: 1rem 1rem 0; padding-top: max(1rem, calc(env(safe-area-inset-top, 0px) + 0.75rem)); }
		.right { gap: 0.5rem; }
		/* Edges in line with the header and footer (1rem), as the home page's form card. */
		.doc { width: auto; margin: 1.5rem 1rem 2.5rem; padding: 1.75rem 1.25rem 2rem; }
		section { margin-top: 2rem; }
		/* The theme button as its round icon, as in the site's header on phones (its label stays for screen readers):
		   its word ("Светлая", "Тёмная") pushed the row past the screen's edge at 360 px and into the margin at 390. */
		.right :global(.mode span) { display: none; }
		.right :global(.mode) { box-sizing: border-box; width: 2.75rem; height: 2.75rem; min-height: 2.75rem; padding: 0; justify-content: center; }
	}
	@media (pointer: coarse) {
		.langs a { min-width: 2.75rem; min-height: 2.75rem; padding: 0 0.5rem; }
	}
	/* Should a font run wider than measured, the title's word breaks rather than leaving the plate. */
	h1 { overflow-wrap: break-word; }
	/* Up to 352 px the header (343 px at full size) gives up a little of its gaps and logo, never the 44 px buttons,
	   and the title's long word ("конфиденциальности", 270 px at full size) gets a size that fits the plate. */
	@media (max-width: 22em) {
		.top { gap: 0.5rem; }
		.right { gap: 0.25rem; }
		.langs { gap: 0; }
		.word { font-size: 1.375rem; }
		h1 { font-size: 1.75rem; }
	}
</style>

<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath, type SitePage } from '$lib/i18n/locales';
	import { SITE_NAME } from '$lib/site';
	import { accessibleName } from '$lib/ui/accessibleName';
	import Footer from '$lib/ui/Footer.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';
	import { warmLink } from '$lib/ui/warm';

	/** The page for an address that does not exist (404) and for any other error, under the same sky as the rest. */
	const m = $derived(i18n.m);
	const missing = $derived(page.status === 404);
	const heading = $derived(missing ? m.notFound.heading : m.notFound.error);

	// A page of the blog while the articles' store is down: a visitor who comes from another page gets this error, but
	// loading the address itself gives the page, from the build's copy (src/hooks.server.ts).
	afterNavigate(({ type }) => {
		if (type !== 'enter' && page.status === 503) location.reload();
	});

	/** The four tools, with the home pills' short names (and their full names for screen readers). */
	const TOOLS = [
		{ key: 'single', page: 'home' },
		{ key: 'pair', page: 'compatibility' },
		{ key: 'vedic', page: 'vedic' },
		{ key: 'map', page: 'astrocartography' }
	] as const satisfies readonly { key: keyof typeof m.home; page: SitePage }[];
</script>

<svelte:head>
	<title>{missing ? m.notFound.title : m.notFound.error} · {SITE_NAME}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<SiteHeader lost />

<!-- Every link here loads its page afresh: the language of a missing page is read from its address once
     (src/routes/+layout.ts), so it must not carry over to the next page. -->
<main class="lost" data-sveltekit-reload>
	<p class="code" aria-hidden="true">{page.status}</p>
	<h1>{heading}</h1>
	<p class="lede">{missing ? m.notFound.lede : m.notFound.errorLede}</p>
	<a class="home" href={pagePath(i18n.locale, 'home')} data-warm {@attach warmLink}>{m.notFound.home}</a>
	{#if missing}
		<nav aria-label={m.home.tabsLabel}>
			<p class="or">{m.notFound.or}</p>
			<ul>
				{#each TOOLS as tool (tool.key)}
					<li>
						<a
							href={pagePath(i18n.locale, tool.page)}
							aria-label={accessibleName(m.home[tool.key], m.home[`${tool.key}Full`])}
							data-warm
							{@attach warmLink}
						>
							{m.home[tool.key]}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	{/if}
</main>

<Footer />

<style>
	.lost {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1rem;
		width: 100%;
		max-width: 40rem;
		margin: 0 auto;
		padding: 3rem 1.25rem 4rem;
		text-align: center;
	}
	.code {
		margin: 0;
		color: var(--metal);
		font: italic 400 clamp(6rem, 24vw, 9.5rem)/0.85 var(--serif);
		letter-spacing: -0.04em;
	}
	h1 {
		margin: 0;
		font: 600 clamp(1.625rem, 6.5vw, 2.25rem)/1.15 var(--sans);
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.lede {
		margin: 0;
		max-width: 34ch;
		color: var(--dim);
		text-wrap: pretty;
	}
	/* Chinese and Japanese: 34ch is only about 17 characters, and Japanese breaks between phrases, not mid-word. */
	.lede:lang(zh),
	.lede:lang(ja) {
		max-width: 22em;
	}
	h1:lang(ja),
	.lede:lang(ja) {
		word-break: auto-phrase;
	}
	.home {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 3.125rem;
		margin-top: 0.5rem;
		padding: 0.75rem 1.5rem;
		border: 1px solid var(--metal);
		border-radius: var(--control-radius);
		background: var(--metal);
		color: var(--btn-ink);
		font: 600 1rem var(--sans);
		text-decoration: none;
	}
	nav {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}
	.or {
		margin: 0;
		color: var(--faint);
		font-size: 0.8125rem;
	}
	ul {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	ul a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: var(--panel);
		color: var(--ink);
		font-size: 0.875rem;
		text-decoration: none;
		transition: border-color 0.2s;
	}
	ul a:hover {
		border-color: var(--metal);
	}
	a:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	/* Phones: the four links two by two, so none is left alone on a second row. */
	@media (max-width: 30em) {
		nav {
			width: 100%;
		}
		ul {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			width: 100%;
			max-width: 20rem;
		}
		ul a {
			display: flex;
			justify-content: center;
			width: 100%;
		}
	}
	/* A phone on its side: a smaller 404, so the button stays on the first screen. */
	@media (max-height: 32em) {
		.lost {
			gap: 0.625rem;
			padding-block: 1rem 2rem;
		}
		.code {
			font-size: 4rem;
		}
	}
</style>

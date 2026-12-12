<script lang="ts">
	import { BOT_PRIVACY_CONTACT, BOT_PRIVACY_LOCALES } from '$lib/content/botPrivacy';
	import { SITE_NAME } from '$lib/site';
	import Footer from '$lib/ui/Footer.svelte';
	import BotPageHeader from '$lib/ui/BotPageHeader.svelte';

	let { data } = $props();
	const p = $derived(data.policy);

	/** Bot commands in the type face of code, the contact address as a mail link; the rest stays plain text. */
	const TOKENS = new RegExp(`(/delete|/chart|${BOT_PRIVACY_CONTACT.replace(/\./g, '\\.')})`);
	const parts = (text: string) => text.split(TOKENS).filter(Boolean);
</script>

<svelte:head>
	<title>{p.title}</title>
	<!-- Only for the link set in BotFather: kept out of search results and out of the site's navigation. -->
	<meta name="robots" content="noindex" />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:title" content={p.title} />
</svelte:head>

<BotPageHeader locales={BOT_PRIVACY_LOCALES} path="bot-privacy" />

<main class="policy">
	<h1>{p.title}</h1>
	<p class="date">{p.updated}</p>
	{#each p.sections as s (s.heading)}
		<section>
			<h2>{s.heading}</h2>
			{#each s.body as text, i (i)}
				<p>
					{#each parts(text) as part, j (j)}
						{#if part === BOT_PRIVACY_CONTACT}<a href="mailto:{part}">{part}</a>
						{:else if part.startsWith('/')}<code>{part}</code>
						{:else}{part}{/if}
					{/each}
				</p>
			{/each}
		</section>
	{/each}
</main>

<Footer />

<style>
	/* A plate like the home page's form card, so the moving sky never runs through the text. */
	.policy {
		position: relative;
		width: calc(100% - 3.5rem);
		max-width: 44rem;
		margin: 2.5rem auto 4rem;
		padding: 2.5rem 2.75rem 2.75rem;
		background: linear-gradient(
			160deg,
			color-mix(in srgb, var(--bg) 96%, transparent),
			color-mix(in srgb, var(--bg2) 94%, transparent)
		);
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.875rem 5.625rem -1.875rem color-mix(in srgb, var(--bg) 95%, transparent);
	}
	h1 {
		font: 400 clamp(2rem, 4vw, 2.75rem)/1.08 var(--serif);
		letter-spacing: -0.01em;
		margin: 0 0 0.75rem;
	}
	.date {
		font: 400 0.75rem var(--mono);
		color: var(--dim);
		margin: 0;
	}
	section {
		margin-top: 2.25rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--line);
	}
	h2 {
		font: 500 1.5rem/1.15 var(--serif);
		margin: 0 0 0.875rem;
	}
	p {
		margin: 0 0 0.75rem;
		line-height: 1.65;
		max-width: 62ch;
	}
	section p:last-child {
		margin-bottom: 0;
	}
	code {
		font: 400 0.875em var(--mono);
		color: var(--metal);
	}
	.policy a {
		color: var(--metal);
		text-underline-offset: 0.2em;
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		/* Edges in line with the header and footer (1rem), as the home page's form card. */
		.policy {
			width: auto;
			margin: 1.5rem 1rem 2.5rem;
			padding: 1.75rem 1.25rem 2rem;
		}
		section {
			margin-top: 2rem;
		}
	}
</style>

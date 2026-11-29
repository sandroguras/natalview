<script lang="ts">
	import { ABOUT_CONTACT } from '$lib/content/about';
	import Footer from '$lib/ui/Footer.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';

	let { data } = $props();
	const a = $derived(data.about);
	/** A paragraph in parts, the contact address as a mail link. */
	const parts = (text: string) => text.split(/(\{contact\})/).filter(Boolean);
</script>

<SiteHeader page="about" />

<main class="about">
	<h1>{a.title}</h1>
	<p class="intro">{a.intro}</p>
	{#each a.sections as s (s.heading)}
		<section>
			<h2>{s.heading}</h2>
			{#each s.body as text, i (i)}
				<p>
					{#each parts(text) as part, j (j)}
						{#if part === '{contact}'}<a href="mailto:{ABOUT_CONTACT}">{ABOUT_CONTACT}</a>{:else}{part}{/if}
					{/each}
				</p>
			{/each}
		</section>
	{/each}
</main>

<Footer />

<style>
	/* A plate like the home page's form card, so the moving sky never runs through the text. */
	.about {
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
	h1 { font: 400 clamp(2rem, 4vw, 2.75rem)/1.08 var(--serif); letter-spacing: -0.01em; margin: 0 0 1rem; }
	.intro { font-size: 1.0625rem; color: var(--ink); }
	section { margin-top: 2.25rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
	h2 { font: 500 1.5rem/1.15 var(--serif); margin: 0 0 0.875rem; }
	p { margin: 0 0 0.75rem; line-height: 1.65; max-width: 62ch; }
	section p:last-child { margin-bottom: 0; }
	a { color: var(--metal); text-underline-offset: 0.2em; overflow-wrap: anywhere; }
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		/* Edges in line with the header and footer (1rem), as the home page's form card. */
		.about { width: auto; margin: 1.5rem 1rem 2.5rem; padding: 1.75rem 1.25rem 2rem; }
		section { margin-top: 2rem; }
	}
</style>

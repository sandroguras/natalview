<script lang="ts">
	import { page } from '$app/state';
	import { track } from '$lib/analytics';
	import { BLOG } from '$lib/content/blog';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { BOT_URL } from '$lib/site';
	import TipLink from './TipLink.svelte';
	import { warmOnReach } from './warm';
	const m = $derived(i18n.m);
	/** Within the blog the link changes only the text; from elsewhere it loads the page, as the header's does. */
	const inBlog = $derived(!!page.route.id?.startsWith('/blog'));
</script>

<footer>
	<a
		href={BLOG.path}
		hreflang="en"
		aria-current={page.url.pathname === BLOG.path ? 'page' : undefined}
		data-sveltekit-reload={inBlog ? 'off' : ''}
		data-warm={inBlog ? undefined : ''}
		{@attach inBlog ? undefined : warmOnReach}
	>
		{m.header.blogFull}
	</a>
	<a href="https://github.com/sandroguras/natalview" rel="noopener">{m.footer.source}</a>
	<span>{m.footer.engine}</span>
	<a href="https://www.geonames.org/" rel="noopener">{m.footer.places}</a>
	<span>{m.footer.purpose}</span>
	<!-- Bottom-right corner: pushed to the end of the last row, the bot first. -->
	<span class="end">
		<a
			class="bot"
			href={BOT_URL}
			target="_blank"
			rel="noopener"
			onclick={() => track('click_bot', { place: 'footer' })}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>{m
				.footer.bot}
		</a>
		<TipLink place="footer" />
	</span>
</footer>

<style>
	footer {
		width: 100%;
		max-width: 100rem;
		margin: auto auto 0;
		padding: 1.5rem 1.75rem 1.75rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.375rem;
		border-top: 1px solid var(--line);
		font-size: 0.75rem;
		color: var(--faint);
	}
	a {
		color: var(--dim);
		text-decoration: none;
	}
	a:hover {
		color: var(--metal);
	}
	.end {
		margin-left: auto;
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.375rem;
	}
	.bot {
		display: inline-flex;
		align-items: center;
		gap: 0.4375rem;
	}
	svg {
		width: 1rem;
		height: 1rem;
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	a:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		footer {
			padding: 1.375rem 1rem 2rem;
		}
	}
	@media (pointer: coarse) {
		footer {
			gap: 0 1.375rem;
		}
		.end {
			gap: 0 1.375rem;
		}
		/* Links get 44px tap targets; the plain lines get the same height, so each row lines up. */
		a,
		span {
			display: inline-flex;
			align-items: center;
			min-height: 2.75rem;
		}
		/* "Blog" alone is narrower than a fingertip. */
		a {
			min-width: 2.75rem;
		}
	}
</style>

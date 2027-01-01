<script lang="ts">
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { BOT_URL, SITE_NAME } from '$lib/site';
	import TipLink from './TipLink.svelte';
	const m = $derived(i18n.m);
</script>

<footer>
	<div class="links">
		<a href="https://github.com/sandroguras/natalview" rel="noopener">{m.footer.source}</a>
		<a href="https://www.geonames.org/" rel="noopener">{m.footer.places}</a>
		<span class="end">
			<a
				class="bot"
				href={BOT_URL}
				target="_blank"
				rel="noopener"
				onclick={() => track('click_bot', { place: 'footer' })}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" />
				</svg>{m.footer.bot}
			</a>
			<TipLink place="footer" />
		</span>
	</div>
	<div class="credits">
		<span>© {SITE_NAME}</span>
		<a
			class="engine"
			href="https://github.com/sandroguras/sizuste-ephemeris"
			target="_blank"
			rel="noopener noreferrer"
		>
			<span>{m.footer.engine} <strong>Sizuste Ephemeris</strong></span>
		</a>
		<span class="credit">
			{m.footer.siteBy}
			<a href="https://sandroguras.dev" target="_blank" rel="noopener">
				<strong>Sandro Guras</strong>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" /></svg>
			</a>
		</span>
	</div>
</footer>

<style>
	footer {
		width: 100%;
		max-width: 100rem;
		margin: auto auto 0;
		padding: 0 1.75rem;
		font-size: 0.8125rem;
		color: var(--dim);
	}
	.links,
	.credits,
	.end,
	.credit,
	a {
		display: flex;
		align-items: center;
	}
	.links,
	.credits,
	.end {
		flex-wrap: wrap;
		gap: 0 1.375rem;
	}
	.links {
		padding: 1rem 0;
	}
	.end {
		margin-left: auto;
	}
	.credits {
		border-top: 1px solid var(--line);
		justify-content: space-between;
		padding: 0.5rem 0 0.75rem;
		gap: 0 0.5rem;
	}
	.engine {
		margin-left: auto;
	}
	.engine strong {
		white-space: nowrap;
	}
	.credit {
		margin-left: auto;
		gap: 0.3em;
	}
	.credit a {
		color: var(--ink);
		gap: 0.375em;
		white-space: nowrap;
	}
	a {
		gap: 0.4375rem;
		color: inherit;
		text-decoration: none;
	}
	a,
	.links :global(.tip) {
		min-height: 2.75rem;
	}
	a:hover,
	.credit a:hover {
		color: var(--metal);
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

	@media (max-width: 60em) {
		footer {
			padding: 0 1rem;
			font-size: 0.75rem;
		}
		.links {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 0.75rem;
			padding: 0.625rem 0;
			text-wrap: balance;
		}
		.end {
			display: contents;
		}
		.links > a + a,
		.end > :global(.tip) {
			justify-self: end;
			text-align: end;
		}
	}
</style>

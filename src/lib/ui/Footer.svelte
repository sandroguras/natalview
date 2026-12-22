<script lang="ts">
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { BOT_URL } from '$lib/site';
	import TipLink from './TipLink.svelte';
	const m = $derived(i18n.m);
</script>

<footer>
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
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>{m
				.footer.bot}
		</a>
		<TipLink place="footer" />
		<span class="credit">
			{m.footer.siteBy}
			<a href="https://github.com/sandroguras" rel="noopener"><strong>Sandro Guras</strong></a>
		</span>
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
	.credit {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
	}
	.end {
		margin-left: auto;
		justify-content: flex-end;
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
	@media (pointer: coarse) {
		footer {
			gap: 0 1.375rem;
		}
		.end {
			gap: 0 1.375rem;
		}
		a {
			display: inline-flex;
			align-items: center;
			min-height: 2.75rem;
			min-width: 2.75rem;
		}
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		footer {
			display: grid;
			grid-template-columns: 0.9fr 1.1fr;
			gap: 0 0.75rem;
			padding: 0.625rem 1rem 0.75rem;
			grid-auto-rows: minmax(2.75rem, auto);
		}
		.end {
			display: contents;
		}
		footer > a {
			display: flex;
			align-items: center;
			text-wrap: balance;
		}
		footer > a + a,
		.end > :global(.tip) {
			justify-content: flex-end;
			text-align: end;
		}
		.credit a {
			display: inline-flex;
			align-items: center;
			min-height: 2.75rem;
		}
		.credit {
			grid-column: 1 / -1;
			justify-content: flex-end;
			border-top: 1px solid var(--line);
			margin-top: 0.375rem;
			padding-top: 0.25rem;
		}
	}
</style>

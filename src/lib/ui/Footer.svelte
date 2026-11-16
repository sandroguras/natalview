<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath } from '$lib/i18n/locales';
	import TipLink from './TipLink.svelte';
	import { warmLink } from './warm';
	const m = $derived(i18n.m);
</script>

<footer>
	<!-- A full page load, as between the site's other pages (each one starts fresh); its code is fetched ahead. -->
	<a href={pagePath(i18n.locale, 'big-three')} data-sveltekit-reload data-warm {@attach warmLink}>{m.footer.bigThree}</a>
	<a href="https://github.com/sandroguras/natalview" rel="noopener">{m.footer.source}</a>
	<span>{m.footer.engine}</span>
	<a href="https://www.geonames.org/" rel="noopener">{m.footer.places}</a>
	<span>{m.footer.purpose}</span>
	<!-- Bottom-right corner: pushed to the end of the last row. -->
	<span class="tip"><TipLink place="footer" /></span>
</footer>

<style>
	footer { width: 100%; max-width: 100rem; margin: auto auto 0; padding: 1.5rem 1.75rem 1.75rem; display: flex; flex-wrap: wrap; gap: 0.5rem 1.375rem; border-top: 1px solid var(--line); font-size: 0.75rem; color: var(--faint); }
	a { color: var(--dim); text-decoration: none; }
	a:hover { color: var(--metal); }
	.tip { margin-left: auto; }
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) { footer { padding: 1.375rem 1rem 2rem; } }
	@media (pointer: coarse) {
		footer { gap: 0 1.375rem; }
		/* Links get 44px tap targets; the plain lines get the same height, so each row lines up. */
		a, span { display: inline-flex; align-items: center; min-height: 2.75rem; }
	}
</style>

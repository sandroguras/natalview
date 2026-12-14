<script lang="ts">
	import { track } from '$lib/analytics';
	import { AI_GUIDE } from '$lib/content/blog';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath, type SitePage } from '$lib/i18n/locales';
	import { tabSwitchProps } from '$lib/share/pairState';
	import { warmMapLink } from '$lib/map/warmMap';
	import { warmLink, warmOnReach } from '$lib/ui/warm';
	import type { HomeTab, Pill } from './homeTabs';
	import { isInPage, otherPills, PILL_PAGE } from './pills';

	/**
	 * Links to the three other tools by their full names, at the bottom of each chart page: for someone who has read
	 * down to there, and plain links between the pages for search engines. They behave as the switch over the form
	 * (HomeTabs): `hrefs` takes the chart on screen along, `onleave` runs before the page is left, and on the home
	 * page `onpick` opens Natal or Match in place. The English pages also name the guide, which is in English only.
	 */
	let {
		page,
		hrefs,
		onleave,
		onpick
	}: {
		page: SitePage;
		hrefs?: Partial<Record<Pill, string>>;
		onleave?: (key: Pill) => void;
		onpick?: (tab: HomeTab) => void;
	} = $props();
	const m = $derived(i18n.m);

	function follow(e: MouseEvent, key: Pill) {
		// A modified click (new tab, new window) just follows the plain link.
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		if (onpick && isInPage(page, key)) {
			e.preventDefault();
			onpick(key as HomeTab);
			return;
		}
		onleave?.(key);
		track('tab_switch', tabSwitchProps(key, 'click'));
	}
</script>

<nav aria-label={m.home.otherTools}>
	<ul>
		{#each otherPills(page) as key (key)}
			<li>
				<!-- Full page load, as the switch does: the page opens fresh and reads the form handed over. -->
				<a
					href={hrefs?.[key] || pagePath(i18n.locale, PILL_PAGE[key])}
					data-sveltekit-reload
					data-warm
					onclick={(e) => follow(e, key)}
					{@attach warmLink}
					{@attach key === 'map' ? warmMapLink : undefined}
				>
					{m.home[`${key}Full`]}
				</a>
			</li>
		{/each}
	</ul>
</nav>
{#if i18n.locale === 'en'}
	<p>
		Guide: <a class="guide" href={AI_GUIDE.path} data-sveltekit-reload data-warm {@attach warmOnReach}>
			{AI_GUIDE.heading}
		</a>
	</p>
{/if}

<style>
	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: var(--panel);
		color: var(--ink);
		font-size: 0.875rem;
		line-height: 1.3;
		text-decoration: none;
		transition: border-color 0.2s;
	}
	li a:hover {
		border-color: var(--metal);
	}
	a:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	p {
		margin: 1.25rem 0 0;
		color: var(--dim);
		font-size: 0.875rem;
		line-height: 1.5;
		text-wrap: balance;
	}
	.guide {
		color: var(--metal);
		text-underline-offset: 0.2em;
	}
	/* A finger gets 44 px in the line of text too. */
	@media (pointer: coarse) {
		.guide {
			padding-block: 0.875rem;
		}
	}
	/* Phones: one under another at full width. The longest names need about 40em to stay in one row. */
	@media (max-width: 40em) {
		ul {
			flex-direction: column;
		}
		li a {
			display: flex;
			justify-content: center;
			text-align: center;
		}
	}
</style>

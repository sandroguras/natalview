<script lang="ts">
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath, type SitePage } from '$lib/i18n/locales';
	import { tabSwitchProps } from '$lib/share/pairState';
	import { warmLink } from '$lib/ui/warm';
	import { warmMap } from '$lib/map/warmMap';
	import type { HomeTab, Pill } from './homeTabs';

	/**
	 * The switch at the top of the form: one chart, two people for compatibility, the Vedic chart, or the
	 * astrocartography map. On the home page the first two switch in place and Vedic and Map are links to their pages;
	 * on those pages the others are links. `onpick` hears clicks and keys on the in-page tabs only; `onleave` runs
	 * before a link pill leaves the page, so the page can save the form. Over a chart the switch stays, and `hrefs`
	 * points a pill at that same chart on the other page instead of at an empty form.
	 */
	let {
		tab = $bindable(),
		onpick,
		page = 'home',
		onleave,
		hrefs
	}: {
		tab?: HomeTab;
		onpick?: (tab: HomeTab) => void;
		page?: SitePage;
		/** Before a link pill leaves the page, with the pill being followed. */
		onleave?: (key: Pill) => void;
		/** Where a pill leads instead of the other page's empty form; such a pill is always a link. */
		hrefs?: Partial<Record<Pill, string>>;
	} = $props();
	const m = $derived(i18n.m);
	const PILLS: Pill[] = ['single', 'pair', 'vedic', 'map'];
	/** The page each pill belongs to. */
	const PAGE: Record<Pill, SitePage> = {
		single: 'home',
		pair: 'compatibility',
		vedic: 'vedic',
		map: 'astrocartography'
	};
	const id = $props.id();
	/** Colours fade only after a tap or key: a page opened on the Compatibility tab shows it lit at once. */
	let animate = $state(false);

	const current = $derived<Pill>(
		page === 'vedic' ? 'vedic' : page === 'astrocartography' ? 'map' : (tab ?? 'single')
	);
	/** The pills that switch in place: Natal and Match on the home page, none elsewhere. */
	const inPage = (key: Pill) => (page === 'home' || page === 'compatibility') && (key === 'single' || key === 'pair');
	/** A pill that opens another page rather than a tab on this one. */
	const isLink = (key: Pill) => hrefs?.[key] !== undefined || (key !== current && !inPage(key));
	const href = (key: Pill) => hrefs?.[key] ?? pagePath(i18n.locale, PAGE[key]);
	const label = (key: Pill) => m.home[key];
	const fullLabel = (key: Pill) => m.home[`${key}Full`];

	function pick(next: HomeTab) {
		if (next === tab) return;
		animate = true;
		tab = next;
		onpick?.(next);
	}
	/** A link pill: the page saves what it needs, the switch is counted, then the browser follows the link. */
	function leave(e: MouseEvent, key: Pill) {
		// A modified click (new tab, new window) just follows the plain link.
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		onleave?.(key);
		track('tab_switch', tabSwitchProps(key, 'click'));
	}
	// Arrow keys move between the pills, as in any tab list. An in-page tab opens as it is reached; a link pill
	// only takes the focus, so the page is never left by an arrow key.
	function onkey(e: KeyboardEvent) {
		const el = e.target as HTMLElement;
		if ((e.key === ' ' || e.key === 'Spacebar') && el instanceof HTMLAnchorElement) {
			// Space follows a link pill as Enter does (a link alone would scroll the page).
			e.preventDefault();
			el.click();
			return;
		}
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		const focused = PILLS.findIndex((key) => document.getElementById(`${id}-${key}`) === document.activeElement);
		const i = focused < 0 ? PILLS.indexOf(current) : focused;
		const n = PILLS.length;
		const next =
			PILLS[e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n];
		// Over a chart (hrefs set) an arrow only moves the focus, Enter or Space opens: an arrow must not drop the
		// pair or a half-typed second person.
		if (!hrefs && !isLink(next) && inPage(next)) pick(next as HomeTab);
		document.getElementById(`${id}-${next}`)?.focus();
	}
	/**
	 * The Map pill also fetches the map's own code ahead (src/lib/map/warmMap.ts): when the pointer, a finger or the
	 * keyboard reaches it, and over a chart (where the map is one tap away) once the page has been idle a moment.
	 */
	function warmMapPill(node: HTMLAnchorElement): () => void {
		const events = ['pointerenter', 'pointerdown', 'focus'] as const;
		for (const e of events) node.addEventListener(e, warmMap, { passive: true });
		let idle = 0;
		const timer = hrefs?.map
			? setTimeout(
					() =>
						(idle =
							'requestIdleCallback' in window
								? requestIdleCallback(warmMap, { timeout: 4000 })
								: (setTimeout(warmMap, 0) as unknown as number)),
					2500
				)
			: 0;
		return () => {
			for (const e of events) node.removeEventListener(e, warmMap);
			clearTimeout(timer);
			if (idle && 'cancelIdleCallback' in window) cancelIdleCallback(idle);
		};
	}
</script>

<div class="tabs" class:animate role="tablist" aria-label={m.home.tabsLabel} tabindex="-1" onkeydown={onkey}>
	{#each PILLS as key (key)}
		{#if isLink(key)}
			<!-- Full page load, as between language pages: the page opens fresh and reads the form handed over. Its
			     page and code are fetched ahead (data-warm: the speculation rules in app.html; warmLink: the code). -->
			<a
				class="tab"
				id="{id}-{key}"
				role="tab"
				href={href(key)}
				data-sveltekit-reload
				data-warm
				aria-selected="false"
				aria-label={fullLabel(key)}
				tabindex="-1"
				onclick={(e) => leave(e, key)}
				{@attach warmLink}
				{@attach key === 'map' ? warmMapPill : undefined}
			>
				{label(key)}
			</a>
		{:else}
			<button
				type="button"
				class="tab"
				class:on={current === key}
				id="{id}-{key}"
				role="tab"
				aria-label={fullLabel(key)}
				aria-selected={current === key}
				tabindex={current === key ? 0 : -1}
				onclick={() => inPage(key) && pick(key as HomeTab)}
			>
				{label(key)}
			</button>
		{/if}
	{/each}
</div>

<style>
	/* Give longer translations more of the available width. */
	.tabs {
		display: flex;
		gap: 0.25rem;
		padding: 0.25rem;
		margin: 0 0 1.25rem;
		background: var(--bg2);
		border-radius: var(--menu-radius, 0.875rem);
	}
	.tabs:focus {
		outline: none;
	}
	.tab {
		flex: 1 1 auto;
		min-width: 0;
		min-height: 2.75rem;
		padding: 0 0.5rem;
		border: 1px solid transparent;
		border-radius: var(--control-radius, 0.625rem);
		background: transparent;
		font: 500 0.875rem var(--sans);
		color: var(--dim);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	/* A link pill looks like the buttons beside it: text centred in the same 44px pill. */
	a.tab {
		display: block;
		line-height: calc(2.75rem - 2px);
		text-align: center;
		text-decoration: none;
		transition:
			background 0.2s,
			color 0.2s,
			border-color 0.2s;
	}
	.tab:hover {
		color: var(--ink);
		transform: none;
	}
	.tab:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.tabs:not(.animate) .tab {
		transition: none;
	}
	.tab.on {
		background: var(--panel);
		box-shadow: 0 1px 5px #15102121;
		color: var(--metal);
		font-weight: 600;
	}
	/* Narrow phones: a little smaller, so the longest words (Натальная, Zgodność) still fit. */
	@media (max-width: 25em) {
		.tab {
			padding: 0 0.3125rem;
			font-size: 0.8125rem;
		}
	}
	@container (max-width: 18.5rem) {
		.tabs {
			margin-inline: -0.5rem;
			gap: 0;
			padding: 0.1875rem;
		}
		.tab {
			padding-inline: 0.125rem;
			font-size: 0.75rem;
		}
	}
</style>

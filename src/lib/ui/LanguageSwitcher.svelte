<script lang="ts">
	// The site's own dropdown: a panel that opens below the button, in the page's style. Every language is a
	// real link to its page, so nothing depends on a hidden <select> keeping its state (which went stale after
	// the browser's Back button and stopped the same language from being chosen again).
	import { LOCALES, LOCALE_INFO, STORAGE_KEY, pagePath, type Locale, type SitePage } from '$lib/i18n/locales';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { carryHash, switchHref } from '$lib/i18n/switch';
	import { markOwnLink, saveDraft, saveHomeDraft } from '$lib/form/draft';
	import { onScreen } from '$lib/share/current.svelte';
	import { accessibleName } from './accessibleName';
	import { fadeOutThen } from './pageFade';

	/** The page on screen: switching language stays on it. */
	let { page = 'home', articleHref }: { page?: SitePage; articleHref?: (locale: Locale) => string } = $props();

	let open = $state(false);
	let wrap = $state<HTMLElement | null>(null);
	let trigger = $state<HTMLButtonElement | null>(null);
	let list = $state<HTMLElement | null>(null);

	const items = () => [...(list?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];

	function toggle(fromKeyboard = false) {
		open = !open;
		// Opened from the keyboard: start on the current language, so arrows move from there.
		if (open && fromKeyboard)
			requestAnimationFrame(() =>
				items()
					.find((a) => a.lang === i18n.locale)
					?.focus()
			);
	}
	function close(refocus = false) {
		open = false;
		if (refocus) trigger?.focus();
	}

	function go(e: MouseEvent, target: Locale) {
		// A modified click (new tab, new window) just follows the plain link.
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
		e.preventDefault();
		open = false;
		if (target === i18n.locale) return;
		// Remembered, so the root sends the visitor here next time; a blocked storage just means no memory.
		try {
			localStorage.setItem(STORAGE_KEY, target);
		} catch {}
		// Take along what is on screen: a chart (its "#…", also for one cast from the form), or the form being
		// filled in (handed over through sessionStorage; an old "#…" would otherwise reopen the shared chart).
		let hash = carryHash(location.hash, onScreen.fragment);
		// A chart the visitor cast here has no "#" of its own: the next page shows it as theirs, not as shared.
		if (!location.hash && hash) markOwnLink(hash);
		if (onScreen.mode === 'form') {
			if (onScreen.form) saveDraft($state.snapshot(onScreen.form), sessionStorage);
			if (onScreen.home) saveHomeDraft($state.snapshot(onScreen.home), sessionStorage);
			hash = '';
		}
		const href = articleHref?.(target) ?? switchHref(target, hash, location.search, page);
		fadeOutThen(() => location.assign(href), {
			reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
			crossDocument: 'onpageswap' in window,
			root: document.documentElement,
			storage: sessionStorage
		});
	}

	function onListKey(e: KeyboardEvent) {
		const all = items();
		const i = all.indexOf(document.activeElement as HTMLAnchorElement);
		const move = (n: number) => all[(n + all.length) % all.length]?.focus();
		if (e.key === 'ArrowDown') move(i + 1);
		else if (e.key === 'ArrowUp') move(i - 1);
		else if (e.key === 'Home') move(0);
		else if (e.key === 'End') move(all.length - 1);
		else if (e.key === 'Escape') close(true);
		else if (e.key === 'Tab') close();
		else return;
		e.preventDefault();
	}
</script>

<svelte:window
	onclick={(e) => open && wrap && !wrap.contains(e.target as Node) && close()}
	onkeydown={(e) => open && e.key === 'Escape' && close(true)}
	onpageshow={() => {
		// Back to a page kept by the browser: it may still be faded out from the switch.
		open = false;
		document.documentElement.classList.remove('fade-out', 'fade-in');
	}}
/>

<div class="lang" bind:this={wrap}>
	<button
		class="trigger"
		class:on={open}
		bind:this={trigger}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label={accessibleName(LOCALE_INFO[i18n.locale].short, i18n.m.header.language)}
		onclick={(e) => toggle(e.detail === 0)}
		onkeydown={(e) => e.key === 'ArrowDown' && !open && (e.preventDefault(), toggle(true))}
	>
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linecap="round"
			aria-hidden="true"
		>
			<circle cx="12" cy="12" r="9" /><path
				d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z"
			/>
		</svg>
		<span class="code">{LOCALE_INFO[i18n.locale].short}</span>
		<span class="caret" aria-hidden="true"></span>
	</button>
	<!-- Keep real links in the prerendered page so discovery requires no interaction. -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<ul class="menu" role="menu" bind:this={list} onkeydown={onListKey} hidden={!open}>
		{#each LOCALES as l (l)}
			<li role="none">
				<a
					role="menuitem"
					href={articleHref?.(l) ?? pagePath(l, page)}
					lang={l}
					hreflang={l}
					aria-current={l === i18n.locale ? 'true' : undefined}
					class:current={l === i18n.locale}
					onclick={(e) => go(e, l)}
				>
					<span>{LOCALE_INFO[l].native}</span>
					{#if l === i18n.locale}<svg class="check" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M5 12.5l4.5 4.5L19 7.5" />
						</svg>{/if}
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	.lang {
		position: relative;
	}
	.trigger {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		background: transparent;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		min-height: 2.25rem;
		color: var(--ink);
		padding: 0.375rem 0.625rem 0.375rem 0.5rem;
		font: 500 0.8125rem var(--sans);
	}
	.trigger:hover,
	.trigger.on {
		border-color: var(--metal);
		transform: none;
	}
	.trigger svg {
		width: 1rem;
		height: 1rem;
		color: var(--metal);
		flex: none;
	}
	.code {
		letter-spacing: 0.04em;
		white-space: nowrap;
	}
	.caret {
		width: 0.375rem;
		height: 0.375rem;
		margin: -0.125rem 0 0 0.0625rem;
		border-right: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		transform: rotate(45deg);
		opacity: 0.7;
		transition: transform 0.2s ease;
	}
	.trigger.on .caret {
		transform: translateY(0.1875rem) rotate(225deg);
	}
	/* Opens below the button, right-aligned with it, over the page (not over the browser). */
	.menu {
		position: absolute;
		right: 0;
		top: calc(100% + 0.5rem);
		z-index: 60;
		min-width: 13rem;
		max-height: calc(100svh - 5rem);
		overflow-y: auto;
		margin: 0;
		padding: 0.375rem;
		list-style: none;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: 0.875rem;
		box-shadow: 0 1.25rem 3rem -0.75rem color-mix(in srgb, var(--bg) 85%, transparent);
	}
	@media (prefers-reduced-motion: no-preference) {
		.menu:not([hidden]) {
			animation: reveal 180ms ease-out;
		}
	}
	@keyframes reveal {
		from {
			opacity: 0;
			transform: translateY(-0.375rem);
		}
	}
	.menu a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.625rem 0.875rem;
		border-radius: 0.5rem;
		color: var(--ink);
		text-decoration: none;
		font: 400 0.9375rem var(--sans);
		outline: 0;
	}
	.menu a:hover,
	.menu a:focus-visible {
		background: color-mix(in srgb, var(--metal) 14%, transparent);
	}
	.menu a.current {
		color: var(--metal);
		font-weight: 600;
	}
	.check {
		width: 1rem;
		height: 1rem;
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (pointer: coarse) {
		.trigger {
			min-height: 2.75rem;
			padding: 0 0.75rem 0 0.625rem;
		}
		.menu a {
			min-height: 2.75rem;
		}
	}
</style>

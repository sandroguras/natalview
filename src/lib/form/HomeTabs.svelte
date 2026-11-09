<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { HomeTab } from './homeTabs';

	/** The switch over the home form: one chart, or two people for compatibility. `onpick` hears clicks and keys only. */
	let { tab = $bindable(), onpick }: { tab: HomeTab; onpick: (tab: HomeTab) => void } = $props();
	const m = $derived(i18n.m);
	const TABS: HomeTab[] = ['single', 'pair'];
	const id = $props.id();
	/** Colours fade only after a tap or key: a page opened on the Compatibility tab shows it lit at once. */
	let animate = $state(false);

	function pick(next: HomeTab) {
		if (next === tab) return;
		animate = true;
		tab = next;
		onpick(next);
	}
	// Arrow keys move between the tabs, as in any tab list.
	function onkey(e: KeyboardEvent) {
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		const i = TABS.indexOf(tab);
		const next = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
		pick(TABS[next]);
		document.getElementById(`${id}-${TABS[next]}`)?.focus();
	}
</script>

<div class="tabs" class:animate role="tablist" aria-label={m.home.tabsLabel} tabindex="-1" onkeydown={onkey}>
	{#each TABS as key (key)}
		<button
			type="button" class="tab" class:on={tab === key} id="{id}-{key}" role="tab"
			aria-selected={tab === key} tabindex={tab === key ? 0 : -1} onclick={() => pick(key)}
		>{key === 'single' ? m.home.single : m.home.pair}</button>
	{/each}
</div>

<style>
	/* One segmented control in the pair pills' style: two equal halves, the open one outlined in gold. */
	.tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25rem; padding: 0.25rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: 999px; }
	.tabs:focus { outline: none; }
	.tab { min-width: 0; min-height: 2.75rem; padding: 0 0.75rem; border: 1px solid transparent; border-radius: 999px; background: transparent; font: 500 0.875rem var(--sans); color: var(--dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.tab:hover { color: var(--ink); transform: none; }
	.tab:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	.tabs:not(.animate) .tab { transition: none; }
	.tab.on { background: color-mix(in srgb, var(--metal) 16%, transparent); border-color: var(--metal); color: var(--ink); }
</style>

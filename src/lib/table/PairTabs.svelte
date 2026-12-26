<script lang="ts">
	import { SIGN_GLYPHS } from '$lib/astro/glyphs';
	import type { CrossAspect } from '$lib/astro/synastry';
	import type { Chart } from '$lib/astro/types';
	import type { PairLabels } from '$lib/content/pair';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { untrack } from 'svelte';
	import ChartTable from './ChartTable.svelte';
	import CrossHalves from './CrossHalves.svelte';
	import { quickSettleMs, TABLE_BUILD_MS } from './tableModel';

	/**
	 * Layout A: one view at a time behind a segmented control — the aspects between the charts, or one person's
	 * chart data. A person tab is the wheel's `show`, so the wheel and the tab follow each other.
	 */
	let {
		a,
		b,
		labels,
		cross,
		signA,
		signB,
		show = $bindable()
	}: {
		a: Chart;
		b: Chart;
		labels: PairLabels;
		cross: CrossAspect[];
		signA: number;
		signB: number;
		show: 'a' | 'b';
	} = $props();

	const m = $derived(i18n.m);
	const id = $props.id();
	let view = $state<'cross' | 'person'>('cross');
	const current = $derived(view === 'cross' ? 'cross' : show);
	const tabs = $derived([
		{ key: 'cross' as const },
		{ key: 'a' as const, sign: signA, label: labels.a },
		{ key: 'b' as const, sign: signB, label: labels.b }
	]);

	/**
	 * A person's table builds the first time it is shown, once per person, as one quick wave of `buildMs` (rows,
	 * their aspect cells and the elements together): switching back (even before the build ended) shows it complete
	 * and still, with nothing replayed. Complete at once with reduced motion.
	 */
	const buildMs = TABLE_BUILD_MS;
	// Kept running until the last row's glow has faded, so switching to still never cuts it off.
	const settleMs = quickSettleMs(buildMs);
	const seen = new Set<'a' | 'b'>();
	let animating = $state<'a' | 'b' | null>(null);
	let seenVersion = $state(0);
	const fresh = $derived.by(() => {
		void seenVersion;
		return current !== 'cross' && (current === animating || !seen.has(current));
	});
	let t = $state(Infinity);
	let raf = 0;
	function play(who: 'a' | 'b') {
		cancelAnimationFrame(raf);
		seen.add(who);
		seenVersion++;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			t = Infinity;
			return;
		}
		const start = performance.now();
		animating = who;
		t = 0;
		const step = (now: number) => {
			t = now - start;
			if (t < settleMs) raf = requestAnimationFrame(step);
			else {
				t = Infinity;
				animating = null;
			}
		};
		raf = requestAnimationFrame(step);
	}
	// Before the DOM updates, so a first-time table never shows complete for a frame before it starts building.
	// Depends on `current` (and the charts) only: `seen` is a plain set, read without tracking.
	$effect.pre(() => {
		if (current === 'cross' || seen.has(current)) return;
		const who = current;
		untrack(() => play(who));
		return () => {
			cancelAnimationFrame(raf);
			if (animating === who) {
				animating = null;
				t = Infinity;
			}
		};
	});

	function pick(key: 'cross' | 'a' | 'b') {
		if (key === 'cross') view = 'cross';
		else {
			view = 'person';
			show = key;
		}
	}
	// Arrow keys move between the tabs, as in any tab list.
	function onkey(e: KeyboardEvent) {
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		const keys = tabs.map((t) => t.key);
		const i = keys.indexOf(current);
		const next =
			e.key === 'Home'
				? 0
				: e.key === 'End'
					? keys.length - 1
					: (i + (e.key === 'ArrowRight' ? 1 : -1) + keys.length) % keys.length;
		pick(keys[next]);
		document.getElementById(`${id}-tab-${keys[next]}`)?.focus();
	}
</script>

<div class="tabs" role="tablist" aria-label={m.pair.crossTitle} tabindex="-1" onkeydown={onkey}>
	{#each tabs as tab (tab.key)}
		<button
			class="tab {tab.key}"
			class:on={current === tab.key}
			id="{id}-tab-{tab.key}"
			role="tab"
			aria-selected={current === tab.key}
			aria-controls="{id}-panel"
			tabindex={current === tab.key ? 0 : -1}
			onclick={() => pick(tab.key)}
		>
			{#if tab.key === 'cross'}
				<span class="t">{m.pair.crossTitle}</span><span class="n">{cross.length}</span>
			{:else}
				<span class="sym" aria-hidden="true">{SIGN_GLYPHS[tab.sign!]}</span><span class="t">{tab.label}</span>
			{/if}
		</button>
	{/each}
</div>

<div class="panel" id="{id}-panel" role="tabpanel" aria-labelledby="{id}-tab-{current}">
	{#if current === 'cross'}
		<CrossHalves {cross} {labels} {signA} {signB} />
	{:else}
		{@const c = current === 'a' ? a : b}
		<p class="meta">
			{m.pair.chartDataOf(current === 'a' ? labels.a : labels.b)} · {m.table.counts(
				c.points.length,
				c.aspects.length
			)}
		</p>
		<ChartTable chart={c} t={fresh ? t : Infinity} still={!fresh} {buildMs} />
	{/if}
</div>

<style>
	/* One segmented control: the cross aspects, then the two people in their colours. */
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--line);
	}
	.tabs:focus {
		outline: none;
	}
	.tab {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 0;
		min-height: 2.5rem;
		padding: 0 1rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: transparent;
		font: 500 0.875rem var(--sans);
		color: var(--dim);
	}
	.tab:hover {
		border-color: var(--metal);
		color: var(--ink);
		transform: none;
	}
	.tab:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.tab.cross.on {
		background: color-mix(in srgb, var(--metal) 16%, transparent);
	}
	.tab.a {
		background: color-mix(in srgb, var(--chip-a) 35%, transparent);
	}
	.tab.b {
		background: color-mix(in srgb, var(--chip-b) 35%, transparent);
	}
	.tab.a.on {
		background: var(--chip-a);
	}
	.tab.b.on {
		background: var(--chip-b);
	}
	.tab.on {
		border-color: var(--metal);
		color: var(--ink);
	}
	.t {
		min-width: 0;
		white-space: normal;
		overflow-wrap: anywhere;
	}
	.n {
		font: 500 0.75rem var(--mono);
		color: var(--metal);
	}
	/* Sign glyphs draw high in the symbol fonts (Apple Symbols: about 0.07em above the letters' middle, measured
	   across all twelve signs), so each is nudged down to sit level with the label. */
	.sym {
		font-size: 1.0625rem;
		line-height: 1;
		position: relative;
		top: 0.08em;
	}
	.panel {
		margin-top: 1.5rem;
	}
	.meta {
		margin: 0 0 0.75rem;
		font: 400 0.75rem var(--mono);
		color: var(--dim);
	}
	/* Phones: the aspects tab on its own row, the two people side by side under it. */
	@media (max-width: 40em) {
		/* No rule above the tabs on phones: the tabs are their own edge. */
		.tabs {
			display: grid;
			grid-template-columns: 1fr 1fr;
			padding-top: 0;
			border-top: 0;
		}
		.tab {
			flex-wrap: wrap;
			row-gap: 0;
			padding: 0.25rem 0.375rem;
		}
		.tab.cross {
			grid-column: 1 / -1;
		}
		.panel {
			margin-top: 1.25rem;
		}
	}
	@media (pointer: coarse) {
		.tab {
			min-height: 2.75rem;
			font-size: 0.9375rem;
		}
	}
</style>

<script lang="ts">
	import { formatDegMin } from '$lib/astro/format';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import type { VedicChart, VedicPoint } from './types';

	/** The lagna and the nine grahas: sign, degree, house, nakshatra. Without a birth time it says only what holds all day. */
	let { chart }: { chart: VedicChart } = $props();
	const m = $derived(i18n.m);
	const rows = $derived(chart.lagna ? [chart.lagna, ...chart.grahas] : chart.grahas);
	/** Chinese and Japanese put no space between "about" and the figure. */
	const gap = $derived(i18n.locale === 'zh' || i18n.locale === 'ja' ? '' : ' ');

	/** The familiar name, and the Sanskrit one beside it; Rahu and Ketu are known by their Sanskrit names only. */
	function names(p: VedicPoint): { name: string; beside: string | null } {
		if (p.id === 'lagna') return { name: m.vedic.lagna, beside: m.vedic.lagnaPlain };
		if (p.id === 'rahu' || p.id === 'ketu') return { name: m.vedic.sanskrit[p.id], beside: null };
		return { name: m.bodies[p.id], beside: m.vedic.sanskrit[p.id] };
	}

	/**
	 * "a or b" in the language's own words. Three (a planet crossing two borders in one day) go through the
	 * browser's list format for "a, b or c"; where that is missing, the two-way phrase is nested.
	 */
	function either(items: string[]): string {
		if (items.length === 1) return items[0];
		if (items.length === 2) return m.vedic.table.or(items[0], items[1]);
		try {
			return new Intl.ListFormat(LOCALE_INFO[i18n.locale].intl, { type: 'disjunction' }).format(items);
		} catch {
			return items.slice(1).reduce((a, b) => m.vedic.table.or(a, b));
		}
	}

	const sign = (p: VedicPoint) => either(p.signs.map((s) => m.signs[s]));
	/** One nakshatra with its pada; two or three (no birth time) without one, as the pada is not known then. */
	const nakshatra = (p: VedicPoint) => either(p.nakshatras.map((n) => m.vedic.nakshatras[n]));
	const pada = (p: VedicPoint) => (p.nakshatras.length === 1 && p.pada !== null ? m.vedic.table.pada(p.pada) : null);
</script>

<!-- Without a birth time the degree shows "≈", and a screen reader hears the word ("about 19°21'"). -->
{#snippet degree(p: VedicPoint)}
	{#if chart.timeKnown}{formatDegMin(p.lon)}{:else}<span aria-hidden="true">≈{formatDegMin(p.lon)}</span><span class="sr">{m.vedic.table.approx + gap + formatDegMin(p.lon)}</span>{/if}
{/snippet}

<div class="scroll">
	<table>
		<thead>
			<tr>
				<th>{m.vedic.table.graha}</th>
				<th>{m.vedic.table.sign}</th>
				<th class="d">{m.vedic.table.degree}</th>
				<th class="h">{m.vedic.table.house}</th>
				<th>{m.vedic.table.nakshatra}</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as p (p.id)}
				{@const n = names(p)}
				<tr class:lagna={p.id === 'lagna'}>
					<td class="n">
						<span class="name">{n.name}</span>{#if p.retrograde}<sup>R</sup>{/if}
						{#if n.beside}<span class="beside">({n.beside})</span>{/if}
					</td>
					<!-- On phones the degree moves under the sign (its own cell is hidden there), so the table fits. -->
					<td class="s">{sign(p)}<span class="deg-in">{@render degree(p)}</span></td>
					<td class="d">{@render degree(p)}</td>
					<td class="h">{p.house ?? '-'}</td>
					<td class="k">{nakshatra(p)}{#if pada(p)}{' '}<span class="pada">{pada(p)}</span>{/if}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	/* The Western table's grid: hairline cells, mono figures, the house centred and dimmed. */
	.scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
	@media (max-width: 70em) { .scroll { padding-bottom: 0.875rem; } }
	table { border-collapse: collapse; font-size: 0.8125rem; min-width: 100%; }
	th { padding: 0 0.5625rem 0.5rem; text-align: left; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); white-space: nowrap; }
	td { height: 2.3125rem; padding: 0.375rem 0.5625rem; border: 1px solid var(--line); vertical-align: middle; }
	.n { font-weight: 500; white-space: nowrap; }
	.beside { font-weight: 400; color: var(--dim); }
	sup { color: var(--hard); font: 500 0.5625rem var(--mono); margin-left: 2px; }
	.lagna .name { color: var(--metal); }
	.s { min-width: 6rem; }
	td.d { font: 500 0.8125rem var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
	.h { width: 3.5rem; text-align: center; }
	td.h { font: 400 0.75rem var(--mono); color: var(--dim); }
	.k { min-width: 9rem; }
	.pada { font-size: 0.75rem; color: var(--dim); white-space: nowrap; }
	.deg-in { display: none; }
	.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
	/*
	 * Phones: four columns that fit 375 px. The degree goes under the sign and the pada under the nakshatra, the
	 * Sanskrit name under the familiar one; long names wrap inside their cell instead of widening the table.
	 */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.scroll { padding-bottom: 0; }
		table { width: 100%; }
		th { padding: 0 0.375rem 0.5rem; letter-spacing: 0.08em; white-space: normal; }
		td { padding: 0.375rem; overflow-wrap: break-word; }
		.n { white-space: normal; }
		.s, .k { min-width: 0; }
		.h { width: 2.75rem; }
		.d { display: none; }
		.beside, .deg-in, .pada { display: block; font-size: 0.75rem; line-height: 1.25; }
		.deg-in { margin-top: 0.125rem; font-family: var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
	}
</style>

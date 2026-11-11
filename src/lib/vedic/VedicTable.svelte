<script lang="ts">
	import { formatDegMin } from '$lib/astro/format';
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { GRAHA_GLYPHS } from './glyphs';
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
	/** The lagna is a short word (as the home table's AC), the grahas their glyphs. */
	const glyph = (p: VedicPoint) => (p.id === 'lagna' ? m.vedic.abbr.lagna : GRAHA_GLYPHS[p.id]);
	const pada = (p: VedicPoint) => (p.nakshatras.length === 1 && p.pada !== null ? m.vedic.table.pada(p.pada) : null);
</script>

<!-- Without a birth time the degree shows "≈", and a screen reader hears the word ("about 19°21'"). -->
{#snippet degree(p: VedicPoint)}
	{#if chart.timeKnown}{formatDegMin(p.lon)}{:else}<span aria-hidden="true">≈{formatDegMin(p.lon)}</span><span class="sr">{m.vedic.table.approx + gap + formatDegMin(p.lon)}</span>{/if}
{/snippet}

<!-- An uncertain sign shows the first one's glyph, dimmed; the words beside it name both. -->
{#snippet signGlyph(p: VedicPoint)}
	<span class="sym {elementOf(p.signs[0])}" class:unsure={p.signs.length > 1} aria-hidden="true">{SIGN_GLYPHS[p.signs[0]]}</span>
{/snippet}

<!-- The home table's grid: a glyph box, the name, the sign, the degree, a house box, then the nakshatra apart. -->
<div class="scroll">
	<table class:untimed={!chart.timeKnown}>
		<thead>
			<tr>
				<th class="g"></th>
				<th class="n">{m.vedic.table.graha}</th>
				<th class="s"></th>
				<th class="sn">{m.vedic.table.sign}</th>
				<th class="d">{m.vedic.table.degree}</th>
				<th class="h">{m.vedic.table.house}</th>
				<th class="spacer"></th>
				<th class="k">{m.vedic.table.nakshatra}</th>
				<th class="p"></th>
			</tr>
		</thead>
		<tbody>
			{#each rows as p, i (p.id)}
				{@const n = names(p)}
				<tr class:lagna={p.id === 'lagna'} class:first={i === 0}>
					<td class="g" class:sym={p.id !== 'lagna'} class:txt={p.id === 'lagna'} aria-hidden="true">{glyph(p)}</td>
					<td class="n">
						<span class="name">{n.name}</span>{#if p.retrograde}<sup>R</sup>{/if}{#if n.beside}<span class="beside">{n.beside}</span>{/if}
					</td>
					<td class="s">{@render signGlyph(p)}</td>
					<!-- On phones the glyph moves before the sign and the degree under it (their own cells are hidden there). -->
					<td class="sn"><span class="sg-in">{@render signGlyph(p)}</span>{sign(p)}<span class="deg-in">{@render degree(p)}</span></td>
					<td class="d">{@render degree(p)}</td>
					<td class="h">{p.house ?? '-'}</td>
					<td class="spacer"></td>
					<td class="k">{nakshatra(p)}{#if pada(p)}<span class="pada-in">{pada(p)}</span>{/if}</td>
					<td class="p">{pada(p) ?? ''}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	/* The home table's language: natural width, hairline boxes for glyph and house, mono figures. */
	.scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
	@media (max-width: 70em) { .scroll { padding-bottom: 0.875rem; } }
	table { border-collapse: separate; border-spacing: 0; font-size: 0.8125rem; width: auto; }
	/* The elements grid's small headers. Each starts where its column's text starts, and the fixed columns keep
	   their width. */
	th { font: 500 0.6875rem var(--mono); color: var(--dim); padding: 0 0 0.3125rem; text-align: left; white-space: nowrap; }
	th.n, th.k { padding-left: 0.5625rem; }
	th.h { text-align: center; }
	td { height: 2.3125rem; padding: 0; vertical-align: middle; }
	.g { width: 2.25rem; min-width: 2.25rem; text-align: center; }
	td.g { font-size: 1.1875rem; border: 1px solid var(--line); border-top-width: 0; position: sticky; left: 0; background: var(--bg); z-index: 2; }
	td.g.txt { font: 600 0.8125rem var(--sans); }
	td.n { min-width: 6rem; padding-left: 0.5625rem; padding-right: 0.75rem; border: 1px solid var(--line); border-left: 0; border-top-width: 0; font-weight: 500; white-space: nowrap; }
	.beside { margin-left: 0.375rem; font-weight: 400; color: var(--dim); }
	sup { color: var(--hard); font: 500 0.5625rem var(--mono); margin-left: 2px; }
	.lagna .name { color: var(--metal); }
	.s { width: 1.875rem; min-width: 1.875rem; text-align: center; }
	td.s { font-size: 1.0625rem; border-bottom: 1px solid var(--line); }
	.unsure { opacity: 0.6; }
	td.sn { padding-right: 0.75rem; border-bottom: 1px solid var(--line); white-space: nowrap; }
	.d { width: 4.125rem; min-width: 4.125rem; }
	.untimed .d { width: 4.75rem; min-width: 4.75rem; }
	td.d { font: 500 0.8125rem var(--mono); font-variant-numeric: tabular-nums; border-bottom: 1px solid var(--line); white-space: nowrap; }
	.h { width: 2.125rem; min-width: 2.125rem; }
	td.h { text-align: center; border: 1px solid var(--line); border-top-width: 0; font: 400 0.75rem var(--mono); color: var(--dim); }
	.spacer { width: 0.625rem; min-width: 0.625rem; padding: 0; }
	td.k { padding: 0 0.75rem 0 0.5625rem; border: 1px solid var(--line); border-top-width: 0; white-space: nowrap; }
	/* The pada is a word and a figure ("pada 2"), so the box is as wide as that needs. */
	.p { min-width: 2.125rem; }
	td.p { padding: 0 0.5625rem; text-align: center; border: 1px solid var(--line); border-left: 0; border-top-width: 0; font: 400 0.75rem var(--mono); color: var(--dim); white-space: nowrap; }
	tr.first td:not(.spacer) { border-top-width: 1px; border-top-style: solid; border-top-color: var(--line); }
	.sg-in, .deg-in, .pada-in { display: none; }
	.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
	/*
	 * Phones: the table fits 375 px. The sign glyph goes before the sign and the degree under it, the Sanskrit
	 * name under the familiar one, the pada under the nakshatra; long names wrap inside their cell.
	 */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.scroll { padding-bottom: 0; }
		table { width: 100%; }
		th { white-space: normal; }
		th.n, th.sn, th.k { padding-left: 0.375rem; }
		td.n, td.sn, td.k { min-width: 0; white-space: normal; overflow-wrap: break-word; padding-top: 0.25rem; padding-bottom: 0.25rem; }
		td.n { padding-left: 0.375rem; padding-right: 0.375rem; }
		td.sn { padding-left: 0.375rem; padding-right: 0.375rem; }
		td.k { padding-left: 0.375rem; padding-right: 0.375rem; }
		/* The spacer goes too (the glyph column needs its width); the house box's right edge borders the nakshatra. */
		.s, .d, .p, .spacer { display: none; }
		td.k { border-left: 0; }
		.beside, .deg-in, .pada-in { display: block; margin-left: 0; font-size: 0.75rem; line-height: 1.25; }
		.beside { font-weight: 400; }
		.pada-in { margin-top: 0.125rem; font-family: var(--mono); color: var(--dim); white-space: nowrap; }
		.sg-in { display: inline; margin-right: 0.3125rem; font-size: 1rem; }
		.deg-in { margin-top: 0.125rem; font-family: var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
	}
</style>

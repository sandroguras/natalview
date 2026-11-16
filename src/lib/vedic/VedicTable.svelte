<script lang="ts">
	import { formatDegMin } from '$lib/astro/format';
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { TABLE_BUILD_MS, quickCssScale, quickRowWindow, rowPhase, type QuickPace } from '$lib/table/tableModel';
	import TipBubble from '$lib/table/TipBubble.svelte';
	import { toggleTipAt, type Tip } from '$lib/table/tip';
	import { easeOut, progress } from '$lib/wheel/timeline';
	import { GRAHA_GLYPHS } from './glyphs';
	import { eitherOf } from './names';
	import { loadVedicTexts, vedicTipTexts, type VedicTexts } from './tips';
	import type { VedicChart, VedicPoint } from './types';

	/**
	 * The lagna and the nine grahas: sign, degree, house, nakshatra. Without a birth time it says only what holds all day.
	 * `t`: ms since the table scrolled into view (below 0: not yet; Infinity: complete). It builds as the home page's
	 * chart data, one quick wave of rows in `buildMs`. `still`: complete, with no entrance at all.
	 */
	let { chart, t = Infinity, still = false, buildMs = TABLE_BUILD_MS }: { chart: VedicChart; t?: number; still?: boolean; buildMs?: number } = $props();
	const m = $derived(i18n.m);
	const rows = $derived(chart.lagna ? [chart.lagna, ...chart.grahas] : chart.grahas);
	const pace = $derived<QuickPace>({ rows: rows.length, ms: buildMs });
	// The CSS entrance effects (row flare) shorten with the build so none outlasts it.
	const k = $derived(quickCssScale(buildMs));
	/** While a row lands its degree spins into place, as on the home table. */
	const liveLon = (i: number, p: VedicPoint) => p.lon - (1 - easeOut(progress(t, quickRowWindow(i, pace)))) * 150;
	const signOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);
	/** Chinese and Japanese put no space between "about" and the figure. */
	const gap = $derived(i18n.locale === 'zh' || i18n.locale === 'ja' ? '' : ' ');

	/** The familiar name, and the Sanskrit one beside it; Rahu and Ketu are known by their Sanskrit names only. */
	function names(p: VedicPoint): { name: string; beside: string | null } {
		if (p.id === 'lagna') return { name: m.vedic.lagna, beside: m.vedic.lagnaPlain };
		if (p.id === 'rahu' || p.id === 'ketu') return { name: m.vedic.sanskrit[p.id], beside: null };
		return { name: m.bodies[p.id], beside: m.vedic.sanskrit[p.id] };
	}

	const either = (items: string[]) => eitherOf(items, m, LOCALE_INFO[i18n.locale].intl);

	const sign = (p: VedicPoint) => either(p.signs.map((s) => m.signs[s]));
	/** One nakshatra with its pada; two or three (no birth time) without one, as the pada is not known then. */
	const nakshatra = (p: VedicPoint) => either(p.nakshatras.map((n) => m.vedic.nakshatras[n]));
	/** The lagna is a short word (as the home table's AC), the grahas their glyphs. */
	const glyph = (p: VedicPoint) => (p.id === 'lagna' ? m.vedic.abbr.lagna : GRAHA_GLYPHS[p.id]);
	const pada = (p: VedicPoint) => (p.nakshatras.length === 1 && p.pada !== null ? m.vedic.table.pada(p.pada) : null);

	// Tooltips on the names: the sign's text (with a line when the planet is strong or weak there), and the house's
	// under it. The Vedic table has its own texts, fetched once the table is on screen.
	let vedicTexts = $state<VedicTexts | null>(null);
	$effect(() => {
		const locale = i18n.locale;
		loadVedicTexts(locale).then((x) => {
			if (i18n.locale === locale) vedicTexts = x;
		});
	});
	let tip = $state<Tip | null>(null);
	/** Counted from the Moon (no birth time), the Moon is always in the 1st: its house text would say nothing. */
	const fromMoon = $derived(chart.houseBase === 'moon');
	const tipTexts = (p: VedicPoint) => (vedicTexts ? vedicTipTexts(vedicTexts, p, fromMoon && p.id === 'moon') : null);

	function showTip(e: MouseEvent, p: VedicPoint, texts: { sign: string | null; house: string | null }) {
		const title = m.table.inSign(names(p).name, sign(p));
		const house = texts.house && p.house !== null ? [{ title: m.table.house(p.house), text: texts.house }] : undefined;
		const note = house && fromMoon ? m.vedic.unknown.chandra : undefined;
		tip = toggleTipAt(tip, { id: p.id, title, text: texts.sign, subs: house, note }, e);
	}
</script>

<!-- Without a birth time the degree shows "≈", and a screen reader hears the word ("about 19°21'"). -->
{#snippet degree(lon: number)}
	{#if chart.timeKnown}{formatDegMin(lon)}{:else}<span aria-hidden="true">≈{formatDegMin(lon)}</span><span class="sr">{m.vedic.table.approx + gap + formatDegMin(lon)}</span>{/if}
{/snippet}

<!-- An uncertain sign shows the first one's glyph, dimmed; the words beside it name both. -->
{#snippet signGlyph(p: VedicPoint)}
	<span class="sym {elementOf(p.signs[0])}" class:unsure={p.signs.length > 1} aria-hidden="true">{SIGN_GLYPHS[p.signs[0]]}</span>
{/snippet}

<!-- While a row lands, the glyph rolls with the spinning degree. -->
{#snippet rollingGlyph(lon: number)}
	<span class="sym {elementOf(signOf(lon))}" aria-hidden="true">{SIGN_GLYPHS[signOf(lon)]}</span>
{/snippet}

<!-- The home table's grid: a glyph box, the name, the sign, the degree, a house box, then the nakshatra apart. -->
<div class="wrap" class:still style="--k: {k}">
<div class="scroll">
	<table class:untimed={!chart.timeKnown}>
		<thead>
			<tr>
				<th class="g" aria-hidden="true"></th>
				<th class="n">{m.vedic.table.graha}</th>
				<th class="s" aria-hidden="true"></th>
				<th class="sn">{m.vedic.table.sign}</th>
				<th class="d">{m.vedic.table.degree}</th>
				<th class="h">{m.vedic.table.house}</th>
				<th class="spacer" aria-hidden="true"></th>
				<th class="k">{m.vedic.table.nakshatra}</th>
				<th class="p" aria-hidden="true"></th>
			</tr>
		</thead>
		<tbody>
			{#each rows as p, i (p.id)}
				{@const n = names(p)}
				{@const phase = rowPhase(i, false, t, pace)}
				{@const live = phase === 'live'}
				{@const lon = live ? liveLon(i, p) : p.lon}
				{@const texts = phase === 'done' ? tipTexts(p) : null}
				<!-- The sign's name, the house, the nakshatra and the pada wait (hidden, keeping their room) until the row lands. -->
				<tr class={phase} class:lit={phase !== 'waiting'} class:lagna={p.id === 'lagna'} class:first={i === 0}>
					<td class="g" class:sym={p.id !== 'lagna'} class:txt={p.id === 'lagna'} aria-hidden="true">{glyph(p)}</td>
					<td class="n">
						{#if texts}
							<button
								class="name"
								aria-expanded={tip?.id === p.id}
								aria-describedby={tip?.id === p.id ? 'placement-tip' : undefined}
								onclick={(e) => showTip(e, p, texts)}
							>{n.name}</button>
						{:else}
							<span class="name">{n.name}</span>
						{/if}{#if p.retrograde}<sup><span aria-hidden="true">R</span><span class="sr">{m.table.retrograde}</span></sup>{/if}{#if n.beside}<span class="beside">{n.beside}</span>{/if}
					</td>
					<td class="s">{#if live}{@render rollingGlyph(lon)}{:else}{@render signGlyph(p)}{/if}</td>
					<!-- On phones the glyph moves before the sign and the degree under it (their own cells are hidden there). -->
					<td class="sn"><span class="sg-in">{#if live}{@render rollingGlyph(lon)}{:else}{@render signGlyph(p)}{/if}</span><span class="later">{sign(p)}</span><span class="deg-in">{@render degree(lon)}</span></td>
					<td class="d">{@render degree(lon)}</td>
					<td class="h"><span class="later">{p.house ?? '-'}</span></td>
					<td class="spacer"></td>
					<td class="k"><span class="later">{nakshatra(p)}{#if pada(p)}<span class="pada-in">{pada(p)}</span>{/if}</span></td>
					<td class="p"><span class="later">{pada(p) ?? ''}</span></td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
<p class="hint">{m.vedic.table.hint}</p>
<TipBubble bind:tip openers="button.name" />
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
	/* As the home table's names: a dotted underline says there is more to read. */
	button.name { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline dotted var(--faint); text-underline-offset: 0.25rem; }
	button.name:hover, button.name[aria-expanded='true'] { color: var(--metal); }
	button.name:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	/* Touch: the name's tap area grows past the word (padding taken back by the margin, so nothing moves) to 44px. */
	@media (pointer: coarse) { button.name { padding: 0.75rem 0.5rem; margin: -0.75rem -0.5rem; } }
	.hint { font-size: 0.75rem; color: var(--faint); margin: 0.75rem 0 0; }
	@media (max-width: 70em) { .hint { margin-top: 0; } }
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
	/*
	 * The home table's build: rows materialise one by one, top to bottom, out of a soft blur, with a brief flare of
	 * laser light; --k shortens every effect for the quick build. The cells left of the spacer flare, each a beat
	 * after the one before.
	 */
	tr.waiting > td { opacity: 0; }
	.waiting .later, .live .later { visibility: hidden; }
	tr.lit > td { animation: row-in calc(0.7s * var(--k)) cubic-bezier(0.22, 1, 0.36, 1) both; }
	tr.lit > td.g, tr.lit > td.n, tr.lit > td.s, tr.lit > td.sn, tr.lit > td.d, tr.lit > td.h {
		animation: row-in calc(0.7s * var(--k)) cubic-bezier(0.22, 1, 0.36, 1) both, flare calc(1.3s * var(--k)) ease-out;
	}
	tr.lit > td:nth-child(2) { animation-delay: calc(40ms * var(--k)); }
	tr.lit > td:nth-child(3) { animation-delay: calc(80ms * var(--k)); }
	tr.lit > td:nth-child(4) { animation-delay: calc(120ms * var(--k)); }
	tr.lit > td:nth-child(5) { animation-delay: calc(160ms * var(--k)); }
	tr.lit > td:nth-child(6) { animation-delay: calc(200ms * var(--k)); }
	@keyframes row-in {
		from { opacity: 0; filter: blur(0.25rem); transform: translateY(-0.375rem); }
		to { opacity: 1; filter: none; transform: none; }
	}
	@keyframes flare {
		0% { background-color: color-mix(in srgb, var(--laser) 38%, transparent); box-shadow: inset 0 0 1rem color-mix(in srgb, var(--laser) 55%, transparent); text-shadow: 0 0 0.625rem var(--laser); }
		100% { box-shadow: inset 0 0 0 transparent; text-shadow: none; }
	}
	tr.live .d, tr.live .deg-in { color: var(--metal); }
	.still tr.lit > td { animation: none; }
	.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
	/*
	 * Phones: the table fits 375 px. The sign glyph goes before the sign and the degree under it, the Sanskrit
	 * name under the familiar one, the pada under the nakshatra; long names wrap inside their cell.
	 */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.scroll { padding-bottom: 0; }
		.hint { margin-top: 0.75rem; }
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
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>

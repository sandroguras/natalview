<script lang="ts">
	import { formatDegMin } from '$lib/astro/format';
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Chart } from '$lib/astro/types';
	import { placementText } from '$lib/content/placements';
	import { aspectText, houseText, loadMeanings, type MeaningTexts } from '$lib/content/meanings';
	import { easeOut, progress } from '$lib/wheel/timeline';
	import ElementsGrid from './ElementsGrid.svelte';
	import { buildTableModel, quickCellAt, quickCssScale, rowPhase, rowWindow, type AspectCell, type QuickPace, type TableRow } from './tableModel';

	/**
	 * `t`: ms since the table scrolled into view (Infinity: complete). The whole table builds in `buildMs` as one
	 * wave: rows top to bottom, each row's aspect cells with it, the elements as rows land.
	 * `still`: shown complete with no entrance animations (a table seen before, shown again).
	 */
	let { chart, t, still = false, buildMs }: { chart: Chart; t: number; still?: boolean; buildMs: number } = $props();
	const pace = $derived<QuickPace>({ rows: chart.points.length, ms: buildMs });
	// The CSS entrance effects (row flare, cell spark, glyph pop) shorten with the build so none outlasts it.
	const k = $derived(quickCssScale(buildMs));

	const m = $derived(i18n.m);
	const rows = $derived(buildTableModel(chart, m.bodies));
	const isAngle = (id: string) => id === 'asc' || id === 'mc';
	// House and aspect meanings come in their own file, fetched once a table is on screen.
	let meanings = $state<MeaningTexts | null>(null);
	$effect(() => {
		const locale = i18n.locale;
		loadMeanings(locale).then((x) => {
			if (i18n.locale === locale) meanings = x;
		});
	});

	// A speech-bubble tooltip next to the planet's name or the aspect, instead of a row that splits the table.
	interface Tip {
		id: string;
		title: string;
		/** Small line under the title (the aspect, its orb and whether it's applying). */
		kicker?: string;
		text: string | null;
		/** A second part under a line: the house text under the sign text. */
		sub?: { title: string; text: string };
		/** Small print at the end: what the aspect itself is. */
		note?: string;
		x: number;
		y: number;
		/** Where the bubble's pointer sits, from the bubble's left edge, so it points at what was tapped. */
		ax: number;
		above: boolean;
	}
	let tip = $state<Tip | null>(null);
	let bubble = $state<HTMLElement | null>(null);

	function showTip(e: MouseEvent, t: Omit<Tip, 'x' | 'y' | 'ax' | 'above'>) {
		if (tip?.id === t.id) {
			tip = null;
			return;
		}
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const above = r.bottom + (t.sub || t.note ? 300 : 180) > window.innerHeight;
		// Kept on screen: an aspect cell near the right edge would push the bubble off it.
		const width = Math.min(18 * 16, window.innerWidth - 32);
		const x = Math.max(8, Math.min(r.left, window.innerWidth - 8 - width));
		const ax = Math.max(12, Math.min(r.left + Math.min(r.width / 2, 26) - 6 - x, width - 24));
		tip = { ...t, x, y: above ? r.top - 10 : r.bottom + 10, ax, above };
	}

	function placementTip(r: TableRow, text: string | null) {
		const house = meanings ? houseText(meanings, r.id, r.house) : null;
		return {
			id: r.id,
			title: m.table.inSign(r.name, m.signs[r.sign]),
			text,
			sub: house && r.house !== null ? { title: m.table.house(r.house), text: house } : undefined
		};
	}

	function aspectTip(r: TableRow, j: number, c: Extract<AspectCell, { kind: 'aspect' }>) {
		const other = rows[j];
		const texts = meanings ? aspectText(meanings, other.id, r.id, c.type) : null;
		return {
			id: `${other.id}|${r.id}`,
			title: `${other.name} ${ASPECT_GLYPHS[c.type]} ${r.name}`,
			kicker: m.table.aspectTitle(m.aspects[c.type], c.orb.toFixed(1), c.applying),
			text: texts?.pair ?? null,
			note: texts?.type
		};
	}
	/**
	 * Moves the tooltip to <body>. Inside the table it would be positioned against any ancestor with a transform
	 * (the section's entrance animation leaves one), which pushed it far below the clicked name.
	 */
	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return { destroy: () => node.remove() };
	}

	function closeTip(e?: Event) {
		if (!tip) return;
		if (e && e.type === 'click' && bubble?.contains(e.target as Node)) return;
		if (e && e.type === 'click' && (e.target as HTMLElement).closest?.('button.name, button.mark')) return;
		tip = null;
	}

	// A row's aspect cells pop while that row lands.
	const cellOn = (i: number) => t === Infinity || t > quickCellAt(i, pace);

	function liveLon(i: number): number {
		const p = chart.points[i];
		if (t === Infinity) return p.lon;
		const pe = easeOut(progress(t, rowWindow(i, isAngle(p.id), pace)));
		return p.lon - (1 - pe) * 150;
	}
	const signOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);
</script>

<svelte:window onclick={closeTip} onscroll={() => closeTip()} onresize={() => closeTip()} onkeydown={(e) => e.key === 'Escape' && closeTip()} />

<div class="wrap" class:still style="--k: {k}">
	<!-- Only the positions and aspects scroll sideways, so the scroll bar runs right under them; the elements
	     grid sits below, outside the scroller. -->
	<div class="scroll">
	<table class="grid">
		<tbody>
			{#each rows as r, i (r.id)}
				{@const phase = rowPhase(i, isAngle(r.id), t, pace)}
				{@const lon = phase === 'done' ? chart.points[i].lon : liveLon(i)}
				{@const text = placementText(i18n.texts, r.id, r.sign)}
				<tr class={phase} class:lit={phase !== 'waiting'} class:first={i === 0}>
					<td class="g" class:sym={!BODY_GLYPHS[r.id].isText} class:txt={BODY_GLYPHS[r.id].isText}>{BODY_GLYPHS[r.id].glyph}</td>
					<td class="n">
						{#if (text || (meanings && houseText(meanings, r.id, r.house))) && phase === 'done'}
							<button
								class="name"
								aria-expanded={tip?.id === r.id}
								aria-describedby={tip?.id === r.id ? 'placement-tip' : undefined}
								onclick={(e) => showTip(e, placementTip(r, text))}
							>{r.name}</button>
						{:else}
							<span class="name">{r.name}</span>
						{/if}
						{#if r.retrograde}<sup><span aria-hidden="true">R</span><span class="sr">{m.table.retrograde}</span></sup>{/if}
					</td>
					<td class="s sym {elementOf(signOf(lon))}">{phase === 'waiting' ? '' : SIGN_GLYPHS[signOf(lon)]}</td>
					<td class="d">{phase === 'waiting' ? '—' : formatDegMin(lon)}</td>
					<td class="h">{phase === 'done' ? (r.house ?? '') : ''}</td>
					<td class="spacer"></td>
					{#each r.cells as c, j}
						{#if c.kind === 'diagonal'}
							<td class="a diag" class:first-col={j === 0} class:sym={!BODY_GLYPHS[r.id].isText} class:txt={BODY_GLYPHS[r.id].isText}>{BODY_GLYPHS[r.id].glyph}</td>
						{:else if c.kind === 'aspect'}
							{@const label = `${rows[j].name} ${m.aspects[c.type]} ${r.name}: ${m.table.aspectTitle(m.aspects[c.type], c.orb.toFixed(1), c.applying)}`}
							<td class="a {ASPECT_TONE[c.type]}" class:first-col={j === 0} class:tight={c.tight} class:wide={c.wide} class:on={cellOn(i)}>
								{#if meanings && phase === 'done'}
									<button
										class="mark"
										aria-label={label}
										aria-expanded={tip?.id === `${rows[j].id}|${r.id}`}
										aria-describedby={tip?.id === `${rows[j].id}|${r.id}` ? 'placement-tip' : undefined}
										onclick={(e) => showTip(e, aspectTip(r, j, c))}
									><span class="ag sym" aria-hidden="true">{ASPECT_GLYPHS[c.type]}</span><span class="orb" aria-hidden="true">{Math.round(c.orb)}<br />{c.applying ? m.table.applyingShort : m.table.separatingShort}</span></button>
								{:else}
									<span class="mark" title={label}><span class="ag sym">{ASPECT_GLYPHS[c.type]}</span><span class="orb">{Math.round(c.orb)}<br />{c.applying ? m.table.applyingShort : m.table.separatingShort}</span></span>
								{/if}
							</td>
						{:else}
							<td class="a empty" class:first-col={j === 0}></td>
						{/if}
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
	</div>
	<!-- Right under the planets, whose names it is about; the elements grid below has nothing to tap. -->
	<p class="hint">{m.table.hint}</p>
	<ElementsGrid {chart} {t} {pace} />
	{#if tip}
		<div class="tip" class:above={tip.above} id="placement-tip" role="tooltip" use:portal bind:this={bubble} style="left: {tip.x}px; top: {tip.y}px; --ax: {tip.ax}px">
			<b>{tip.title}</b>
			{#if tip.kicker}<small class="kicker">{tip.kicker}</small>{/if}
			{#if tip.text}<p>{tip.text}</p>{/if}
			{#if tip.sub}
				<b class="sub">{tip.sub.title}</b>
				<p>{tip.sub.text}</p>
			{/if}
			{#if tip.note}<p class="note">{tip.note}</p>{/if}
		</div>
	{/if}
</div>

<style>
	.wrap { position: relative; }
	.scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
	/* Where the table scrolls sideways, room under its last row for the scroll bar (phones draw it over the
	   content otherwise). */
	@media (max-width: 70em) { .scroll { padding-bottom: 0.875rem; } }
	.hint { font-size: 0.75rem; color: var(--faint); margin: 0.75rem 0 0; }
	@media (max-width: 70em) { .hint { margin-top: 0; } }
	.grid { border-collapse: separate; border-spacing: 0; font-size: 0.8125rem; }
	td { height: 2.3125rem; padding: 0; }
	.g { width: 2.25rem; min-width: 2.25rem; text-align: center; font-size: 1.1875rem; border: 1px solid var(--line); border-top-width: 0; position: sticky; left: 0; background: var(--bg); z-index: 2; }
	.g.txt, .diag.txt { font: 600 0.8125rem var(--sans); }
	.n { width: 6rem; min-width: 6rem; padding-left: 0.5625rem; border: 1px solid var(--line); border-left: 0; border-top-width: 0; font-weight: 500; white-space: nowrap; }
	.name { font: inherit; color: inherit; background: none; border: 0; padding: 0; }
	button.name { cursor: pointer; text-decoration: underline dotted var(--faint); text-underline-offset: 0.25rem; }
	button.name:hover { color: var(--metal); }
	sup { color: var(--hard); font: 500 0.5625rem var(--mono); margin-left: 2px; }
	.s { width: 1.875rem; min-width: 1.875rem; text-align: center; font-size: 1.0625rem; border-bottom: 1px solid var(--line); }
	.d { width: 4.125rem; min-width: 4.125rem; font: 500 0.8125rem var(--mono); border-bottom: 1px solid var(--line); font-variant-numeric: tabular-nums; white-space: nowrap; }
	.h { width: 2.125rem; min-width: 2.125rem; text-align: center; border: 1px solid var(--line); border-top-width: 0; font: 400 0.75rem var(--mono); color: var(--dim); }
	tr.first .g, tr.first .n, tr.first .s, tr.first .d, tr.first .h, tr.first .a { border-top-width: 1px; border-top-style: solid; border-top-color: var(--line); }
	.spacer { width: 0.625rem; min-width: 0.625rem; }
	/* Rows materialise one by one, top to bottom: out of a soft blur, with a brief flare of laser light. */
	tr.waiting > td { opacity: 0; }
	/* --k shortens every effect for a quick build (1 on the single chart). */
	tr.lit > td { animation: row-in calc(0.7s * var(--k)) cubic-bezier(0.22, 1, 0.36, 1) both; }
	tr.lit > td.g, tr.lit > td.n, tr.lit > td.s, tr.lit > td.d, tr.lit > td.h {
		animation: row-in calc(0.7s * var(--k)) cubic-bezier(0.22, 1, 0.36, 1) both, flare calc(1.3s * var(--k)) ease-out;
	}
	tr.lit > td:nth-child(2) { animation-delay: calc(40ms * var(--k)); }
	tr.lit > td:nth-child(3) { animation-delay: calc(80ms * var(--k)); }
	tr.lit > td:nth-child(4) { animation-delay: calc(120ms * var(--k)); }
	tr.lit > td:nth-child(5) { animation-delay: calc(160ms * var(--k)); }
	@keyframes row-in {
		from { opacity: 0; filter: blur(0.25rem); transform: translateY(-0.375rem); }
		to { opacity: 1; filter: none; transform: none; }
	}
	@keyframes flare {
		0% { background-color: color-mix(in srgb, var(--laser) 38%, transparent); box-shadow: inset 0 0 1rem color-mix(in srgb, var(--laser) 55%, transparent); text-shadow: 0 0 0.625rem var(--laser); }
		100% { box-shadow: inset 0 0 0 transparent; text-shadow: none; }
	}
	tr.live .d { color: var(--metal); }
	.a { width: 2.4375rem; min-width: 2.4375rem; position: relative; border: 1px solid var(--line); border-left-width: 0; border-top-width: 0; }
	.a.first-col { border-left-width: 1px; }
	.a.empty { border-color: color-mix(in srgb, var(--line) 45%, transparent); }
	.diag { text-align: center; font-size: 1.1875rem; background: var(--panel); color: var(--metal); }
	.mark { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr auto; align-items: center; padding: 0 0.25rem; opacity: 0; transform: scale(0.55); transition: opacity calc(0.28s * var(--k)), transform calc(0.38s * var(--k)) cubic-bezier(0.3, 1.6, 0.5, 1); }
	.a.on .mark { opacity: 1; transform: none; }
	.a.on:not(.empty):not(.diag) { animation: spark calc(0.9s * var(--k)) ease-out; }
	.still tr.lit > td, .still .a.on:not(.empty):not(.diag), .still :global(.gl) { animation: none; }
	.still .mark { transition: none; }
	@keyframes spark {
		0% { background-color: color-mix(in srgb, currentColor 45%, transparent); box-shadow: 0 0 0.875rem color-mix(in srgb, currentColor 60%, transparent); }
		100% { box-shadow: 0 0 0 transparent; }
	}
	.a.wide.on .mark { opacity: 0.6; }
	.ag { font-size: 1.0625rem; text-align: center; }
	.orb { font: 500 0.5625rem/1.05 var(--mono); color: var(--dim); text-align: right; }
	.a.tight.on { outline: 2px solid currentColor; outline-offset: -2px; }
	.tip { position: fixed; z-index: 40; width: min(18rem, calc(100vw - 2rem)); padding: 0.75rem 0.875rem 0.8125rem; background: var(--panel); color: var(--ink); border: 1px solid color-mix(in srgb, var(--metal) 55%, var(--line)); border-radius: 0.75rem; box-shadow: 0 1rem 2.5rem color-mix(in srgb, var(--bg) 85%, transparent), 0 0 1.25rem color-mix(in srgb, var(--metal) 14%, transparent); animation: tip-in 0.18s cubic-bezier(0.22, 1, 0.36, 1) both; }
	.tip.above { transform: translateY(-100%); animation-name: tip-in-above; }
	.tip::before { content: ''; position: absolute; left: var(--ax, 1.25rem); width: 0.75rem; height: 0.75rem; background: var(--panel); border: 1px solid color-mix(in srgb, var(--metal) 55%, var(--line)); transform: rotate(45deg); }
	.tip:not(.above)::before { top: -0.4375rem; border-right: 0; border-bottom: 0; }
	.tip.above::before { bottom: -0.4375rem; border-left: 0; border-top: 0; }
	.tip b { display: block; font: 400 1.125rem/1.2 var(--serif); color: var(--metal); margin-bottom: 0.25rem; }
	.tip p { margin: 0; font-size: 0.8125rem; line-height: 1.45; color: var(--dim); }
	.tip .kicker { display: block; font: 500 0.6875rem/1.3 var(--mono); color: var(--faint); margin: -0.125rem 0 0.375rem; }
	.tip b.sub { font-size: 1rem; margin: 0.625rem 0 0.25rem; padding-top: 0.625rem; border-top: 1px solid var(--line); }
	.tip .note { margin-top: 0.5rem; font-size: 0.75rem; color: var(--faint); }
	button.mark { font: inherit; color: inherit; background: none; border: 0; width: 100%; cursor: pointer; }
	button.mark:hover, button.mark[aria-expanded='true'] { background: color-mix(in srgb, currentColor 14%, transparent); }
	button.mark:focus-visible { outline: 2px solid var(--metal); outline-offset: -2px; }
	@keyframes tip-in { from { opacity: 0; transform: translateY(-0.25rem) scale(0.97); } to { opacity: 1; transform: none; } }
	@keyframes tip-in-above { from { opacity: 0; transform: translateY(calc(-100% + 0.25rem)) scale(0.97); } to { opacity: 1; transform: translateY(-100%); } }
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>

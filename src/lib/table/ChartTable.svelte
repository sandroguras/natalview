<script lang="ts">
	import { formatDegMin } from '$lib/astro/format';
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import type { Chart } from '$lib/astro/types';
	import { placementText } from '$lib/content/placements';
	import { aspectWindow, easeOut, pointWindow, progress } from '$lib/wheel/timeline';
	import ElementsGrid from './ElementsGrid.svelte';
	import { buildTableModel, rowPhase } from './tableModel';

	let { chart, t }: { chart: Chart; t: number } = $props();

	const rows = $derived(buildTableModel(chart));
	const isAngle = (id: string) => id === 'asc' || id === 'mc';
	let open = $state<string | null>(null);

	// Aspect cells pop in one after another, starting with the first aspect line on the wheel.
	const cellOrder = $derived.by(() => {
		const order = new Map<string, number>();
		let k = 0;
		rows.forEach((r, i) => r.cells.forEach((c, j) => c.kind === 'aspect' && order.set(`${i}-${j}`, k++)));
		return { order, count: k };
	});
	const cellsStart = $derived(aspectWindow(0, chart.aspects.length, chart.points.length).start);
	const cellOn = (i: number, j: number) => {
		if (t === Infinity) return true;
		const k = cellOrder.order.get(`${i}-${j}`) ?? 0;
		return t > cellsStart + k * (1000 / Math.max(1, cellOrder.count));
	};

	function liveLon(i: number): number {
		const p = chart.points[i];
		if (t === Infinity) return p.lon;
		const pe = easeOut(progress(t, pointWindow(i, isAngle(p.id))));
		return p.lon - (1 - pe) * 150;
	}
	const signOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);
</script>

<div class="wrap">
	<table class="grid">
		<tbody>
			{#each rows as r, i (r.id)}
				{@const phase = rowPhase(i, isAngle(r.id), t)}
				{@const lon = phase === 'done' ? chart.points[i].lon : liveLon(i)}
				{@const text = placementText(r.id, r.sign)}
				<tr class={phase} class:lit={phase !== 'waiting'} class:first={i === 0}>
					<td class="g" class:sym={!BODY_GLYPHS[r.id].isText} class:txt={BODY_GLYPHS[r.id].isText}>{BODY_GLYPHS[r.id].glyph}</td>
					<td class="n">
						{#if text && phase === 'done'}
							<button class="name" aria-expanded={open === r.id} onclick={() => (open = open === r.id ? null : r.id)}>{r.name}</button>
						{:else}
							<span class="name">{r.name}</span>
						{/if}
						{#if r.retrograde}<sup>R</sup>{/if}
					</td>
					<td class="s sym {elementOf(signOf(lon))}">{phase === 'waiting' ? '' : SIGN_GLYPHS[signOf(lon)]}</td>
					<td class="d">{phase === 'waiting' ? '—' : formatDegMin(lon)}</td>
					<td class="h">{phase === 'done' ? (r.house ?? '') : ''}</td>
					<td class="spacer"></td>
					{#each r.cells as c, j}
						{#if c.kind === 'diagonal'}
							<td class="a diag" class:first-col={j === 0} class:sym={!BODY_GLYPHS[r.id].isText} class:txt={BODY_GLYPHS[r.id].isText}>{BODY_GLYPHS[r.id].glyph}</td>
						{:else if c.kind === 'aspect'}
							<td class="a {ASPECT_TONE[c.type]}" class:first-col={j === 0} class:tight={c.tight} class:wide={c.wide} class:on={cellOn(i, j)} title="{c.type}, orb {c.orb.toFixed(1)}°, {c.applying ? 'applying' : 'separating'}">
								<span class="mark"><span class="ag sym">{ASPECT_GLYPHS[c.type]}</span><span class="orb">{Math.round(c.orb)}<br />{c.applying ? 'a' : 's'}</span></span>
							</td>
						{:else}
							<td class="a empty" class:first-col={j === 0}></td>
						{/if}
					{/each}
				</tr>
				{#if open === r.id && text}
					<tr class="detail"><td colspan="5">{text}</td></tr>
				{/if}
			{/each}
		</tbody>
	</table>
	<ElementsGrid {chart} {t} />
</div>

<style>
	.wrap { position: relative; overflow-x: auto; -webkit-overflow-scrolling: touch; }
	.grid { border-collapse: separate; border-spacing: 0; font-size: 0.8125rem; }
	td { height: 2.3125rem; padding: 0; }
	.g { width: 2.25rem; min-width: 2.25rem; text-align: center; font-size: 1.1875rem; border: 1px solid var(--line); border-top-width: 0; position: sticky; left: 0; background: var(--bg); z-index: 2; }
	.g.txt, .diag.txt { font: 600 0.8125rem 'Instrument Sans', sans-serif; }
	.n { width: 6rem; min-width: 6rem; padding-left: 0.5625rem; border: 1px solid var(--line); border-left: 0; border-top-width: 0; font-weight: 500; white-space: nowrap; }
	.name { font: inherit; color: inherit; background: none; border: 0; padding: 0; }
	button.name { cursor: pointer; text-decoration: underline dotted var(--faint); text-underline-offset: 0.25rem; }
	button.name:hover { color: var(--metal); }
	sup { color: var(--hard); font: 500 0.5625rem 'IBM Plex Mono', monospace; margin-left: 2px; }
	.s { width: 1.875rem; min-width: 1.875rem; text-align: center; font-size: 1.0625rem; border-bottom: 1px solid var(--line); }
	.d { width: 4.125rem; min-width: 4.125rem; font: 500 0.8125rem 'IBM Plex Mono', monospace; border-bottom: 1px solid var(--line); font-variant-numeric: tabular-nums; white-space: nowrap; }
	.h { width: 2.125rem; min-width: 2.125rem; text-align: center; border: 1px solid var(--line); border-top-width: 0; font: 400 0.75rem 'IBM Plex Mono', monospace; color: var(--dim); }
	tr.first .g, tr.first .n, tr.first .s, tr.first .d, tr.first .h, tr.first .a { border-top-width: 1px; border-top-style: solid; border-top-color: var(--line); }
	.spacer { width: 0.625rem; min-width: 0.625rem; }
	/* Rows materialise one by one, top to bottom: out of a soft blur, with a brief flare of laser light. */
	tr.waiting > td { opacity: 0; }
	tr.lit > td { animation: row-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
	tr.lit > td.g, tr.lit > td.n, tr.lit > td.s, tr.lit > td.d, tr.lit > td.h {
		animation: row-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both, flare 1.3s ease-out;
	}
	tr.lit > td:nth-child(2) { animation-delay: 40ms; }
	tr.lit > td:nth-child(3) { animation-delay: 80ms; }
	tr.lit > td:nth-child(4) { animation-delay: 120ms; }
	tr.lit > td:nth-child(5) { animation-delay: 160ms; }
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
	.mark { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr auto; align-items: center; padding: 0 0.25rem; opacity: 0; transform: scale(0.55); transition: opacity 0.28s, transform 0.38s cubic-bezier(0.3, 1.6, 0.5, 1); }
	.a.on .mark { opacity: 1; transform: none; }
	.a.on:not(.empty):not(.diag) { animation: spark 0.9s ease-out; }
	@keyframes spark {
		0% { background-color: color-mix(in srgb, currentColor 45%, transparent); box-shadow: 0 0 0.875rem color-mix(in srgb, currentColor 60%, transparent); }
		100% { box-shadow: 0 0 0 transparent; }
	}
	.a.wide.on .mark { opacity: 0.6; }
	.ag { font-size: 1.0625rem; text-align: center; }
	.orb { font: 500 0.5625rem/1.05 'IBM Plex Mono', monospace; color: var(--dim); text-align: right; }
	.a.tight.on { outline: 2px solid currentColor; outline-offset: -2px; }
	.detail td { padding: 0.5rem 0.625rem 0.75rem 2.875rem; color: var(--dim); font-size: 0.8125rem; max-width: 16.375rem; border-left: 1px solid var(--line); border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); background: var(--panel); }
</style>

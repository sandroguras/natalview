<script lang="ts">
	import { formatDegMin } from '$lib/astro/format';
	import { BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import PairChip from '$lib/result/PairChip.svelte';

	/** One person's positions, compact enough for two side by side on a phone: glyph, sign and degree, house. */
	let { chart, who, sign, label }: { chart: Chart; who: 'a' | 'b'; sign: number; label: string } = $props();

	const m = $derived(i18n.m);
</script>

<table class="pos">
	<caption><PairChip {who} {sign} {label} /></caption>
	<tbody>
		{#each chart.points as p (p.id)}
			<tr>
				<th scope="row" class="g" class:sym={!BODY_GLYPHS[p.id].isText} class:txt={BODY_GLYPHS[p.id].isText} title={m.bodies[p.id]}>
					<span aria-hidden="true">{BODY_GLYPHS[p.id].glyph}</span><span class="sr">{m.bodies[p.id]}</span>
				</th>
				<td class="s"><span class="sym {elementOf(p.sign)}" aria-hidden="true">{SIGN_GLYPHS[p.sign]}</span><span class="sr">{m.signs[p.sign]}</span> {formatDegMin(p.lon)}{#if p.retrograde}<sup>R</sup>{/if}</td>
				<td class="h">{p.house ?? ''}</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	.pos { border-collapse: collapse; font-size: 0.8125rem; }
	caption { text-align: left; padding-bottom: 0.5rem; }
	caption :global(.chip) { max-width: 100%; }
	.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
	th, td { height: 1.875rem; padding: 0 0.375rem; border-top: 1px solid var(--line); vertical-align: middle; }
	tbody tr:last-child > * { border-bottom: 1px solid var(--line); }
	.g { width: 1.75rem; padding-left: 0; text-align: center; font-size: 1.0625rem; font-weight: 400; color: var(--metal); }
	.g.txt { font: 600 0.6875rem var(--sans); }
	.s { font: 500 0.8125rem var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
	.s .sym { display: inline-block; width: 1.125rem; text-align: center; font-size: 1rem; font-weight: 400; }
	sup { color: var(--hard); font: 500 0.5625rem var(--mono); margin-left: 2px; }
	.h { width: 1.75rem; padding-right: 0; text-align: right; font: 400 0.75rem var(--mono); color: var(--dim); }
	@media (max-width: 30em) {
		.pos { font-size: 0.75rem; }
		th, td { height: 1.625rem; padding: 0 0.25rem; }
		.s { font-size: 0.75rem; }
		.s .sym { width: 1rem; font-size: 0.9375rem; }
	}
</style>

<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { BODY_GLYPHS, elementOf, modeOf } from '$lib/astro/glyphs';
	import type { Chart, Element, Mode } from '$lib/astro/types';
	import { rowPhase } from './tableModel';

	let { chart, t }: { chart: Chart; t: number } = $props();

	const m = $derived(i18n.m);
	const ROWS = $derived((['fire', 'air', 'earth', 'water'] as Element[]).map((e) => [e, m.table.elements[e]] as const));
	const COLS = $derived((['cardinal', 'fixed', 'mutable'] as Mode[]).map((k) => [k, m.table.modes[k]] as const));

	const landed = $derived(chart.points.filter((p, i) => rowPhase(i, p.id === 'asc' || p.id === 'mc', t) === 'done'));
	const cell = (e: Element, m: Mode) => landed.filter((p) => elementOf(p.sign) === e && modeOf(p.sign) === m);
	const countE = (e: Element) => landed.filter((p) => elementOf(p.sign) === e).length;
	const countM = (m: Mode) => landed.filter((p) => modeOf(p.sign) === m).length;
</script>

<table class="el" aria-label={m.table.elementsLabel}>
	<thead>
		<tr><th></th>{#each COLS as [m, label]}<th>{label}<b>{countM(m)}</b></th>{/each}</tr>
	</thead>
	<tbody>
		{#each ROWS as [e, label]}
			<tr>
				<th>{label}<b>{countE(e)}</b></th>
				{#each COLS as [m]}
					<td class={e}>
						{#each cell(e, m) as p (p.id)}
							<span class="gl" class:sym={!BODY_GLYPHS[p.id].isText} class:txt={BODY_GLYPHS[p.id].isText}>{BODY_GLYPHS[p.id].glyph}</span>
						{/each}
					</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>

<style>
	.el { position: absolute; top: 0; right: 0; border-collapse: collapse; font-size: 0.75rem; z-index: 1; }
	th { font: 500 0.6875rem var(--mono); color: var(--dim); padding: 0.3125rem 0.5rem; text-align: center; white-space: nowrap; }
	th b { color: var(--metal); font-weight: 500; margin-left: 0.3125rem; }
	td { border: 1px solid var(--line); width: 5.5rem; height: 2.75rem; text-align: center; font-size: 1.0625rem; padding: 0.1875rem; }
	.gl { display: inline-block; margin: 0 2px; animation: pop 0.4s cubic-bezier(0.3, 1.6, 0.5, 1) both; }
	.gl.txt { font: 600 0.625rem var(--sans); }
	@keyframes pop { from { opacity: 0; transform: scale(0.3); } to { opacity: 1; transform: none; } }
	/* Under the positions table, inside the same sideways scroller: sticky, so it stays in view while the
	   aspects are scrolled to the right, instead of sliding away and leaving an empty block below them. */
	@media (max-width: 70em) { .el { position: sticky; left: 0; margin-top: 1.375rem; } }
	@media (max-width: 53.75em) { .el { width: 100%; } td { width: auto; } }
</style>

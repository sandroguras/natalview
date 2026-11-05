<script lang="ts">
	import { BODY_GLYPHS, elementOf, modeOf } from '$lib/astro/glyphs';
	import type { Chart, Element, Mode } from '$lib/astro/types';
	import { rowPhase } from './tableModel';

	let { chart, t }: { chart: Chart; t: number } = $props();

	const ROWS: [Element, string][] = [['fire', 'FIR'], ['air', 'AIR'], ['earth', 'EAR'], ['water', 'WAT']];
	const COLS: [Mode, string][] = [['cardinal', 'CAR'], ['fixed', 'FIX'], ['mutable', 'MUT']];

	const landed = $derived(chart.points.filter((p, i) => rowPhase(i, p.id === 'asc' || p.id === 'mc', t) === 'done'));
	const cell = (e: Element, m: Mode) => landed.filter((p) => elementOf(p.sign) === e && modeOf(p.sign) === m);
	const countE = (e: Element) => landed.filter((p) => elementOf(p.sign) === e).length;
	const countM = (m: Mode) => landed.filter((p) => modeOf(p.sign) === m).length;
</script>

<table class="el" aria-label="Elements and modes">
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
	.el { position: absolute; top: 0; right: 0; border-collapse: collapse; font-size: 12px; z-index: 1; }
	th { font: 500 11px 'IBM Plex Mono', monospace; color: var(--dim); padding: 5px 8px; text-align: center; white-space: nowrap; }
	th b { color: var(--metal); font-weight: 500; margin-left: 5px; }
	td { border: 1px solid var(--line); width: 88px; height: 44px; text-align: center; font-size: 17px; padding: 3px; }
	.gl { display: inline-block; margin: 0 2px; animation: pop 0.4s cubic-bezier(0.3, 1.6, 0.5, 1) both; }
	.gl.txt { font: 600 10px 'Instrument Sans', sans-serif; }
	@keyframes pop { from { opacity: 0; transform: scale(0.3); } to { opacity: 1; transform: none; } }
	@media (max-width: 1120px) { .el { position: static; margin-top: 22px; } }
	@media (max-width: 860px) { .el { width: 100%; } td { width: auto; } }
</style>

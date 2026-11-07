<script lang="ts">
	import type { CrossAspect } from '$lib/astro/synastry';
	import type { Chart } from '$lib/astro/types';
	import type { PairLabels } from '$lib/content/pair';
	import { i18n } from '$lib/i18n/locale.svelte';
	import ChartTable from './ChartTable.svelte';
	import CrossTable from './CrossTable.svelte';
	import PairPersonSwitch from './PairPersonSwitch.svelte';

	/**
	 * Layout B: on wide screens the aspects between the charts on the left, the chart data of whoever `show` names
	 * on the right, with its own small switch. When the whole natal table does not fit the right column, the
	 * column keeps the positions and the aspect and elements grids go full width under both columns.
	 */
	let {
		a, b, labels, cross, signA, signB, show = $bindable()
	}: { a: Chart; b: Chart; labels: PairLabels; cross: CrossAspect[]; signA: number; signB: number; show: 'a' | 'b' } = $props();

	const m = $derived(i18n.m);
	const shown = $derived(show === 'a' ? a : b);
	let colsWidth = $state(0);
	let wide = $state(false);
	/** Above 70em the elements grid sits in the table's top right corner (ElementsGrid's own breakpoint). */
	let cornerGrid = $state(false);
	let rem = $state(16);

	$effect(() => {
		const q = matchMedia('(min-width: 70em)');
		const corner = matchMedia('(min-width: 70.01em)'); // 70em exactly still stacks it
		const set = () => {
			wide = q.matches;
			cornerGrid = corner.matches;
			rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
		};
		set();
		window.addEventListener('resize', set);
		return () => window.removeEventListener('resize', set);
	});

	/**
	 * The whole table's width: the positions (17rem) and one 2.4375rem cell per point; above 70em the elements
	 * grid sits over the empty half of the triangle and needs about 53rem in all. It fits when that much is left
	 * beside the aspects column at its narrowest (22rem) and the gap (3rem).
	 */
	const fullRem = $derived(Math.max(17 + shown.points.length * 2.4375, cornerGrid ? 53 : 0));
	const split = $derived(wide && colsWidth > 0 && colsWidth - 25 * rem < fullRem * rem);
</script>

<div class="cols" class:wide class:split bind:clientWidth={colsWidth}>
	<div class="col">
		<div class="sec">
			<h2>{m.pair.crossTitle}</h2>
			<span>{m.pair.crossCount(cross.length)}</span>
		</div>
		<CrossTable {cross} {labels} {signA} {signB} compact={wide} />
	</div>
	<div class="col right">
		<div class="sec head">
			<h2>{m.headings.chartData}</h2>
			<PairPersonSwitch {labels} {signA} {signB} bind:show />
		</div>
		<p class="meta">{m.table.counts(shown.points.length, shown.aspects.length)}</p>
		<ChartTable chart={shown} t={Infinity} part={split ? 'points' : 'all'} />
	</div>
</div>
{#if split}
	<div class="below">
		<p class="meta">{m.pair.chartDataOf(show === 'a' ? labels.a : labels.b)}</p>
		<ChartTable chart={shown} t={Infinity} part="aspects" />
	</div>
{/if}

<style>
	.cols { display: grid; grid-template-columns: minmax(0, 1fr); row-gap: 2.5rem; }
	.col { min-width: 0; }
	.sec { display: flex; justify-content: space-between; align-items: baseline; border-top: 1px solid var(--line); padding-top: 0.75rem; margin-bottom: 0.875rem; gap: 0.75rem; flex-wrap: wrap; }
	.sec h2 { font: 400 1.625rem/1 var(--serif); margin: 0; }
	.sec span { font: 400 0.75rem var(--mono); color: var(--dim); }
	/* The heading and the small switch on one line; the switch wraps under the heading on a narrow phone. */
	.sec.head { align-items: center; margin-bottom: 0.5rem; }
	.meta { margin: 0 0 0.875rem; font: 400 0.75rem var(--mono); color: var(--dim); }
	.below { margin-top: 2.5rem; padding-top: 0.75rem; border-top: 1px solid var(--line); }
	/* Wide: the chart data column as wide as its table, the aspects take the rest; the aspects column narrows
	   to glyphs when it gets tight (container query in CrossTable). */
	.cols.wide { grid-template-columns: minmax(22rem, 1fr) auto; column-gap: 3rem; }
	.cols.wide.split { grid-template-columns: minmax(0, 1fr) auto; }
	.cols.wide .col:first-child { container-type: inline-size; }
</style>

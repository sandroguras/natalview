<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { elementOf } from '$lib/astro/glyphs';
	import type { ChartStyle, Division } from './chartStyle';
	import { LABEL_GAP, LINE_STEP, LINE_STROKE, MARK_R_SCALE, MARK_RAISE, NORTH_HOUSES, NUM_FONT, SOUTH_CELLS, firstSignOf, labelRows, occupants, type HouseShape, type Occupant } from './squareLayout';
	import type { VedicChart } from './types';

	/** The square chart. `chart` null draws the empty frame. North needs a first house; without one the South drawing is used. */
	let { chart, style, division = 'd1' }: { chart: VedicChart | null; style: ChartStyle; division?: Division } = $props();
	const msg = $derived(i18n.m);

	const first = $derived(chart ? firstSignOf(chart, division) : null);
	const north = $derived(style === 'north' && (chart === null || first !== null));
	const occ = $derived(chart ? occupants(chart, division) : null);

	interface Seg { text: string; cls: string; dx: number; dy: number; size: number | null }

	/** One text line per row of labels. Retrograde is a small raised R, uncertain a "?"; the dy of the next label puts the line level again. */
	function rows(labels: Occupant[], shape: HouseShape) {
		const { perRow, fontSize } = labelRows(labels.length, shape);
		const gap = fontSize * LABEL_GAP;
		const lines: Seg[][] = [];
		for (let i = 0; i < labels.length; i += perRow) {
			const line: Seg[] = [];
			let raised = false;
			labels.slice(i, i + perRow).forEach((l, k) => {
				line.push({ text: msg.vedic.abbr[l.id] + (l.uncertain ? '?' : ''), cls: l.id === 'lagna' ? 'asc' : 'pl', dx: k === 0 ? 0 : gap, dy: raised ? fontSize * MARK_RAISE : 0, size: null });
				raised = l.retrograde;
				if (raised) line.push({ text: 'R', cls: l.id === 'lagna' ? 'asc' : 'pl', dx: 0, dy: -fontSize * MARK_RAISE, size: fontSize * MARK_R_SCALE });
			});
			lines.push(line);
		}
		return { lines, fontSize, step: fontSize * LINE_STEP };
	}

	function fullName(o: Occupant) {
		if (o.id === 'lagna') return msg.vedic.lagna;
		if (o.id === 'rahu' || o.id === 'ketu') return msg.vedic.sanskrit[o.id];
		return msg.bodies[o.id];
	}

	/** House by house for North, sign by sign for South; empty ones are left out. */
	const label = $derived.by(() => {
		const head = msg.vedic.style.label + ': ' + msg.vedic.style[north ? 'north' : 'south'];
		if (!occ) return head;
		const parts: string[] = [];
		for (let i = 0; i < 12; i++) {
			const sign = north ? ((first ?? 0) + i) % 12 : i;
			const names = occ[sign].labels.map(fullName).join(', ');
			if (names) parts.push(`${north ? i + 1 + ' ' : ''}${msg.signs[sign]}: ${names}`);
		}
		return parts.length ? `${head}. ${parts.join('. ')}` : head;
	});
</script>

{#snippet block(labels: Occupant[], shape: HouseShape, cx: number, cy: number)}
	{@const r = rows(labels, shape)}
	{#each r.lines as line, k (k)}
		<text x={cx} y={cy - ((r.lines.length - 1) * r.step) / 2 + k * r.step} text-anchor="middle" dominant-baseline="middle" font-size={r.fontSize}>
			{#each line as s, j (j)}<tspan class={s.cls} dx={s.dx || undefined} dy={s.dy || undefined} font-size={s.size ?? undefined}>{s.text}</tspan>{/each}
		</text>
	{/each}
{/snippet}

<svg class="chart" viewBox="-4 -4 308 308" role="img" aria-label={label}>
	{#if north}
		{#if first !== null}<polygon class="tint" points={NORTH_HOUSES[0].poly.map((p) => p.join(',')).join(' ')} />{/if}
		<rect class="frame" x="0" y="0" width="300" height="300" />
		<rect class="frame2" x="3.5" y="3.5" width="293" height="293" />
		<path class="line" stroke-width={LINE_STROKE} d="M0 0L300 300M300 0L0 300M150 0L300 150L150 300L0 150Z" />
		{#each NORTH_HOUSES as h, i (i)}
			{#if occ && first !== null}
				{@const sign = (first + i) % 12}
				{@render block(occ[sign].labels, h.shape, h.centre[0], h.centre[1])}
				<text class="num" x={h.number[0]} y={h.number[1]} text-anchor="middle" dominant-baseline="middle" font-size={NUM_FONT}>{sign + 1}</text>
			{/if}
		{/each}
	{:else}
		{#if first !== null}<rect class="tint" x={SOUTH_CELLS[first][0] * 75} y={SOUTH_CELLS[first][1] * 75} width="75" height="75" />{/if}
		<rect class="frame" x="0" y="0" width="300" height="300" />
		<rect class="frame2" x="3.5" y="3.5" width="293" height="293" />
		<path class="line" stroke-width={LINE_STROKE} d="M75 0V300M225 0V300M0 75H300M0 225H300M150 0V75M150 225V300M0 150H75M225 150H300" />
		{#if first !== null}
			{@const x = SOUTH_CELLS[first][0] * 75}
			{@const y = SOUTH_CELLS[first][1] * 75}
			<path class="frame corner" d="M{x} {y + 20}L{x + 20} {y}" />
		{/if}
		{#if occ}
			{#each SOUTH_CELLS as [col, row], sign (sign)}
				<text class="sign {elementOf(sign)}" x={col * 75 + (sign === first ? 24 : 6)} y={row * 75 + 13}>{msg.signs[sign]}</text>
				{@render block(occ[sign].labels, 'corner', col * 75 + 37.5, row * 75 + 43)}
			{/each}
			<text class="mid" x="150" y="155" text-anchor="middle">{division === 'd1' ? msg.vedic.d1 : msg.vedic.d9}</text>
		{/if}
	{/if}
</svg>

<style>
	.chart { display: block; width: 100%; height: auto; }
	/* Every text has a halo of the page colour, so lines pass under it (the wheel's 6 u halo at this scale). */
	text { font-family: var(--mono); paint-order: stroke; stroke: var(--bg); stroke-width: 2.5px; stroke-linejoin: round; }
	/* The wheel's double rim in square form: a gold rule and a fainter hairline inside it. */
	.frame { stroke: var(--metal); fill: none; stroke-width: 1; }
	.frame2 { stroke: var(--metal); fill: none; stroke-width: 0.5; opacity: 0.6; }
	.corner { stroke: var(--metal); }
	/* House lines in the wheel's cusp gold; the width comes from LINE_STROKE. */
	.line { stroke: var(--metal); fill: none; opacity: 0.55; }
	.tint { fill: var(--glow); }
	.pl { fill: var(--ink); font-weight: 500; }
	.asc { fill: var(--metal); font-weight: 500; }
	.num { fill: var(--metal); }
	.sign { font: 8.5px var(--sans); letter-spacing: 0.04em; fill: currentColor; }
	.mid { fill: var(--dim); font: italic 17px var(--serif); }
</style>

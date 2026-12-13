<script lang="ts">
	import { formatOrb } from '$lib/astro/format';
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS } from '$lib/astro/glyphs';
	import type { CrossAspect } from '$lib/astro/synastry';
	import type { BodyId } from '$lib/astro/types';
	import type { PairLabels } from '$lib/content/pair';
	import { i18n } from '$lib/i18n/locale.svelte';
	import PairChip from '$lib/result/PairChip.svelte';

	/** The aspects between two charts, closest first: whose planet, the aspect, whose planet, the orb. */
	let {
		cross,
		labels,
		signA,
		signB,
		compact = false
	}: {
		cross: CrossAspect[];
		labels: PairLabels;
		signA: number;
		signB: number;
		/** Shorter rows, to sit in a column. */ compact?: boolean;
	} = $props();

	const m = $derived(i18n.m);
</script>

<!-- The planet's glyph and name; the angles (ASC, MC) are letters already, so their name alone. -->
{#snippet body(id: BodyId)}
	<span class="g sym" aria-hidden="true">{BODY_GLYPHS[id].isText ? '' : BODY_GLYPHS[id].glyph}</span>{m.bodies[id]}
{/snippet}

<!-- The roles say what the tags already do: on phones the rows are grids, and some browsers then stop reading
     the table out as a table. -->
<!-- svelte-ignore a11y_no_redundant_roles -->
<table class="cross" class:compact role="table">
	<caption class="sr">{m.pair.crossTitle}</caption>
	<thead role="rowgroup">
		<tr role="row">
			<th scope="col" role="columnheader"><PairChip who="a" sign={signA} label={labels.a} /></th>
			<th scope="col" role="columnheader" class="asp">{m.pair.aspect}</th>
			<th scope="col" role="columnheader"><PairChip who="b" sign={signB} label={labels.b} /></th>
			<th scope="col" role="columnheader" class="orb">{m.pair.orb}</th>
		</tr>
	</thead>
	<tbody role="rowgroup">
		{#each cross as c (`${c.a}-${c.b}`)}
			<tr role="row">
				<td role="cell" class="who">{@render body(c.a)}</td>
				<td role="cell" class="asp {ASPECT_TONE[c.type]}" class:tight={c.orb < 1}>
					<span class="mark">
						<span class="ag sym" aria-hidden="true">{ASPECT_GLYPHS[c.type]}</span><span class="aname">
							{m.aspects[c.type]}
						</span>
					</span>
				</td>
				<td role="cell" class="who">{@render body(c.b)}</td>
				<td role="cell" class="orb">{c.approx ? '≈ ' : ''}{formatOrb(c.orb)}</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	/* Never wider than the screen: four short columns, names wrap before the table would scroll. */
	.cross {
		--row: 2.5rem;
		width: 100%;
		max-width: 46rem;
		border-collapse: collapse;
		font-size: 0.875rem;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	th {
		padding: 0 0.5rem 0.5rem;
		text-align: left;
		font: 600 0.625rem var(--sans);
		letter-spacing: 0.13em;
		text-transform: uppercase;
		color: var(--dim);
		vertical-align: bottom;
	}
	th:first-child,
	td:first-child {
		padding-left: 0;
	}
	th:last-child,
	td:last-child {
		padding-right: 0;
	}
	th :global(.chip) {
		letter-spacing: 0;
		text-transform: none;
	}
	/* Japanese and Chinese names wrap anywhere here; on phones, where the chips have a line of their own, only whole. */
	th :global(.t) {
		word-break: normal;
	}
	td {
		height: var(--row);
		padding: 0.25rem 0.5rem;
		border-top: 1px solid var(--line);
		vertical-align: middle;
		overflow-wrap: anywhere;
	}
	tbody tr:last-child td {
		border-bottom: 1px solid var(--line);
	}
	.who {
		font-weight: 500;
	}
	.g {
		display: inline-block;
		width: 1.375rem;
		margin-right: 0.25rem;
		text-align: center;
		font-size: 1.0625rem;
		color: var(--metal);
	}
	/* The aspect in its tone; under 1° framed in that tone, as in the natal table. */
	td.asp {
		white-space: nowrap;
	}
	.asp .ag {
		display: inline-block;
		width: 1.25rem;
		text-align: center;
		font-size: 1.0625rem;
	}
	.aname {
		margin-left: 0.3125rem;
		color: var(--ink);
	}
	.mark {
		display: inline-flex;
		align-items: center;
		padding: 0.125rem 0.375rem 0.125rem 0.125rem;
		border-radius: 0.25rem;
	}
	.tight .mark {
		outline: 2px solid currentColor;
		outline-offset: -1px;
	}
	.orb {
		text-align: right;
		white-space: nowrap;
	}
	td.orb {
		font: 500 0.8125rem var(--mono);
		font-variant-numeric: tabular-nums;
		color: var(--dim);
	}
	.compact {
		--row: 2rem;
		max-width: none;
		font-size: 0.8125rem;
	}
	.compact td {
		padding-top: 0.125rem;
		padding-bottom: 0.125rem;
	}
	.compact .g,
	.compact .asp .ag {
		font-size: 1rem;
	}
	/* A compact list in a tight column: the aspect by its glyph alone, as on phones. */
	@container (max-width: 26rem) {
		.compact .aname {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.compact td.asp {
			text-align: center;
		}
		.compact .mark {
			padding: 0.125rem;
		}
	}
	@media (pointer: coarse) {
		.cross,
		.compact {
			--row: 2.75rem;
		}
	}
	/* Phones: two names, the aspect and the orb fit on a line, the two people's chips beside them don't. So the chips
	   get a line of their own, each over its person's column, and the aspect goes by its glyph alone (its name stays
	   for screen readers). Every row is the same grid, so the columns line up: 6.5rem holds the longest planet name
	   ("Mondknoten"), and the aspect takes room to spare before the names do. */
	@media (max-width: 30em) {
		.cross {
			font-size: 0.8125rem;
		}
		.cross,
		thead,
		tbody {
			display: block;
		}
		tr {
			display: grid;
			grid-template: 'a asp b orb' / minmax(6.5rem, 1fr) minmax(1.75rem, 3.5rem) minmax(6.5rem, 1fr) 3.75rem;
			align-items: center;
			column-gap: 0.375rem;
		}
		tr > :nth-child(1) {
			grid-area: a;
		}
		tr > :nth-child(2) {
			grid-area: asp;
		}
		tr > :nth-child(3) {
			grid-area: b;
		}
		tr > :nth-child(4) {
			grid-area: orb;
		}
		thead tr {
			grid-template-areas: 'a a b b' '. asp . orb';
			align-items: end;
			row-gap: 0.625rem;
			padding-bottom: 0.5rem;
		}
		tbody tr {
			min-height: var(--row);
			border-top: 1px solid var(--line);
		}
		tbody tr:last-child {
			border-bottom: 1px solid var(--line);
		}
		th,
		td,
		tbody tr:last-child td {
			min-width: 0;
			height: auto;
			padding: 0;
			border: 0;
		}
		th:first-child {
			padding-right: 0.1875rem;
		}
		/* A saved name with a word too long to stand beside the sign's glyph goes under it, so the word stays whole. */
		th :global(.chip) {
			flex-wrap: wrap;
			row-gap: 0;
			padding-inline: 0.375rem;
		}
		th :global(.t) {
			flex: 1 1 min-content;
			overflow-wrap: break-word;
			word-break: keep-all;
		}
		.who,
		th.asp {
			white-space: nowrap;
		}
		.asp {
			justify-self: center;
		}
		.aname {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.mark {
			padding: 0.125rem;
		}
	}
	/* The narrowest ones (up to 358px): the names side by side, the aspect (with its name again) and the orb under
	   them. */
	@media (max-width: 22.375em) {
		tr {
			grid-template: 'a b' 'asp orb' / minmax(0, 1fr) minmax(0, 1fr);
			column-gap: 0.5rem;
		}
		thead tr {
			grid-template-areas: 'a b' 'asp orb';
		}
		th:first-child {
			padding-right: 0;
		}
		tbody tr {
			row-gap: 0.1875rem;
			padding-block: 0.5rem;
		}
		/* Only with the browser's letters set much larger does a name still need a second line. */
		.who {
			white-space: normal;
		}
		.asp {
			justify-self: start;
		}
		.aname {
			position: static;
			width: auto;
			height: auto;
			overflow: visible;
			clip-path: none;
		}
		.mark {
			padding: 0.125rem 0.375rem 0.125rem 0.125rem;
			line-height: 1.3;
		}
	}
</style>

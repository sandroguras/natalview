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

<table class="cross" class:compact>
	<caption class="sr">{m.pair.crossTitle}</caption>
	<thead>
		<tr>
			<th scope="col"><PairChip who="a" sign={signA} label={labels.a} /></th>
			<th scope="col" class="asp">{m.pair.aspect}</th>
			<th scope="col"><PairChip who="b" sign={signB} label={labels.b} /></th>
			<th scope="col" class="orb">{m.pair.orb}</th>
		</tr>
	</thead>
	<tbody>
		{#each cross as c (`${c.a}-${c.b}`)}
			<tr>
				<td class="who">{@render body(c.a)}</td>
				<td class="asp {ASPECT_TONE[c.type]}" class:tight={c.orb < 1}>
					<span class="mark">
						<span class="ag sym" aria-hidden="true">{ASPECT_GLYPHS[c.type]}</span><span class="aname">
							{m.aspects[c.type]}
						</span>
					</span>
				</td>
				<td class="who">{@render body(c.b)}</td>
				<td class="orb">{c.approx ? '≈ ' : ''}{formatOrb(c.orb)}</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	/* Never wider than the screen: four short columns, names wrap before the table would scroll. */
	.cross {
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
	td {
		height: 2.5rem;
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
	/* Narrow screens: the aspect by its glyph alone; its name stays for screen readers. */
	@media (max-width: 30em) {
		.cross {
			font-size: 0.8125rem;
		}
		th,
		td {
			padding-left: 0.375rem;
			padding-right: 0.375rem;
		}
		.aname {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		td.asp {
			text-align: center;
		}
		.mark {
			padding: 0.125rem;
		}
	}
	.compact {
		max-width: none;
		font-size: 0.8125rem;
	}
	.compact td {
		height: 2rem;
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
		td,
		.compact td {
			height: 2.75rem;
		}
	}
</style>

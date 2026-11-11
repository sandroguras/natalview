<script lang="ts">
	import { onMount } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { dashaView, jdNow, monthYearOf } from './dashaView';
	import { grahaName } from './names';
	import type { VedicChart } from './types';

	/**
	 * The nine periods of a life, beside the chart data table (under it on narrower screens). Nothing without a
	 * birth time. "Now" is the visitor's own clock, read after mount, as the page is prerendered; before that the
	 * timeline shows with no row current. The current row opens to its sub-periods, closed at first.
	 */
	let {
		chart, birthYear, birthMonth
	}: {
		chart: VedicChart;
		/** The local birth year and month (1 to 12), which can differ from the UTC ones near a month's turn. */
		birthYear: number;
		birthMonth: number;
	} = $props();
	const m = $derived(i18n.m);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const id = $props.id();

	let nowJd = $state<number | null>(null);
	onMount(() => {
		nowJd = jdNow();
	});

	const view = $derived(chart.dasha ? dashaView(chart.dasha, chart.birthJd, nowJd ?? Number.NEGATIVE_INFINITY, { year: birthYear, month: birthMonth }) : null);
	const name = (g: Parameters<typeof grahaName>[0]) => grahaName(g, m);
</script>

{#if view}
	<section class="periods" aria-labelledby="{id}-title">
		<h3 id="{id}-title">{m.vedic.period.timeline}</h3>
		<ul class="rows">
			{#each view.rows as r (r.maha.lord)}
				<li class:current={r.current}>
					{#if r.current}
						<details>
							<summary>
								<span class="lord">{name(r.maha.lord)}<span class="mark">{m.vedic.period.current}</span></span>
								<span class="year">{r.startYear}</span>
								<span class="caret" aria-hidden="true"></span>
							</summary>
							<div class="sub">
								<div class="k">{m.vedic.period.subPeriods}</div>
								<ul>
									{#each r.sub as s (s.antar.lord)}
										<li class:cur={s.current}>
											<span class="lord">{name(s.antar.lord)}{#if s.current}<span class="mark">{m.vedic.period.current}</span>{/if}</span>
											<span class="year">{monthYearOf(s.year, s.month, intl)}</span>
										</li>
									{/each}
								</ul>
							</div>
						</details>
					{:else}
						<div class="row">
							<span class="lord">{name(r.maha.lord)}</span>
							<span class="year">{r.startYear}</span>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	/* The chart data table's language: hairline rows, sans names, mono years. Under the table it starts after a
	   hairline, as the plate's other parts; beside it (wide screens, see the page) it needs none. */
	.periods { margin-top: 1.75rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
	@media (min-width: 70em) { .periods { margin-top: 0; padding-top: 0; border-top: 0; } }
	h3 { font: 400 1.25rem/1.1 var(--serif); margin: 0 0 0.625rem; }
	ul { list-style: none; margin: 0; padding: 0; }
	.rows > li { border-bottom: 1px solid var(--line); }
	.rows > li:first-child { border-top: 1px solid var(--line); }
	/* The last column holds the caret on the current row and stays empty elsewhere, so the years line up. */
	.row, summary { display: grid; grid-template-columns: minmax(0, 1fr) auto 0.75rem; align-items: center; column-gap: 0.75rem; min-height: 2.3125rem; padding: 0 0.5625rem; }
	summary { cursor: pointer; list-style: none; }
	summary::-webkit-details-marker { display: none; }
	summary:focus-visible { outline: 2px solid var(--metal); outline-offset: -2px; }
	.lord { min-width: 0; overflow-wrap: anywhere; font: 500 0.8125rem var(--sans); }
	.year { font: 500 0.8125rem var(--mono); font-variant-numeric: tabular-nums; color: var(--ink); white-space: nowrap; }
	.mark { margin-left: 0.5rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	.current summary { background: color-mix(in srgb, var(--metal) 8%, transparent); }
	.current summary .lord { color: var(--metal); }
	/* The caret of the home page's menus: half a square turned, pointing down, then up when open. */
	.caret { justify-self: center; width: 0.4375rem; height: 0.4375rem; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; color: var(--dim); transform: translateY(-0.125rem) rotate(45deg); transition: transform 0.24s ease-in-out; }
	details[open] .caret { transform: translateY(0.125rem) rotate(225deg); }
	.sub { padding: 0.25rem 0 0.75rem 2.25rem; }
	.k { margin-bottom: 0.125rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); }
	.sub li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 0.75rem; min-height: 2rem; padding-right: 2.0625rem; }
	.sub .lord { font-weight: 400; color: var(--dim); }
	.sub .cur .lord { color: var(--metal); }
	.sub .year { font: 400 0.75rem var(--mono); color: var(--dim); }
	/* Touch: the whole summary is a 44px target. */
	@media (pointer: coarse) {
		summary { min-height: 2.75rem; }
	}
</style>

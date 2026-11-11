<script lang="ts">
	import { onMount } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { dashaView, jdNow, monthYearOf, monthYearWithin } from './dashaView';
	import { grahaName } from './names';
	import type { VedicChart } from './types';

	/**
	 * "Your period now" and the timeline of the nine periods. Nothing without a birth time. "Now" is the visitor's
	 * own clock, read after mount, as the page is prerendered; before that only the timeline shows, none of it current.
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

	let nowJd = $state<number | null>(null);
	onMount(() => {
		nowJd = jdNow();
	});

	const view = $derived(chart.dasha ? dashaView(chart.dasha, chart.birthJd, nowJd ?? Number.NEGATIVE_INFINITY, { year: birthYear, month: birthMonth }) : null);
	const name = (id: Parameters<typeof grahaName>[0]) => grahaName(id, m);
</script>

{#if view}
	<div class="dasha">
		<!-- Before the birth (a wrong clock, or a birth later today) there is nothing to say about now. -->
		{#if nowJd !== null && view.none !== 'before-birth'}
			<div class="now">
				<div class="k">{m.vedic.period.now}</div>
				{#if view.now}
					<div class="v">{m.vedic.period.line(name(view.now.maha.lord), name(view.now.antar.lord))}</div>
					<div class="s">{m.vedic.period.until(name(view.now.maha.lord), monthYearWithin(view.now.maha.endJd, intl))}</div>
					<div class="s">{m.vedic.period.until(name(view.now.antar.lord), monthYearWithin(view.now.antar.endJd, intl))}</div>
					<div class="terms">{m.vedic.period.terms}</div>
				{:else}
					<div class="v none">{m.vedic.period.none}</div>
				{/if}
			</div>
		{/if}

		<h3 class="k head">{m.vedic.period.timeline}</h3>
		<ul class="rows">
			{#each view.rows as r (r.maha.lord)}
				<li class:current={r.current}>
					{#if r.current}
						<details>
							<summary>
								<span class="lord">{name(r.maha.lord)}</span>
								<span class="year">{r.startYear}</span>
								<span class="mark">{m.vedic.period.current}</span>
								<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
							</summary>
							<div class="sub">
								<div class="k">{m.vedic.period.subPeriods}</div>
								<ul>
									{#each r.sub as s (s.antar.lord)}
										<li class:cur={s.current}>
											<span class="lord">{name(s.antar.lord)}</span>
											<span class="year">{monthYearOf(s.year, s.month, intl)}</span>
											{#if s.current}<span class="mark">{m.vedic.period.current}</span>{/if}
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
	</div>
{/if}

<style>
	.dasha { margin: 0 0 1.5rem; }
	.k { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); }
	.now { border: 1px solid var(--line); border-radius: 4px; background: var(--panel); padding: 0.875rem 1rem; margin-bottom: 1.75rem; }
	.v { font: 500 1.1875rem/1.3 var(--serif); margin-top: 0.25rem; }
	.v.none { font-size: 1rem; color: var(--dim); }
	.s { font: 400 0.75rem var(--mono); color: var(--dim); margin-top: 0.375rem; }
	.terms { font-size: 0.6875rem; color: var(--dim); margin-top: 0.625rem; }
	.head { margin: 0 0 0.375rem; }
	ul { list-style: none; margin: 0; padding: 0; }
	.rows > li { border-bottom: 1px solid var(--line); }
	.row, summary { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; padding: 0.25rem 0; }
	summary { cursor: pointer; list-style: none; }
	summary::-webkit-details-marker { display: none; }
	.lord { flex: 1; min-width: 0; overflow-wrap: anywhere; font-size: 0.9375rem; }
	.year { font: 400 0.75rem var(--mono); color: var(--dim); font-variant-numeric: tabular-nums; white-space: nowrap; }
	.mark { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	.current > details > summary .lord { color: var(--metal); font-weight: 500; }
	.chev { width: 1.125rem; height: 1.125rem; flex: none; fill: none; stroke: var(--dim); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
	details[open] .chev { transform: rotate(180deg); }
	.sub { padding: 0.25rem 0 0.75rem 0.75rem; }
	.sub ul li { display: flex; align-items: center; gap: 0.75rem; min-height: 2rem; }
	.sub .lord { font-size: 0.8125rem; }
	.sub .cur .lord { color: var(--metal); font-weight: 500; }
</style>

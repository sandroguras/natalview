<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { dashaView, monthYearWithin } from './dashaView';
	import { grahaName } from './names';
	import type { VedicChart } from './types';

	/**
	 * "Your period now", in the panel under the big three. Nothing without a birth time. "Now" is the visitor's own
	 * clock, read after mount, as the page is prerendered: nothing shows before that.
	 */
	let {
		chart, nowJd, birthYear, birthMonth, still = false
	}: {
		chart: VedicChart;
		/** Opened from a link: appear as is, without the entrance. */
		still?: boolean;
		/** The visitor's "now" as a Julian day, read by the page after mount; null before that. */
		nowJd: number | null;
		/** The local birth year and month (1 to 12), which can differ from the UTC ones near a month's turn. */
		birthYear: number;
		birthMonth: number;
	} = $props();
	const m = $derived(i18n.m);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);

	const view = $derived(chart.dasha && nowJd !== null ? dashaView(chart.dasha, chart.birthJd, nowJd, { year: birthYear, month: birthMonth }) : null);
	const name = (id: Parameters<typeof grahaName>[0]) => grahaName(id, m);
</script>

<!-- Before the birth (a wrong clock, or a birth later today) there is nothing to say about now. -->
{#if view && view.none !== 'before-birth'}
	<div class="now" class:still>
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

<style>
	/* No box: a hairline under the big three, then the label, the period in serif, the dates in mono. */
	.now { margin: 0 0 0.875rem; padding: 0.875rem 0 0; border-top: 1px solid var(--line); }
	.k { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); }
	.v { font: 400 clamp(1.375rem, 2vw, 1.625rem)/1.2 var(--serif); margin-top: 0.25rem; }
	.v.none { font-size: 1rem; line-height: 1.3; color: var(--dim); }
	.s { font: 400 0.75rem var(--mono); color: var(--dim); margin-top: 0.375rem; }
	.terms { font-size: 0.6875rem; color: var(--faint); margin-top: 0.5rem; }
	/* After the big three, in the same rhythm: the label and the period as one, then the dates, then the terms. */
	.k, .v, .s, .terms { animation: sign-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: 1.45s; }
	.s { animation-delay: 1.6s; }
	.terms { animation-delay: 1.75s; }
	@keyframes sign-in {
		from { opacity: 0; filter: blur(0.375rem); transform: translateY(0.375rem); }
		to { opacity: 1; filter: none; transform: none; }
	}
	.still .k, .still .v, .still .s, .still .terms { animation: none; }
</style>

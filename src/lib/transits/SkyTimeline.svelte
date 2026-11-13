<script lang="ts">
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n';
	import { useSky } from './context';
	import TransitTrio from './TransitTrio.svelte';
	import { jdToDate, meaningLine, spanKey, spanLine, transitName } from './text';

	/** The slow transits of the 12 months from the chosen day: a bar from start to end, a mark on each exact day. */
	const skyOf = useSky();
	const sky = $derived(skyOf());
	const m = $derived(i18n.m);
	const locale = $derived(i18n.locale);
	const YEAR = 365;
	const x = (jd: number) => (sky ? Math.max(0, Math.min(100, ((jd - sky.jd) / YEAR) * 100)) : 0);
	const months = $derived.by(() => {
		if (!sky) return [];
		const fmt = new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, { month: 'narrow' });
		const d = jdToDate(sky.jd);
		return Array.from({ length: 12 }, (_, i) => fmt.format(new Date(d.getFullYear(), d.getMonth() + i, 15)));
	});
	const sel = $derived(sky && sky.pick?.from === 'timeline' ? sky.timeline[sky.pick.index] : undefined);

	function pick(index: number) {
		if (!sky) return;
		sky.pick = { from: 'timeline', index };
		track('sky_pick', { from: 'timeline' });
	}
</script>

{#if sky}
	<div class="tl">
		<div class="months" aria-hidden="true"><span></span>{#each months as mo}<span>{mo}</span>{/each}</div>
		<div class="rows">
		{#each sky.timeline as s, i (spanKey(s))}
			<button type="button" class="r" class:sel={sel === s} aria-pressed={sel === s} aria-label={`${transitName(m, s.transit, s.type, s.natal)}, ${spanLine(m, locale, s, sky.jd)}`} onclick={() => pick(i)}>
				<TransitTrio transit={s.transit} type={s.type} natal={s.natal} />
				<span class="track">
					<i class="bar" style:left="{x(s.start)}%" style:width="{Math.max(2, x(s.end) - x(s.start))}%"></i>
					{#each s.exact.filter((e) => e >= sky.jd && e <= sky.jd + YEAR) as e}<i class="ex" style:left="calc({x(e)}% - 1px)"></i>{/each}
				</span>
			</button>
		{/each}
		<i class="now" aria-hidden="true"></i>
		</div>
		{#if sel}
			<p class="picked"><b>{transitName(m, sel.transit, sel.type, sel.natal)}</b><br />{meaningLine(m, sel.transit, sel.natal)} · {spanLine(m, locale, sel, sky.jd)}</p>
		{/if}
	</div>
{/if}

<style>
	.tl { position: relative; margin-top: 0.375rem; font-size: 0.75rem; }
	.months { display: grid; grid-template-columns: 4.25rem repeat(12, minmax(0, 1fr)); font: 500 0.625rem var(--mono); color: var(--dim); margin-bottom: 0.25rem; }
	.months span + span { border-left: 1px solid var(--line); padding-left: 0.125rem; overflow: hidden; }
	/* No padding: the bars start exactly at the month grid and the dashed line of the chosen day. */
	.r { width: 100%; min-height: 2.75rem; display: grid; grid-template-columns: 4.25rem minmax(0, 1fr); align-items: center; padding: 0; background: transparent; border: 0; border-top: 1px solid var(--line); text-align: left; }
	.r:hover { transform: none; background: color-mix(in srgb, var(--metal) 6%, transparent); }
	.r.sel { background: color-mix(in srgb, var(--metal) 14%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--metal) 60%, transparent); }
	.r:focus-visible { outline: 2px solid var(--metal); outline-offset: -2px; }
	.r :global(.trio) { font-size: 1.0625rem; }
	.track { position: relative; height: 2.75rem; }
	.bar { position: absolute; top: 0.9375rem; height: 0.875rem; border-radius: 0.4375rem; background: color-mix(in srgb, var(--metal) 26%, transparent); border: 1px solid var(--metal2); }
	.ex { position: absolute; top: 0.75rem; width: 2px; height: 1.25rem; border-radius: 1px; background: var(--metal); }
	/* The chosen day: the left edge of the bars. */
	.now { position: absolute; top: 0; bottom: 0; left: 4.25rem; border-left: 1.5px dashed var(--laser); pointer-events: none; }
	.rows { position: relative; }
	.picked { margin: 0.75rem 0.25rem 0; color: var(--dim); font-size: 0.8125rem; line-height: 1.45; }
	.picked b { color: var(--ink); font-weight: 500; }
</style>

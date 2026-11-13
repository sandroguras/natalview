<script lang="ts">
	import { track } from '$lib/analytics';
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { TRANSIT_ORBS } from '$lib/astro/transits';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { useSky } from './context';
	import SkyTimeline from './SkyTimeline.svelte';
	import TransitTrio from './TransitTrio.svelte';
	import { meaningLine, spanLine, transitName } from './text';

	/** The panel's block while the sky is on: where the Moon is, the strongest transits of the day, and the year ahead. */
	const skyOf = useSky();
	const sky = $derived(skyOf());
	const m = $derived(i18n.m);
	const locale = $derived(i18n.locale);
	const rows = $derived(sky ? sky.active.slice(0, 4) : []);

	function pick(index: number) {
		if (!sky) return;
		sky.pick = { from: 'list', index };
		track('sky_pick', { from: 'list' });
	}
</script>

{#if sky}
	<section class="sky" aria-label={m.sky.yourSky}>
		<h2>{m.sky.yourSky}</h2>
		{#if sky.moon}
			<p class="moon">
				<span class="sym {elementOf(sky.moon.sign)}">{SIGN_GLYPHS[sky.moon.sign]}</span>
				{sky.moon.house === null ? m.sky.moon(m.signs[sky.moon.sign]) : m.sky.moonHouse(m.signs[sky.moon.sign], sky.moon.house)}
			</p>
		{/if}
		<h3>{m.sky.strongest}</h3>
		{#if sky.spans}
			{#if rows.length}
				<ul>
					{#each rows as r, i (`${r.transit}-${r.type}-${r.natal}`)}
						<li>
							<button type="button" class="row" class:sel={sky.pick?.from === 'list' && sky.pick.index === i} aria-pressed={sky.pick?.from === 'list' && sky.pick.index === i} onclick={() => pick(i)}>
								<TransitTrio transit={r.transit} type={r.type} natal={r.natal} />
								<span class="what">
									<span class="name">{transitName(m, r.transit, r.type, r.natal)}</span>
									<span class="meta">{meaningLine(m, r.transit, r.natal)}<br />{spanLine(m, locale, r, sky.jd)}</span>
								</span>
								<span class="meter" aria-hidden="true"><i style:width="{Math.max(4, Math.round(r.closeness * 100))}%"></i></span>
							</button>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="quiet">{m.sky.quiet}</p>
			{/if}
			<h3>{m.sky.next12}</h3>
			<SkyTimeline />
		{/if}
	</section>
{/if}

<style>
	.sky { margin: 0 0 1.25rem; padding-top: 1rem; border-top: 1px solid var(--line); }
	h2 { margin: 0 0 0.25rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	h3 { margin: 1.25rem 0 0.25rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--faint); }
	.moon { margin: 0.25rem 0 0; color: var(--dim); font-size: 0.875rem; }
	.moon .sym { margin-right: 0.125rem; }
	ul { list-style: none; margin: 0; padding: 0; }
	li + li { border-top: 1px solid var(--line); }
	.row { width: 100%; min-height: 3.5rem; display: grid; grid-template-columns: 4rem minmax(0, 1fr) 2.25rem; gap: 0.625rem; align-items: center; padding: 0.625rem 0.375rem; background: transparent; border: 0; border-radius: 0.1875rem; text-align: left; color: var(--ink); }
	.row:hover { transform: none; background: color-mix(in srgb, var(--metal) 6%, transparent); }
	.row.sel { background: color-mix(in srgb, var(--metal) 10%, transparent); }
	.what { display: flex; flex-direction: column; min-width: 0; }
	.name { font: 500 0.875rem/1.3 var(--sans); }
	.meta { margin-top: 0.125rem; font-size: 0.78125rem; line-height: 1.4; color: var(--dim); }
	.meter { height: 0.25rem; border-radius: 0.125rem; background: var(--line); overflow: hidden; }
	.meter i { display: block; height: 100%; background: var(--metal); }
	.quiet { margin: 0.25rem 0 0; color: var(--dim); font-size: 0.8125rem; }
</style>

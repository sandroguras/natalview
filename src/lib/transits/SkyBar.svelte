<script module lang="ts">
	/** `sky_move` is counted once per page visit, the first time the date leaves today. */
	let movedOnce = false;
</script>

<script lang="ts">
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { SKY_MAX_DAY, SKY_MIN_DAY, type SkyState } from './skyState.svelte';
	import { fullDate, jdToDate, monthYear, relativeDay } from './text';

	/**
	 * Under the wheel: the switch between the plain birth chart and the chart with a day's sky around it, and while the
	 * sky is on, the date with its slider, ‹ ›, Play and Today.
	 */
	let { sky, onturnon }: { sky: SkyState; onturnon: () => void } = $props();

	const m = $derived(i18n.m);
	const locale = $derived(i18n.locale);
	const date = $derived(fullDate(locale, jdToDate(sky.jd)));

	function moved(way: 'slider' | 'step' | 'play') {
		if (movedOnce) return;
		movedOnce = true;
		track('sky_move', { way });
	}
	function turnOn() {
		if (sky.on) return;
		sky.turnOn();
		track('sky_on');
		onturnon();
	}
	function setDay(d: number, way: 'slider' | 'step') {
		sky.stop();
		sky.setDay(d);
		if (sky.day !== 0) moved(way);
	}
	function onKey(e: KeyboardEvent) {
		if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
		e.preventDefault();
		setDay(sky.day + (e.key === 'PageUp' ? 30 : -30), 'slider');
	}
	function play() {
		sky.togglePlay();
		if (sky.playing) moved('play');
	}
</script>

<!-- The same drawn chevron as the page's "to the table" button, so it sits in the middle of its box (a ‹ glyph sits low). -->
{#snippet chevron(d: string)}
	<svg viewBox="0 0 24 24" aria-hidden="true"><path {d} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
{/snippet}

<div class="bar">
	<div class="switch" role="group">
		<button type="button" class:on={!sky.on} aria-pressed={!sky.on} onclick={() => sky.turnOff()}>{m.sky.birthChart}</button>
		<button type="button" class:on={sky.on} aria-pressed={sky.on} onclick={turnOn}>{m.sky.withSky}</button>
	</div>
	{#if sky.on}
		<div class="when">
			<p class="date">{date}<span>{relativeDay(locale, sky.day, m.sky.today)}</span></p>
			<div class="row">
				<button type="button" class="step" aria-label={m.sky.prevDay} onclick={() => setDay(sky.day - 1, 'step')}>{@render chevron('M15 6l-6 6 6 6')}</button>
				<input
					type="range" min={SKY_MIN_DAY} max={SKY_MAX_DAY} step="1" value={sky.day}
					aria-label={m.sky.date} aria-valuetext={date}
					oninput={(e) => setDay(+e.currentTarget.value, 'slider')} onkeydown={onKey}
				/>
				<button type="button" class="step" aria-label={m.sky.nextDay} onclick={() => setDay(sky.day + 1, 'step')}>{@render chevron('M9 6l6 6-6 6')}</button>
			</div>
			<p class="ends" aria-hidden="true">
				<span>{monthYear(locale, jdToDate(sky.nowJd + SKY_MIN_DAY))}</span><span>{monthYear(locale, jdToDate(sky.nowJd + SKY_MAX_DAY))}</span>
			</p>
			<div class="buttons">
				<button type="button" onclick={play}>{sky.playing ? m.sky.pause : m.sky.play}</button>
				<button type="button" onclick={() => setDay(0, 'step')}>{m.sky.today}</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.bar { width: 100%; max-width: 26.25rem; margin: 1rem auto 0; }
	/* The site's pill switch (HomeTabs), two parts. */
	.switch { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25rem; padding: 0.25rem; border: 1px solid var(--line); border-radius: 999px; }
	.switch button { min-width: 0; min-height: 2.75rem; padding: 0 0.5rem; display: flex; align-items: center; justify-content: center; border: 1px solid transparent; border-radius: 999px; background: transparent; font: 500 0.875rem var(--sans); color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.switch button:hover { color: var(--ink); transform: none; }
	.switch button.on { background: color-mix(in srgb, var(--metal) 16%, transparent); border-color: var(--metal); color: var(--ink); }
	.switch button:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	.when { margin-top: 1.25rem; }
	.date { margin: 0; text-align: center; font: 400 1.375rem/1.2 var(--serif); }
	.date span { display: block; margin-top: 0.125rem; font: 400 0.75rem var(--sans); color: var(--dim); }
	.row { display: grid; grid-template-columns: 2.75rem 1fr 2.75rem; gap: 0.5rem; align-items: center; margin-top: 0.75rem; }
	.step { width: 2.75rem; height: 2.75rem; padding: 0; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 0.1875rem; background: transparent; color: var(--ink); }
	.step svg { width: 1.125rem; height: 1.125rem; }
	input[type='range'] { width: 100%; height: 2.75rem; margin: 0; accent-color: var(--metal); cursor: pointer; }
	.ends { display: flex; justify-content: space-between; margin: -0.375rem 0 0; padding: 0 3.25rem; font: 400 0.6875rem var(--mono); color: var(--faint); }
	.buttons { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; margin-top: 0.75rem; }
	.buttons button { min-height: 2.75rem; border: 1px solid var(--line); border-radius: 0.1875rem; background: transparent; color: var(--ink); font: 500 0.875rem var(--sans); }
</style>

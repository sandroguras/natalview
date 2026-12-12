<script module lang="ts">
	/** `sky_move` is counted once per page visit, the first time the date leaves today. */
	let movedOnce = false;
</script>

<script lang="ts">
	import { slide } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { SKY_MAX_DAY, SKY_MIN_DAY, type SkyState } from './skyState.svelte';
	import { fullDate, jdToDate, monthYear, relativeDay } from './text';

	/**
	 * Under the wheel: the switch between the plain birth chart and the chart with a day's sky around it, and while the
	 * sky is on, the date with its slider, ‹ ›, Play and Today.
	 */
	let { sky, onturnon, onturnoff }: { sky: SkyState; onturnon: () => void; onturnoff: () => void } = $props();

	const m = $derived(i18n.m);
	const locale = $derived(i18n.locale);
	const date = $derived(fullDate(locale, jdToDate(sky.jd)));

	// A tab left open past midnight, or brought back from the background the next day, moves on to the new today.
	$effect(() => {
		const s = sky;
		const id = setInterval(() => s.refreshNow(), 60_000);
		return () => clearInterval(id);
	});
	const refresh = () => document.visibilityState === 'visible' && sky.refreshNow();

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
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path {d} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
	</svg>
{/snippet}

<svelte:document onvisibilitychange={refresh} />
<svelte:window onpageshow={refresh} onfocus={refresh} />

<div class="bar">
	<div class="switch" role="group">
		<button type="button" class:on={!sky.on} aria-pressed={!sky.on} onclick={onturnoff}>{m.sky.birthChart}</button>
		<button type="button" class:on={sky.on} aria-pressed={sky.on} onclick={turnOn}>{m.sky.withSky}</button>
	</div>
	{#if sky.on}
		<div class="when" transition:slide={{ duration: prefersReducedMotion.current ? 0 : 360 }}>
			<p class="date">{date}<span>{relativeDay(locale, sky.day, m.sky.today)}</span></p>
			<div class="row">
				<button
					type="button"
					class="step"
					aria-label={m.sky.prevDay}
					onclick={() => setDay(sky.day - 1, 'step')}
				>
					{@render chevron('M15 6l-6 6 6 6')}
				</button>
				<input
					type="range"
					min={SKY_MIN_DAY}
					max={SKY_MAX_DAY}
					step="1"
					value={sky.day}
					aria-label={m.sky.date}
					aria-valuetext={date}
					style:--fill="{((sky.day - SKY_MIN_DAY) / (SKY_MAX_DAY - SKY_MIN_DAY)) * 100}%"
					oninput={(e) => setDay(+e.currentTarget.value, 'slider')}
					onkeydown={onKey}
				/>
				<button
					type="button"
					class="step"
					aria-label={m.sky.nextDay}
					onclick={() => setDay(sky.day + 1, 'step')}
				>
					{@render chevron('M9 6l6 6-6 6')}
				</button>
			</div>
			<p class="ends" aria-hidden="true">
				<span>{monthYear(locale, jdToDate(sky.nowJd + SKY_MIN_DAY))}</span><span>
					{monthYear(locale, jdToDate(sky.nowJd + SKY_MAX_DAY))}
				</span>
			</p>
			<div class="buttons">
				<button type="button" onclick={play}>{sky.playing ? m.sky.pause : m.sky.play}</button>
				<button type="button" onclick={() => setDay(0, 'step')}>{m.sky.today}</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.bar {
		width: 100%;
		max-width: 26.25rem;
		margin: 1rem auto 0;
	}
	.switch {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.25rem;
		padding: 0.25rem;
		background: var(--panel);
		border-radius: var(--menu-radius);
	}
	.switch button {
		min-height: 2.75rem;
		padding: 0.375rem 0.5rem;
		border: 0;
		border-radius: var(--control-radius);
		background: transparent;
		font: 600 0.875rem/1.25 var(--sans);
		color: var(--dim);
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.switch button:hover {
		color: var(--ink);
		transform: none;
	}
	.switch button.on {
		background: var(--bg2);
		color: var(--metal);
	}
	.switch button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 1px;
	}
	.when {
		margin-top: 1.25rem;
	}
	.date {
		margin: 0;
		text-align: center;
		font: 400 1.375rem/1.2 var(--serif);
	}
	.date span {
		display: block;
		margin-top: 0.125rem;
		font: 400 0.75rem var(--sans);
		color: var(--dim);
	}
	.row {
		display: grid;
		grid-template-columns: 2.75rem 1fr 2.75rem;
		gap: 0.5rem;
		align-items: center;
		margin-top: 0.75rem;
	}
	.step {
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		display: grid;
		place-items: center;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: transparent;
		color: var(--ink);
	}
	.step svg {
		width: 1.125rem;
		height: 1.125rem;
	}
	/* The site's own slider, the same in every browser and theme: a hairline track, gold up to the thumb. */
	input[type='range'] {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 2.75rem;
		margin: 0;
		background: transparent;
		cursor: pointer;
	}
	input[type='range']::-webkit-slider-runnable-track {
		height: 0.25rem;
		border-radius: 0.125rem;
		background:
			linear-gradient(var(--metal), var(--metal)) 0 / var(--fill, 0%) 100% no-repeat,
			var(--line);
	}
	input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 1.125rem;
		height: 1.125rem;
		margin-top: -0.4375rem;
		border-radius: 50%;
		background: var(--metal);
		border: 2px solid var(--bg);
		box-shadow: 0 0 0 1px var(--metal);
	}
	input[type='range']::-moz-range-track {
		height: 0.25rem;
		border-radius: 0.125rem;
		background: var(--line);
	}
	input[type='range']::-moz-range-progress {
		height: 0.25rem;
		border-radius: 0.125rem;
		background: var(--metal);
	}
	input[type='range']::-moz-range-thumb {
		width: 1.125rem;
		height: 1.125rem;
		border-radius: 50%;
		background: var(--metal);
		border: 2px solid var(--bg);
		box-shadow: 0 0 0 1px var(--metal);
	}
	input[type='range']:focus-visible {
		outline: none;
	}
	input[type='range']:focus-visible::-webkit-slider-thumb {
		box-shadow:
			0 0 0 1px var(--metal),
			0 0 0 0.3125rem color-mix(in srgb, var(--metal) 30%, transparent);
	}
	input[type='range']:focus-visible::-moz-range-thumb {
		box-shadow:
			0 0 0 1px var(--metal),
			0 0 0 0.3125rem color-mix(in srgb, var(--metal) 30%, transparent);
	}
	.ends {
		display: flex;
		justify-content: space-between;
		margin: -0.375rem 0 0;
		padding: 0 3.25rem;
		font: 400 0.6875rem var(--mono);
		color: var(--dim);
	}
	.buttons {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}
	/* Bordered buttons as elsewhere on the page (Download, Share): 600 weight, gold border on hover, gold focus ring. */
	.buttons button {
		min-height: 2.75rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: transparent;
		color: var(--ink);
		font: 600 0.875rem var(--sans);
	}
	.step:hover,
	.buttons button:hover {
		border-color: var(--metal);
		transform: none;
	}
	.step:focus-visible,
	.buttons button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	/* Computers: the bar sits under the wheel in the first screen, so its groups sit a little closer. */
	@media (min-width: 53.76em) and (not ((pointer: coarse) and (max-height: 32em))) {
		.bar {
			margin-top: 0.75rem;
		}
		.when {
			margin-top: 1rem;
		}
		.row,
		.buttons {
			margin-top: 0.5rem;
		}
	}
	/* Phones: more air before the panel card under it. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.bar {
			margin-bottom: 0.5rem;
		}
	}
</style>

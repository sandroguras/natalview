<script lang="ts">
	import { onMount } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Locale } from '$lib/i18n/locales';
	import { buildChart } from '$lib/astro/chart';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { julianDayUT } from '$lib/astro/julian';
	import type { Chart, ChartSettings } from '$lib/astro/types';
	import { totalDuration } from './timeline';

	let {
		sample = $bindable(null),
		elapsed = $bindable(0),
		ready,
		settings
	}: {
		sample: Chart | null;
		elapsed: number;
		ready: boolean;
		settings: ChartSettings;
	} = $props();

	// Keep the prototype's translations out of the production message bundles.
	const replay: Record<Locale, string> = {
		en: 'Replay',
		de: 'Wiederholen',
		es: 'Repetir',
		fr: 'Rejouer',
		it: 'Ripeti',
		ja: '再生',
		pl: 'Powtórz',
		pt: 'Repetir',
		ro: 'Reia',
		ru: 'Повторить',
		tr: 'Tekrarla',
		uk: 'Повторити',
		zh: '重播'
	};
	let date = $state('');
	let input: HTMLInputElement;
	let error = $state('');
	let run = 0;
	let raf = 0;
	export function stop() {
		run++;
		cancelAnimationFrame(raf);
		sample = null;
		elapsed = 0;
	}
	onMount(() => {
		date = new Date(Date.UTC(1950, 0, 1 + Math.floor(Math.random() * 25567))).toISOString().slice(0, 10);
		return stop;
	});

	async function play() {
		if (!input.reportValidity()) return;
		stop();
		const id = run;
		error = '';
		const [year, month, day] = date.split('-').map(Number);
		try {
			await initEphemeris();
			if (id !== run) return;
			const chart = buildChart({
				jdUT: julianDayUT(year, month, day, 12),
				lat: 51.48,
				lon: 0,
				timeKnown: true,
				settings: { ...settings }
			});
			const duration = totalDuration(chart.points.length, chart.aspects.length);
			const requested = performance.now();
			let start: number | undefined;
			function frame(now: number) {
				if (id !== run) return;
				// Replaying a finished chart remounts the WebGL sky. Allow the SVG fallback if WebGL is unavailable.
				if (start === undefined && (ready || now - requested > 1500)) {
					start = now;
					sample = chart;
				}
				if (start !== undefined) {
					const time = now - start;
					if (time >= duration + 1200) {
						stop();
						return;
					}
					elapsed = time >= duration ? Infinity : time;
				}
				raf = requestAnimationFrame(frame);
			}
			raf = requestAnimationFrame(frame);
		} catch {
			if (id === run) error = i18n.m.errors.calculation;
		}
	}
</script>

<div class="preview">
	<input
		bind:this={input}
		type="date"
		required
		min="1800-01-01"
		max="2399-12-31"
		aria-label={i18n.m.sky.date}
		bind:value={date}
		onchange={stop}
	/>
	<button type="button" onclick={play}><span aria-hidden="true">↻</span>{replay[i18n.locale]}</button>
</div>
{#if error}<p role="alert">{error}</p>{/if}

<style>
	.preview {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.25rem;
	}
	input,
	button {
		min-height: 44px;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: var(--panel);
		color: var(--ink);
		font: 500 0.875rem var(--sans);
		padding: 0 0.65rem;
	}
	input {
		min-width: 0;
		max-width: 9.5rem;
	}
	button {
		cursor: pointer;
		display: flex;
		gap: 0.35rem;
		align-items: center;
		color: var(--metal);
	}
	button:hover {
		border-color: var(--metal);
	}
	span {
		font-size: 1.25rem;
	}
	input:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
</style>

<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { createAngleTracks, type Angle } from '$lib/astro/angleTracks';
	import { MINUTE } from '$lib/astro/electionMinutes';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';
	import AnglePlot from './AnglePlot.svelte';

	interface Props {
		chart: Chart;
		moment: number;
		min: number;
		max: number;
		placeZone: string;
		local: boolean;
		choose: (jd: number) => void;
	}
	let { chart, moment, min, max, placeZone, local = $bindable(), choose }: Props = $props();
	const id = $props.id();
	const copy = $derived(i18n.m.angleTracks);
	const locale = $derived(LOCALE_INFO[i18n.locale].intl);
	const tracks = $derived(createAngleTracks(chart));
	const scales = [1, 3, 6, 12, 24, 30, 48];
	const speeds = [1, 10, 60];
	let hours = $state(30);
	let speed = $state(10);
	let angle = $state<Angle>('asc');
	let expanded = $state(false);
	let toggle = $state<HTMLButtonElement>();
	export async function reveal() {
		expanded = true;
		await tick();
		toggle?.focus({ preventScroll: true });
		toggle?.scrollIntoView({ block: 'nearest' });
	}

	let playing = $state(false);
	let previous = $state(0);
	const zone = $derived(local ? placeZone : 'UTC');
	const format = $derived(
		new Intl.DateTimeFormat(locale, {
			timeZone: zone,
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
			timeZoneName: 'shortOffset'
		})
	);
	const speedFormat = $derived(
		new Intl.NumberFormat(locale, { style: 'unit', unit: 'minute-per-second', unitDisplay: 'short' })
	);
	const hourFormat = $derived(new Intl.NumberFormat(locale, { style: 'unit', unit: 'hour', unitDisplay: 'short' }));
	const stamp = $derived(new Date(Math.round((moment - 2440587.5) * 86400000)));
	const index = $derived(scales.indexOf(hours));
	const limits = $derived.by(() => {
		if (!expanded) return null;
		try {
			return {
				earlier: tracks.ingress(moment, angle, -1, min, max),
				later: tracks.ingress(moment, angle, 1, min, max)
			};
		} catch {
			return null;
		}
	});
	onMount(() => {
		// A 30-hour view leaves too little space for sign glyphs on phones.
		if (matchMedia('(max-width: 36em)').matches) hours = 6;
		expanded = matchMedia('(min-width: 68em) and (min-height: 48em)').matches;
		const pause = () => {
			if (document.hidden) playing = false;
		};
		document.addEventListener('visibilitychange', pause);
		return () => document.removeEventListener('visibilitychange', pause);
	});
	function seek(jd: number) {
		playing = false;
		choose(Math.min(max, Math.max(min, jd)));
	}
	function play() {
		previous = moment;
		playing = !playing;
	}
	// A selection in another part of the workspace takes precedence over playback.
	$effect(() => {
		if (!playing) return;
		if (!expanded || moment >= max - 1e-9 || Math.abs(previous - moment) > 1e-9) {
			playing = false;
			return;
		}
		const frames = Math.min(speed, 10);
		const timer = window.setTimeout(() => {
			previous = Math.min(max, moment + (speed / frames) * MINUTE);
			choose(previous);
		}, 1000 / frames);
		return () => window.clearTimeout(timer);
	});
</script>

{#snippet step(to: 'earlier' | 'later', jump: boolean)}
	{@const dir = to === 'earlier' ? -1 : 1}
	{@const target = jump ? limits?.[to] : moment + dir * MINUTE}
	{@const disabled = target == null || target < min - 1e-9 || target > max + 1e-9}
	{@const name = jump ? copy[to] + ' · ' + i18n.m.bodies[angle] : dir === 1 ? copy.forward : copy.back}
	<button
		type="button"
		class:jump
		aria-disabled={disabled}
		aria-label={name}
		title={name}
		onclick={() => {
			if (!disabled && target != null) seek(target);
		}}
	>
		<TimelineChevron {to} />{#if jump}<TimelineChevron {to} />{/if}
	</button>
{/snippet}

<section class="angles" aria-label={copy.title}>
	<div class="tools">
		<button
			class="toggle"
			bind:this={toggle}
			aria-controls={id}
			aria-expanded={expanded}
			title={expanded ? copy.hide : copy.show}
			type="button"
			onclick={() => (expanded = !expanded)}
		>
			<svg aria-hidden="true" viewBox="0 0 24 24">
				<rect x="2" y="4" width="20" height="16" rx="3" /><path d="M2 14h20M9 14v6M16 14v6" />
			</svg>
			AC / MC
		</button>
		<button
			type="button"
			class="clock"
			aria-label={format.format(stamp) + ' · ' + copy.local + ' · ' + placeZone}
			aria-pressed={local}
			title={placeZone}
			disabled={placeZone === 'UTC'}
			onclick={() => (local = !local)}
		>
			<time datetime={stamp.toISOString()}>{format.format(stamp)}</time>
		</button>
		{#if expanded}
			<div class="steps">
				{@render step('earlier', true)}
				{@render step('earlier', false)}
				<button
					type="button"
					class="play"
					aria-label={playing ? copy.pause : copy.play}
					title={playing ? copy.pause : copy.play}
					aria-disabled={moment >= max - 1e-9}
					onclick={() => {
						if (moment < max - 1e-9) play();
					}}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l14 9-14 9z'} />
					</svg>
				</button>
				{@render step('later', false)}
				{@render step('later', true)}
			</div>
			<div class="zoom">
				<button
					type="button"
					aria-label={copy.zoomOut}
					title={copy.zoomOut}
					aria-disabled={index === scales.length - 1}
					onclick={() => {
						if (index < scales.length - 1) hours = scales[index + 1];
					}}
				>
					−
				</button>
				<select aria-label={copy.span} bind:value={hours}>
					{#each scales as n (n)}<option value={n}>{hourFormat.format(n)}</option>{/each}
				</select>
				<button
					type="button"
					aria-label={copy.zoomIn}
					title={copy.zoomIn}
					aria-disabled={index === 0}
					onclick={() => {
						if (index > 0) hours = scales[index - 1];
					}}
				>
					+
				</button>
			</div>
			<select aria-label={copy.speed} title={copy.speed} class="speed" bind:value={speed}>
				{#each speeds as n (n)}<option value={n}>{speedFormat.format(n)}</option>{/each}
			</select>
		{/if}
	</div>
	<div {id}>
		{#if expanded}
			<AnglePlot
				{tracks}
				{moment}
				{min}
				{max}
				{hours}
				{zone}
				{angle}
				select={(value) => (angle = value)}
				choose={seek}
			/>
		{/if}
	</div>
</section>

<style>
	.angles {
		container-type: inline-size;
		background: var(--panel);
		border-top: 2px solid var(--metal);
		padding: 0.25rem 0.5rem 0.375rem;
		box-shadow: 0 -0.375rem 1rem rgb(0 0 0 / 8%);
	}
	.tools,
	.steps,
	.zoom,
	button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
	}
	.tools {
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
	}
	button,
	select {
		min-width: 2.75rem;
		min-height: 2.75rem;
		border: 1px solid transparent;
		border-radius: var(--control-radius);
		background: transparent;
		color: var(--ink);
		font: 500 0.875rem var(--sans);
		padding: 0.25rem;
		cursor: pointer;
	}
	select,
	.toggle,
	.clock {
		border-color: var(--line);
		background: var(--panel);
		padding-inline: 0.5rem;
	}
	.toggle {
		margin-inline-end: auto;
		white-space: nowrap;
	}
	.clock {
		font-variant-numeric: tabular-nums;
	}
	.speed {
		margin-inline-start: auto;
	}
	.toggle[aria-expanded='true'],
	.clock[aria-pressed='true'],
	button:not([aria-disabled='true']):hover {
		color: var(--metal);
		background: var(--glow);
	}
	button:focus-visible,
	select:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 1px;
	}
	button[aria-disabled='true'] {
		opacity: 0.45;
		cursor: default;
	}
	svg {
		width: 1.25rem;
		height: 1.25rem;
	}
	.toggle svg {
		stroke: currentColor;
		stroke-width: 1.6;
		fill: none;
	}
	.play,
	.play:not([aria-disabled='true']):hover {
		color: var(--btn-ink);
		background: var(--metal);
	}
	.play svg {
		fill: currentColor;
	}
	.jump :global(svg + svg) {
		margin-inline-start: -0.875rem;
	}
	@container (max-width:60rem) {
		.tools {
			gap: 0.25rem;
			justify-content: space-between;
		}
		.speed,
		.toggle {
			margin: 0;
		}
	}
	@container (max-width:38rem) {
		.steps {
			width: 100%;
			gap: 0;
		}
		.clock {
			flex: 1;
			font-size: 0.8125rem;
		}
		.zoom {
			min-width: 0;
			gap: 0;
			flex: 1;
		}
		.zoom select {
			flex: 1;
			max-width: 8rem;
		}
		.speed {
			width: 6rem;
		}
		.clock {
			line-height: 1.2;
		}
		.toggle {
			padding-inline: 0.25rem;
		}
		.steps button {
			flex: 1;
			max-width: 4rem;
		}
		.speed,
		.zoom select {
			padding-inline: 0.125rem;
			font-size: 0.8125rem;
		}
	}
</style>

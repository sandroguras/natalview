<script lang="ts">
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import type { Chart, BodyId } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { hourTarget, planetaryHours, surroundingSun } from './planetaryHours';
	import { changeMinute } from './dayWindow';

	let {
		chart,
		moment,
		zone,
		placeZone,
		first,
		last,
		setMinute,
		planet,
		select
	}: {
		chart: Chart;
		moment: number;
		zone: string;
		placeZone: string;
		first: number;
		last: number;
		planet: BodyId | null;
		setMinute: (jd: number) => void;
		select: (id: BodyId) => void;
	} = $props();

	const m = $derived(i18n.m);
	const copy = $derived(m.dayDashboard.observer);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const clock = $derived(
		new Intl.DateTimeFormat(intl, { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
	);
	const stamp = $derived(
		new Intl.DateTimeFormat(intl, {
			timeZone: zone,
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
			timeZoneName: 'shortOffset'
		})
	);
	const date = (jd: number) => new Date(Math.round((changeMinute(jd) - 2440587.5) * 86400000));
	const utcDay = $derived(Math.floor(moment - 0.5) + 0.5);
	const events = $derived.by(() => {
		try {
			return surroundingSun(utcDay, chart.input.lat, chart.input.lon);
		} catch {
			return null;
		}
	});
	const cycle = $derived(events && planetaryHours(events, moment, placeZone));
</script>

<section class="card wide hours">
	<h4>{copy.hour}</h4>
	<p>{copy.place} · {placeZone}</p>
	<p>
		{copy.rise} / {copy.set} · {m.bodies.sun}
		{copy.altitude}
		{new Intl.NumberFormat(intl, {
			style: 'unit',
			unit: 'degree',
			unitDisplay: 'narrow',
			maximumFractionDigits: 3
		}).format(-0.833)}
	</p>
	{#if !events}
		<p role="alert">{m.errors.calculation}</p>
	{:else if cycle}
		{@const current = cycle.current}
		{@const fraction = Math.max(0, (moment - current.start) / (current.end - current.start))}
		<div class="hero">
			<svg viewBox="0 0 90 100" aria-hidden="true">
				<path
					class="frame"
					d="M10 6H80M10 94H80M17 10C17 38 43 41 43 50S17 62 17 90H73C73 62 47 59 47 50S73 38 73 10Z"
				/>
				<path
					class="sand"
					d="M45 46 L{45 - 22 * Math.sqrt(1 - fraction)} {46 - 29 * Math.sqrt(1 - fraction)} h{44 *
						Math.sqrt(1 - fraction)}Z"
				/>
				<path class="sand" d="M22 86Q45 {86 - 32 * fraction} 68 86Z" />
				<path class="flow" d="M45 49V{86 - 16 * fraction}" />
			</svg>
			<div>
				<button
					type="button"
					class="ruler"
					aria-pressed={planet === current.planet}
					onclick={() => select(current.planet)}
				>
					<span class="sym" aria-hidden="true">{BODY_GLYPHS[current.planet].glyph}</span>
					{m.bodies[current.planet]}
				</button>
				<p>{current.number <= 12 ? copy.day : copy.night} · {current.number}/24 · {zone}</p>
				<p>{stamp.formatRange(date(current.start), date(current.end))}</p>
			</div>
		</div>
		{#each [0, 12] as offset (offset)}
			{@const start = cycle.hours[offset].start}
			<h5>{offset === 0 ? copy.rise : copy.set} · {stamp.format(date(start))}</h5>
			<div class="slots">
				{#each cycle.hours.slice(offset, offset + 12) as hour (hour.number)}
					{@const target = hourTarget(hour, first, last)}
					{@const label = m.bodies[hour.planet] + ' · ' + stamp.formatRange(date(hour.start), date(hour.end))}
					<button
						type="button"
						class="slot"
						aria-label={label}
						title={label}
						aria-pressed={hour.number === current.number}
						disabled={target === null}
						onclick={() => {
							if (target !== null) setMinute(target);
						}}
					>
						<span class="sym" aria-hidden="true">{BODY_GLYPHS[hour.planet].glyph}</span>
						<time datetime={date(hour.start).toISOString()}>{clock.format(date(hour.start))}</time>
					</button>
				{/each}
			</div>
		{/each}
	{:else}
		<p>{copy.unavailable}</p>
	{/if}
</section>

<style>
	.hours {
		container-type: inline-size;
		min-width: 0;
		padding: 0.875rem;
		overflow-wrap: anywhere;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
	}
	h4 {
		margin: 0 0 0.625rem;
		font: 500 1.125rem/1.25 var(--serif);
	}
	h5,
	p {
		margin: 0;
		color: var(--dim);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}
	h5 {
		margin: 0.875rem 0 0.5rem;
	}
	.hero {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}
	svg {
		flex: none;
		width: min(25%, 5rem);
		color: var(--metal);
	}
	.frame,
	.flow {
		fill: none;
		stroke: currentcolor;
		stroke-width: 1.5;
	}
	.flow {
		stroke-dasharray: 2 3;
	}
	.sand {
		fill: currentcolor;
	}
	.slots {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.375rem;
	}
	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.25rem;
		color: var(--ink);
		background: transparent;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
	}
	.slot {
		display: grid;
		place-items: center;
		font-size: 0.8125rem;
		font-variant-numeric: tabular-nums;
	}
	.sym {
		color: var(--metal);
		font-size: 1.25rem;
		line-height: 1.1;
	}
	.ruler {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		max-width: 100%;
		padding-inline: 0.625rem;
		margin-bottom: 0.375rem;
		font: 500 1.125rem var(--serif);
	}
	button:hover {
		border-color: var(--metal);
		transform: none;
	}
	button[aria-pressed='true'] {
		background: var(--glow);
		box-shadow: inset 0 -3px var(--metal);
		border-color: var(--metal);
		transform: none;
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	@container (min-width:18rem) {
		.slots {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	@container (min-width:27rem) {
		.slots {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
	@container (min-width:54rem) {
		.slots {
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
	}
</style>

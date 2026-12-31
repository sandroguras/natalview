<script lang="ts">
	import { firdariaAt, firdariaLimit, isDayChart, type FirdariaRuler, type NodeOrder } from '$lib/astro/firdaria';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import { cursorAt, monthStart } from '$lib/astro/profectionCursor';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { GRAHA_GLYPHS } from '$lib/vedic/glyphs';

	interface Props {
		chart: Chart;
		/** Selected UTC Julian day. */
		moment: number;
		/** Pins the shared cursor to a UTC Julian day. */
		choose: (jd: number) => void;
	}
	let { chart, moment, choose }: Props = $props();

	const id = $props.id();
	const m = $derived(i18n.m);
	const copy = $derived(m.firdaria);
	const birth = $derived(chart.input.jdUT);
	const day = $derived(isDayChart(chart));
	let nodes = $state<NodeOrder>('late');

	const cursor = $derived(cursorAt(birth, moment).jd);
	const now = $derived(day === null ? null : firdariaAt(birth, day, nodes, cursor));
	// The shared cursor stops at age 201, part way through the third cycle: offer only what it can reach.
	const limit = $derived(firdariaLimit(birth));
	const majors = $derived(now ? now.majors.filter((period) => period.start < limit) : []);
	const minors = $derived(now ? now.major.minors.filter((period) => period.start < limit) : []);
	const start = $derived(majors.length ? majors[0].start : birth);
	const days = $derived(majors.length ? Math.round(Math.min(limit, majors[majors.length - 1].end) - start) : 1);
	const elapsed = $derived(Math.max(0, Math.floor(cursor - start + 0.000001)));

	const instant = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	const format = $derived(
		new Intl.DateTimeFormat(LOCALE_INFO[i18n.locale].intl, {
			timeZone: 'UTC',
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		})
	);

	function glyph(ruler: FirdariaRuler): string {
		if (ruler === 'north') return BODY_GLYPHS.node.glyph;
		if (ruler === 'south') return GRAHA_GLYPHS.ketu;
		return BODY_GLYPHS[ruler].glyph;
	}

	function name(ruler: FirdariaRuler): string {
		if (ruler === 'north') return copy.north;
		if (ruler === 'south') return copy.south;
		return m.bodies[ruler];
	}
</script>

{#snippet detail(ruler: FirdariaRuler, from: number, to: number)}
	<div class="period" aria-live="polite">
		<strong><span class="sym" aria-hidden="true">{glyph(ruler)}</span> {name(ruler)}</strong>
		<div class="dates">{format.formatRange(instant(from), instant(to))} UTC</div>
	</div>
{/snippet}

{#if now}
	<section class="firdaria" aria-labelledby="{id}-title">
		<div class="head">
			<h3 id="{id}-title">{copy.title}</h3>
			<span class="sect">{day ? copy.day : copy.night}</span>
		</div>

		{#if !day}
			<div class="order" role="group" aria-labelledby="{id}-order">
				<span id="{id}-order">{copy.order}</span>
				<button type="button" aria-pressed={nodes === 'late'} onclick={() => (nodes = 'late')}>
					{copy.late}
				</button>
				<button type="button" aria-pressed={nodes === 'early'} onclick={() => (nodes = 'early')}>
					{copy.early}
				</button>
			</div>
		{/if}

		<div class="track">
			<!-- To scale. The node periods are too narrow for a glyph; the buttons below name all nine. -->
			<div class="bar" aria-hidden="true">
				{#each majors as period (period.start)}
					<span
						class="sym"
						class:active={period.start === now.major.start}
						style:flex-grow={Math.min(limit, period.end) - period.start}
					>
						{#if period.ruler !== 'north' && period.ruler !== 'south'}{glyph(period.ruler)}{/if}
					</span>
				{/each}
			</div>
			<input
				type="range"
				min="0"
				max={days - 1}
				step="1"
				value={elapsed}
				aria-label={copy.title}
				aria-valuetext={format.format(instant(cursor)) +
					' UTC · ' +
					name(now.major.ruler) +
					(now.minor ? ' · ' + name(now.minor.ruler) : '')}
				oninput={(e) => choose(monthStart(start + e.currentTarget.valueAsNumber))}
			/>
		</div>

		<div class="columns">
			<div role="group" aria-labelledby="{id}-major">
				<h4 id="{id}-major">{copy.major}</h4>
				<div class="grid majors">
					{#each majors as period (period.start)}
						{@const ages = period.fromAge + '–' + period.toAge}
						<button
							type="button"
							data-ruler={period.ruler}
							aria-pressed={period.start === now.major.start}
							aria-label={name(period.ruler) + ' · ' + m.profections.age + ' ' + ages}
							onclick={() => choose(monthStart(period.start))}
						>
							<span class="sym" aria-hidden="true">{glyph(period.ruler)}</span>{ages}
						</button>
					{/each}
				</div>
				{@render detail(now.major.ruler, now.major.start, now.major.end)}
			</div>
			{#if now.minor}
				<div role="group" aria-labelledby="{id}-minor">
					<h4 id="{id}-minor">{copy.minor}</h4>
					<div class="grid minors">
						{#each minors as period, i (period.start)}
							<button
								type="button"
								data-ruler={period.ruler}
								aria-pressed={period.start === now.minor.start}
								aria-label={copy.minor + ' ' + (i + 1) + ' · ' + name(period.ruler)}
								onclick={() => choose(monthStart(period.start))}
							>
								<span class="sym" aria-hidden="true">{glyph(period.ruler)}</span>{i + 1}
							</button>
						{/each}
					</div>
					{@render detail(now.minor.ruler, now.minor.start, now.minor.end)}
				</div>
			{/if}
		</div>
		<p>{copy.method}</p>
	</section>
{/if}

<style>
	.firdaria {
		container-type: inline-size;
		margin-top: 1.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--line);
		overflow-wrap: anywhere;
	}
	.head,
	.order,
	.period {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
	}
	h3 {
		margin: 0;
		font: 500 1.375rem/1.2 var(--serif);
	}
	h4 {
		margin: 0 0 0.625rem;
		font-size: 1rem;
	}
	.sect {
		color: var(--metal);
		font: 500 0.9375rem var(--sans);
	}
	.order {
		gap: 0.5rem;
		margin-top: 0.75rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.25rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
	}
	.order button {
		padding-inline: 0.75rem;
	}
	button[aria-pressed='true'],
	button:hover {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	:is(button, input):focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.track {
		margin-block: 1rem;
	}
	.bar {
		display: flex;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: var(--chip-radius);
	}
	.bar span {
		flex: 1 1 0;
		min-width: 0;
		height: 2rem;
		overflow: hidden;
		color: var(--dim);
		line-height: 2rem;
		text-align: center;
	}
	.bar span + span {
		border-left: 1px solid var(--line);
	}
	.bar .active {
		color: var(--metal);
		background: var(--glow);
		box-shadow: inset 0 -0.1875rem var(--metal);
	}
	input {
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 2.75rem;
		margin: 0;
		accent-color: var(--metal);
		cursor: pointer;
	}
	.columns {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.5rem;
	}
	.grid {
		display: grid;
		gap: 0.375rem;
	}
	.majors {
		grid-template-columns: repeat(5, minmax(0, 1fr));
	}
	.minors {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.grid button {
		display: grid;
		place-items: center;
		gap: 0.125rem;
		font: 500 0.8125rem var(--mono);
	}
	.sym {
		font-size: 1.25rem;
	}
	.period {
		margin-top: 0.875rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	.period strong {
		color: var(--ink);
		font-size: 1.0625rem;
	}
	.dates {
		font-variant-numeric: tabular-nums;
	}
	p {
		margin: 1rem 0 0.5rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	@container (max-width: 42rem) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@container (max-width: 20rem) {
		.majors {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>

<script lang="ts">
	import { BODY_GLYPHS, SIGN_GLYPHS } from '$lib/astro/glyphs';
	import { cursorAt, monthStart } from '$lib/astro/profectionCursor';
	import { birthday, MAX_PROFECTION_AGE } from '$lib/astro/profections';
	import { releasingAt, type Lot, type ReleasePeriod } from '$lib/astro/releasing';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';

	interface Props {
		zone: string;
		yearDays: (typeof YEAR_LENGTHS)[number];
		lot: Lot;
		chart: Chart;
		/** Selected UTC Julian day. */
		moment: number;
		/** Pins the shared cursor to a UTC Julian day. */
		choose: (jd: number) => void;
	}
	let { zone, chart, moment, choose, lot = $bindable(), yearDays = $bindable() }: Props = $props();

	const LOTS: readonly Lot[] = ['spirit', 'fortune'];
	const YEAR_LENGTHS = [360, 365.25] as const;
	/** Start captions grow finer with each level, as the periods get shorter. */
	const CAPTIONS: readonly Intl.DateTimeFormatOptions[] = [
		{ year: 'numeric' },
		{ year: 'numeric', month: 'short' },
		{ year: 'numeric', month: 'short', day: 'numeric' },
		{ month: 'short', day: 'numeric', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }
	];

	const id = $props.id();
	const m = $derived(i18n.m);
	const copy = $derived(m.releasing);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const birth = $derived(chart.input.jdUT);

	const cursor = $derived(cursorAt(birth, moment).jd);
	// The shared cursor stops at age 201: offer only the periods it can reach.
	const limit = $derived(birthday(birth, MAX_PROFECTION_AGE + 1));
	const levels = $derived(
		releasingAt(chart, cursor, lot, yearDays).flatMap((level) => {
			const active = level.periods.at(level.active);
			if (level.active < 0 || !active) return [];
			const periods = level.periods.filter((period) => monthStart(period.start) < limit);
			return [{ periods, active, previous: periods[level.active - 1], next: periods[level.active + 1] }];
		})
	);

	const instant = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	const format = $derived(
		new Intl.DateTimeFormat(intl, {
			timeZone: zone,
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hourCycle: 'h23',
			hour: '2-digit',
			minute: '2-digit'
		})
	);
	const captions = $derived(CAPTIONS.map((options) => new Intl.DateTimeFormat(intl, { timeZone: zone, ...options })));
	const number = $derived(new Intl.NumberFormat(intl));

	const range = (period: ReleasePeriod) =>
		format.formatRange(instant(period.start), instant(period.end)) + ' ' + zone;

	function describe(period: ReleasePeriod): string {
		const parts = [m.signs[period.sign], m.bodies[period.ruler], range(period)];
		if (period.bond) parts.push(copy.bond);
		return parts.join(' · ');
	}

	function go(period: ReleasePeriod | undefined) {
		if (period) choose(monthStart(period.start));
	}

	/** Brings the selected period into view by scrolling its own row only, never the page. */
	function reveal(row: HTMLElement, key: () => string) {
		// A string, so a clock tick inside the same period leaves a row the reader has scrolled alone.
		const current = $derived(key());

		function show() {
			const selected = row.querySelector('[aria-pressed="true"]');
			if (!selected || !row.clientWidth) return;
			const box = row.getBoundingClientRect();
			const item = selected.getBoundingClientRect();
			if (item.left >= box.left && item.right <= box.right) return;
			row.scrollLeft += item.left + item.width / 2 - box.left - box.width / 2;
		}

		$effect(() => {
			if (current) show();
		});
		$effect(() => {
			// Also covers a closed disclosure being opened, when the row first gets a width.
			let width = 0;
			const observer = new ResizeObserver(() => {
				if (row.clientWidth === width) return;
				width = row.clientWidth;
				show();
			});
			observer.observe(row);
			return () => observer.disconnect();
		});
	}

	/** Each row is one tab stop; the arrow keys, Home and End move inside it. */
	function move(event: KeyboardEvent & { currentTarget: HTMLButtonElement }) {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const buttons = [...(event.currentTarget.parentElement?.querySelectorAll('button') ?? [])];
		const at = buttons.indexOf(event.currentTarget);
		let to: number;
		if (event.key === 'ArrowRight') to = Math.min(buttons.length - 1, at + 1);
		else if (event.key === 'ArrowLeft') to = Math.max(0, at - 1);
		else if (event.key === 'Home') to = 0;
		else if (event.key === 'End') to = buttons.length - 1;
		else return;
		event.preventDefault();
		buttons[to]?.focus();
	}
</script>

{#snippet step(period: ReleasePeriod | undefined, level: string, to: 'earlier' | 'later')}
	<!-- aria-disabled rather than disabled, so reaching either end does not drop keyboard focus. -->
	<button
		type="button"
		class="step"
		aria-label={[level, copy[to], period && describe(period)].filter(Boolean).join(' · ')}
		aria-disabled={!period}
		onclick={() => go(period)}
	>
		<TimelineChevron {to} />
	</button>
{/snippet}

<section class="releasing" aria-labelledby="{id}-title">
	<h3 id="{id}-title">{copy.title}</h3>

	{#if !levels.length}
		<p>{copy.unknown}</p>
	{:else}
		<div class="options">
			<div class="choice" role="group" aria-labelledby="{id}-title">
				{#each LOTS as value (value)}
					<button type="button" aria-pressed={lot === value} onclick={() => (lot = value)}>
						{copy[value]}
					</button>
				{/each}
			</div>
			<div class="choice" role="group" aria-labelledby="{id}-year">
				<span id="{id}-year">{copy.year}</span>
				{#each YEAR_LENGTHS as value (value)}
					<button type="button" aria-pressed={yearDays === value} onclick={() => (yearDays = value)}>
						{number.format(value)}
						{copy.days}
					</button>
				{/each}
			</div>
		</div>

		{#each levels as { periods, active, previous, next }, i (i)}
			{@const level = copy.level + ' ' + (i + 1)}
			<div class="level" role="group" aria-labelledby="{id}-level-{i}">
				<div class="head">
					<h4 id="{id}-level-{i}">{level}</h4>
					<div class="steps">
						{@render step(previous, level, 'earlier')}
						{@render step(next, level, 'later')}
					</div>
				</div>

				<!-- To scale. Short periods stay blank here; the buttons below name every one. -->
				<div class="bar" aria-hidden="true">
					{#each periods as period (period.start)}
						<span
							class="band"
							class:active={period.start === active.start}
							class:loose={period.bond}
							style:flex-grow={Math.min(limit, period.end) - period.start}
						>
							<span class="label">
								<span class="sym">{SIGN_GLYPHS[period.sign]}</span>
								<span class="name">{m.signs[period.sign]}</span>
							</span>
						</span>
					{/each}
				</div>

				<div
					class="row"
					role="toolbar"
					aria-labelledby="{id}-level-{i}"
					use:reveal={() => [lot, yearDays, periods[0].start, active.start].join()}
				>
					{#each periods as period (period.start)}
						<button
							type="button"
							tabindex={period.start === active.start ? 0 : -1}
							aria-pressed={period.start === active.start}
							aria-label={describe(period)}
							title={describe(period)}
							onclick={() => go(period)}
							onkeydown={move}
						>
							<span class="signs" aria-hidden="true">
								<span class="sym">{SIGN_GLYPHS[period.sign]}</span>
								{#if period.bond}<span class="bond"></span>{/if}
							</span>
							<span aria-hidden="true">{captions[i].format(instant(period.start))}</span>
						</button>
					{/each}
				</div>

				<!-- Below the row, so a longer label never moves the buttons being used. -->
				<div class="period" aria-live="polite" aria-atomic="true">
					<strong>
						<span class="sym" aria-hidden="true">{SIGN_GLYPHS[active.sign]}</span>
						{m.signs[active.sign]}
					</strong>
					<span class="ruler">
						<span class="sym" aria-hidden="true">{BODY_GLYPHS[active.ruler].glyph}</span>
						{m.bodies[active.ruler]}
					</span>
					{#if active.bond}
						<span class="loosed"><span class="bond" aria-hidden="true"></span>{copy.bond}</span>
					{/if}
					<span class="dates">{range(active)}</span>
				</div>
			</div>
		{/each}

		<p class="legend"><span class="bond" aria-hidden="true"></span>{copy.bond}</p>
		<p>{copy.method}</p>
	{/if}
</section>

<style>
	.releasing {
		container-type: inline-size;
		margin-top: 1.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--line);
		overflow-wrap: anywhere;
	}
	h3 {
		margin: 0;
		font: 500 1.375rem/1.2 var(--serif);
	}
	h4 {
		margin: 0;
		font-size: 1rem;
	}
	.options,
	.choice,
	.period {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
	}
	.options {
		gap: 0.75rem 1.5rem;
		margin-top: 0.75rem;
	}
	.choice {
		gap: 0.5rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.25rem 0.75rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
	}
	button[aria-pressed='true'],
	button:not([aria-disabled='true']):hover {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	button:hover {
		transform: none;
	}
	button[aria-disabled='true'] {
		opacity: 0.5;
		cursor: default;
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.level {
		margin-top: 1.25rem;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.5rem;
	}
	.steps {
		display: flex;
		gap: 0.375rem;
	}
	.step {
		display: grid;
		place-items: center;
		padding: 0.25rem;
	}
	.period {
		gap: 0.125rem 0.875rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	.period strong {
		color: var(--ink);
		font-size: 1.0625rem;
	}
	.ruler {
		color: var(--ink);
	}
	.dates {
		font-variant-numeric: tabular-nums;
	}
	.sym {
		font-size: 1.25rem;
		line-height: 1;
	}
	.loosed,
	.legend {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	/* Drawn with a border, so it also shows in forced colors. */
	.bond {
		flex: none;
		width: 0.5rem;
		height: 0.5rem;
		border: 0.25rem solid var(--hard);
		transform: rotate(45deg);
	}
	.bar {
		display: flex;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: var(--chip-radius);
	}
	.band {
		container-type: inline-size;
		flex: 1 1 0;
		min-width: 0;
		height: 1.75rem;
		overflow: hidden;
		color: var(--dim);
	}
	.band + .band {
		border-inline-start: 1px solid var(--line);
	}
	.band.loose {
		border-inline-start: 0.1875rem solid var(--hard);
	}
	.band.active {
		color: var(--metal);
		background: var(--glow);
		box-shadow: inset 0 -0.1875rem var(--metal);
	}
	.label {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		height: 100%;
		font-size: 0.8125rem;
		white-space: nowrap;
	}
	.row {
		display: flex;
		gap: 0.375rem;
		/* Room for the focus ring, which a scrolling box would cut off. */
		padding: 0.375rem 0.25rem 0.5rem;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scrollbar-width: thin;
		scrollbar-color: var(--line) transparent;
	}
	.row button {
		display: grid;
		flex: none;
		place-items: center;
		gap: 0.125rem;
		padding: 0.25rem 0.5rem;
		font: 500 0.8125rem var(--mono);
		white-space: nowrap;
	}
	.signs {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
	p {
		margin: 1rem 0 0.5rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	.legend + p {
		margin-top: 0;
	}
	@container (max-width: 8.5rem) {
		.name {
			display: none;
		}
	}
	@container (max-width: 1.5rem) {
		.label {
			display: none;
		}
	}
</style>

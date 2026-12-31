<script lang="ts">
	import { firdariaLimit, type FirdariaRuler, type NodeOrder } from '$lib/astro/firdaria';
	import { BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { cursorAt, monthStart } from '$lib/astro/profectionCursor';
	import type { Lot } from '$lib/astro/releasing';
	import {
		clampToView,
		momentInView,
		placePeriod,
		timingAt,
		timingRows,
		timingTicks,
		timingViewAt,
		timingViewFrom,
		timingViewHolds,
		TIMING_SCALES,
		TIMING_STEPS,
		type TimingPeriod,
		type TimingRowId,
		type TimingScale,
		type TimingSource,
		type TimingView
	} from '$lib/astro/timingBands';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';
	import { GRAHA_GLYPHS } from '$lib/vedic/glyphs';

	interface Props {
		zone: string;
		chart: Chart;
		/** Selected UTC Julian day. */
		moment: number;
		/** Pins the shared cursor to a UTC Julian day. */
		choose: (jd: number) => void;
		/** The three choices below belong to the detail panels. The defaults match theirs. */
		lot?: Lot;
		/** Releasing year, 360 or 365.25 days. */
		yearDays?: number;
		/** Place of the lunar nodes in a night birth. */
		nodeOrder?: NodeOrder;
	}
	let { zone, chart, moment, choose, lot = 'spirit', yearDays = 360, nodeOrder = 'late' }: Props = $props();

	const UNITS: Readonly<Record<TimingScale, { count: number; unit: string }>> = {
		decade: { count: 10, unit: 'year' },
		year: { count: 1, unit: 'year' },
		month: { count: 1, unit: 'month' },
		week: { count: 1, unit: 'week' },
		day: { count: 1, unit: 'day' }
	};
	const TICK_FORMATS: Readonly<Record<TimingScale, Intl.DateTimeFormatOptions>> = {
		decade: { year: 'numeric' },
		year: { month: 'short' },
		month: { month: 'short', day: 'numeric' },
		week: { weekday: 'short', day: 'numeric' },
		day: { hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }
	};
	/** Pixels: the narrowest useful band, one tick label, and the room a glyph and a name need. */
	const BAND_PX = 4;
	const TICK_PX = 68;
	const GLYPH_PX = 22;
	const NAME_PX = 104;
	/** How far a finger moves sideways before it scrubs. Less is a tap, and up or down scrolls the page. */
	const TOUCH_SLOP = 6;

	const id = $props.id();
	const m = $derived(i18n.m);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const birth = $derived(chart.input.jdUT);
	const limit = $derived(firdariaLimit(birth));
	const source = $derived<TimingSource>({ chart, lot, yearDays, nodeOrder });
	const cursor = $derived(cursorAt(birth, moment).jd);

	let scale = $state<TimingScale>('year');
	/** Width of the bands. Zero while the panel around this one is closed, when nothing is calculated. */
	let width = $state(0);
	/** The view last scrubbed. It stays put until the moment leaves it, so time never slides under the pointer. */
	let held = $state.raw<TimingView | null>(null);

	const view = $derived(
		held && timingViewHolds(held, birth, scale, cursor) ? held : timingViewAt(birth, cursor, scale)
	);
	const span = $derived(view.to - view.from);
	const position = $derived(Math.min(1, Math.max(0, (cursor - view.from) / span)));
	const maxBands = $derived(Math.floor(width / BAND_PX));
	const maxTicks = $derived(Math.max(2, Math.floor(width / TICK_PX)));
	// The bands depend on the view, not on the moment: scrubbing moves the cursor and redraws no rows.
	const rows = $derived(width > 0 ? timingRows(source, view, maxBands) : []);
	const ticks = $derived(width > 0 ? timingTicks(view, maxTicks) : []);
	const current = $derived(timingAt(source, cursor));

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
	const dates = $derived(
		new Intl.DateTimeFormat(intl, { timeZone: zone, year: 'numeric', month: 'short', day: 'numeric' })
	);
	const tickFormat = $derived(new Intl.DateTimeFormat(intl, { timeZone: zone, ...TICK_FORMATS[scale] }));
	const number = $derived(new Intl.NumberFormat(intl));

	function scaleName(value: TimingScale): string {
		const { count, unit } = UNITS[value];
		return new Intl.NumberFormat(intl, { style: 'unit', unit, unitDisplay: 'short' }).format(count);
	}

	const names = $derived<Record<TimingRowId, string>>({
		year: m.profections.title,
		month: m.profections.months,
		major: m.firdaria.major,
		minor: m.firdaria.minor,
		level1: m.releasing.level + ' 1',
		level2: m.releasing.level + ' 2',
		level3: m.releasing.level + ' 3',
		level4: m.releasing.level + ' 4'
	});

	function rulerGlyph(ruler: BodyId | FirdariaRuler): string {
		if (ruler === 'north') return BODY_GLYPHS.node.glyph;
		if (ruler === 'south') return GRAHA_GLYPHS.ketu;
		return BODY_GLYPHS[ruler].glyph;
	}

	function rulerName(ruler: BodyId | FirdariaRuler): string {
		if (ruler === 'north') return m.firdaria.north;
		if (ruler === 'south') return m.firdaria.south;
		return m.bodies[ruler];
	}

	const glyphOf = (period: TimingPeriod) =>
		period.sign === null ? rulerGlyph(period.ruler) : SIGN_GLYPHS[period.sign];
	const nameOf = (period: TimingPeriod) => (period.sign === null ? rulerName(period.ruler) : m.signs[period.sign]);
	const toneOf = (period: TimingPeriod) =>
		period.sign === null ? 'var(--metal2)' : `var(--${elementOf(period.sign)})`;

	function select(jd: number) {
		if (jd !== cursor) choose(jd);
	}

	/** Moves by whole views and keeps the cursor at the same place on screen. */
	function page(direction: -1 | 1) {
		const next = timingViewFrom(birth, view.from + direction * span, scale);
		const jd = clampToView(next, cursor + direction * span);
		held = next;
		select(jd);
	}

	/** The pointer being followed. Not reactive: nothing on screen depends on it. */
	let press: { id: number; x: number; scrubbing: boolean } | null = null;

	function scrub(event: PointerEvent & { currentTarget: HTMLElement }) {
		const box = event.currentTarget.getBoundingClientRect();
		if (box.width) select(momentInView(view, (event.clientX - box.left) / box.width));
	}

	function down(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0 || !event.isPrimary) return;
		held = view;
		press = { id: event.pointerId, x: event.clientX, scrubbing: event.pointerType !== 'touch' };
		event.currentTarget.setPointerCapture(event.pointerId);
		if (press.scrubbing) scrub(event);
	}

	function drag(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (press?.id !== event.pointerId) return;
		if (!press.scrubbing && Math.abs(event.clientX - press.x) < TOUCH_SLOP) return;
		press.scrubbing = true;
		scrub(event);
	}

	function up(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (press?.id !== event.pointerId) return;
		press = null;
		scrub(event);
	}

	/** The browser took the gesture over, to scroll the page. */
	function cancel() {
		press = null;
	}

	function key(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const { arrow, page: leap } = TIMING_STEPS[scale];
		let jd: number;
		if (event.key === 'ArrowRight' || event.key === 'ArrowUp') jd = cursor + arrow;
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') jd = cursor - arrow;
		else if (event.key === 'PageUp') jd = cursor + leap;
		else if (event.key === 'PageDown') jd = cursor - leap;
		else if (event.key === 'Home') jd = view.from;
		else if (event.key === 'End') jd = view.to;
		else return;
		event.preventDefault();
		held = view;
		// Home and End stay in this view. The other keys may leave it, up to either end of the lifetime.
		const bounds = event.key === 'Home' || event.key === 'End' ? view : { scale, from: birth, to: limit };
		select(clampToView(bounds, jd));
	}
</script>

{#snippet caption(text: string)}
	<div class="caption">{text}</div>
{/snippet}

{#snippet rulerChange(label: string, period: TimingPeriod)}
	{@const next = monthStart(period.end)}
	{@const available = period.end < limit && next > cursor}
	<button class="change" type="button" aria-disabled={!available} onclick={() => available && select(next)}>
		<span class="sym" aria-hidden="true" style:color="var(--p-{period.ruler}, var(--metal))">
			{rulerGlyph(period.ruler)}
		</span>
		<span>
			{label} · <strong>{rulerName(period.ruler)}</strong>
			{#if available}
				<span class="boundary">
					<span>{m.releasing.later}</span>
					<time datetime={instant(next).toISOString()}>{format.format(instant(next))} {zone}</time>
				</span>
			{/if}
		</span>
		{#if available}<TimelineChevron to="later" />{/if}
	</button>
{/snippet}

{#if Object.keys(current).length}
	<section class="overview" aria-labelledby="{id}-heading">
		<div class="head">
			<div>
				<h3 id="{id}-heading">{m.profections.overview}</h3>
				<time datetime={instant(cursor).toISOString()}>{format.format(instant(cursor))} {zone}</time>
			</div>
			<div class="scales" role="group" aria-label={m.profections.zoom}>
				{#each TIMING_SCALES as value (value)}
					<button type="button" aria-pressed={scale === value} onclick={() => (scale = value)}>
						{scaleName(value)}
					</button>
				{/each}
			</div>
		</div>
		{#if current.year && current.month}
			<div class="rulers">
				{@render rulerChange(m.profections.ruler, current.year)}
				{@render rulerChange(m.profections.monthRuler, current.month)}
			</div>
		{/if}
		<div class="pager">
			<!-- aria-disabled rather than disabled, so reaching either end does not drop keyboard focus. -->
			<button
				type="button"
				class="step"
				aria-label={m.releasing.earlier + ' · ' + scaleName(scale)}
				aria-disabled={view.from <= birth}
				onclick={() => view.from > birth && page(-1)}
			>
				<TimelineChevron to="earlier" />
			</button>
			<span id="{id}-range" class="range">
				{(scale === 'day' ? format : dates).formatRange(instant(view.from), instant(view.to))}
			</span>
			<button
				type="button"
				class="step"
				aria-label={m.releasing.later + ' · ' + scaleName(scale)}
				aria-disabled={view.to >= limit}
				onclick={() => view.to < limit && page(1)}
			>
				<TimelineChevron to="later" />
			</button>
		</div>

		<div class="plot">
			<div class="axis" aria-hidden="true">
				{#each ticks as tick (tick.jd)}
					<!-- A label too close to the right edge would be cut off. Its line stays. -->
					{#if (1 - tick.left) * width >= TICK_PX * 0.8}
						<span style:left="{tick.left * 100}%">{tickFormat.format(instant(tick.jd))}</span>
					{/if}
				{/each}
			</div>

			{#each rows as row (row.id)}
				{@const now = current[row.id]}
				{#if row.id === 'major'}
					{@render caption(m.firdaria.title)}
				{:else if row.id === 'level1'}
					{@render caption(
						[m.releasing.title, m.releasing[lot], number.format(yearDays) + ' ' + m.releasing.days].join(
							' · '
						)
					)}
				{/if}
				<div class="row">
					<div class="label">
						<span>{names[row.id]}</span>
						<strong>
							{#if now}
								<span class="sym" aria-hidden="true">{glyphOf(now)}</span>
								{nameOf(now)}
								{#if now.bond}
									<span class="bond" role="img" aria-label={m.releasing.bond} title={m.releasing.bond}
									></span>
								{/if}
							{:else}
								–
							{/if}
						</strong>
					</div>
					<div class="track" class:dense={row.dense} aria-hidden="true">
						{#if row.dense}
							<!-- Too fine to tell apart at this scale: only the period in force is drawn. -->
							{@const place = now && placePeriod(now, view)}
							{#if place}
								<span
									class="band active"
									style:left="{place.left * 100}%"
									style:width="{place.width * 100}%"
									style:--tone={toneOf(place)}
								></span>
							{/if}
						{:else}
							{#each row.bands as band (band.start)}
								{@const room = band.width * width}
								<span
									class="band"
									class:active={band.start === now?.start}
									class:opens={band.opens}
									class:loose={band.bond && band.opens}
									style:left="{band.left * 100}%"
									style:width="{band.width * 100}%"
									style:--tone={toneOf(band)}
								>
									{#if room >= GLYPH_PX}<span class="sym">{glyphOf(band)}</span>{/if}
									{#if room >= NAME_PX}<span class="name">{nameOf(band)}</span>{/if}
								</span>
							{/each}
						{/if}
					</div>
				</div>
			{/each}

			<!-- One surface over every row, so all of them share the same scale and the same cursor. -->
			<div
				class="surface"
				role="slider"
				tabindex="0"
				aria-label="{m.form.date} · {m.form.time} ({zone})"
				aria-valuemin={0}
				aria-valuemax={Math.round(span * 1440)}
				aria-valuenow={Math.round((cursor - view.from) * 1440)}
				aria-valuetext={format.format(instant(cursor)) + ' ' + zone}
				bind:clientWidth={width}
				onpointerdown={down}
				onpointermove={drag}
				onpointerup={up}
				onpointercancel={cancel}
				onkeydown={key}
			>
				{#each ticks as tick (tick.jd)}
					<span class="line" style:left="{tick.left * 100}%"></span>
				{/each}
				<span class="cursor" style:left="{position * 100}%"></span>
			</div>
		</div>
	</section>
{/if}

<style>
	.overview {
		container-type: inline-size;
		margin-block: 1rem 1.5rem;
		overflow-wrap: anywhere;
	}
	.head,
	.scales,
	.pager {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.375rem;
	}
	.head {
		justify-content: space-between;
		gap: 0.5rem 1rem;
	}
	h3 {
		margin: 0 0 0.2rem;
		font-size: 1rem;
	}
	time {
		color: var(--metal);
		font: 500 1.125rem/1.25 var(--serif);
		font-variant-numeric: tabular-nums;
	}
	.pager {
		flex-wrap: nowrap;
		justify-content: space-between;
		margin-block: 0.5rem;
	}
	.range {
		min-width: 0;
		color: var(--dim);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
		text-align: center;
	}
	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.25rem 0.625rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
		font-size: 0.875rem;
	}
	.rulers {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
		gap: 0.5rem;
		margin-top: 0.625rem;
	}
	.change {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.5rem;
		text-align: start;
		overflow-wrap: anywhere;
	}
	.change .sym {
		font-size: 1.375rem;
	}
	.boundary {
		display: flex;
		flex-wrap: wrap;
		column-gap: 0.375rem;
		font-size: 0.8125rem;
		color: var(--dim);
		font-variant-numeric: tabular-nums;
	}
	.boundary time {
		font: inherit;
		text-wrap: balance;
	}
	.step {
		display: grid;
		flex: none;
		place-items: center;
		padding: 0.25rem;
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
	.plot {
		--label: 11rem;

		position: relative;
	}
	.axis {
		position: relative;
		height: 1.5rem;
		margin-inline-start: var(--label);
		color: var(--dim);
		font: 500 0.75rem/1.5rem var(--mono);
	}
	.axis span {
		position: absolute;
		padding-inline-start: 0.25rem;
		white-space: nowrap;
	}
	.caption {
		padding-block: 0.625rem 0.25rem;
		color: var(--metal);
		font: 500 0.8125rem/1.25 var(--sans);
	}
	.row {
		display: grid;
		grid-template-columns: var(--label) minmax(0, 1fr);
		align-items: center;
		margin-bottom: 0.25rem;
	}
	.label {
		min-width: 0;
		padding-inline-end: 0.75rem;
		color: var(--dim);
		font-size: 0.75rem;
		line-height: 1.25;
	}
	.label > span {
		display: block;
	}
	.label strong {
		color: var(--ink);
		font-size: 0.875rem;
	}
	.track {
		position: relative;
		height: 2rem;
		overflow: hidden;
		border-radius: var(--chip-radius);
		background: var(--glow);
	}
	.dense {
		background: repeating-linear-gradient(90deg, var(--line) 0 1px, transparent 1px 4px);
	}
	.band {
		position: absolute;
		inset-block: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		box-sizing: border-box;
		overflow: hidden;
		color: var(--dim);
		background: color-mix(in srgb, var(--tone) 14%, transparent);
		font-size: 0.8125rem;
		white-space: nowrap;
	}
	.band.opens {
		border-inline-start: 1px solid var(--line);
	}
	.band.loose {
		border-inline-start: 0.1875rem solid var(--hard);
	}
	.band.active {
		min-width: 2px;
		color: var(--ink);
		background: linear-gradient(
			color-mix(in srgb, var(--tone) 38%, transparent),
			color-mix(in srgb, var(--tone) 22%, transparent)
		);
		box-shadow:
			inset 0 0 0 1px var(--metal),
			inset 0 -0.125rem var(--metal);
	}
	.band.active .sym {
		text-shadow: 0 0 0.5rem var(--tone);
	}
	.sym {
		font-size: 1.0625rem;
		line-height: 1;
	}
	/* Drawn with a border, so it also shows in forced colors. */
	.bond {
		display: inline-block;
		margin-inline-start: 0.25rem;
		border: 0.25rem solid var(--hard);
		transform: rotate(45deg);
	}
	/* The slider spans the plot. Keep text above its cursor without intercepting a drag. */
	.caption,
	.label,
	.axis span {
		z-index: 1;
		background: var(--panel);
		pointer-events: none;
	}
	.caption {
		position: relative;
		width: fit-content;
	}
	.band > span {
		position: relative;
		z-index: 1;
		pointer-events: none;
		text-shadow:
			0 0 3px var(--panel),
			0 0 1px var(--panel);
	}
	.surface {
		position: absolute;
		inset: 0;
		left: var(--label);
		cursor: ew-resize;
		touch-action: pan-y;
		user-select: none;
	}
	.surface:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
		border-radius: var(--chip-radius);
	}
	.line,
	.cursor {
		position: absolute;
		inset-block: 0;
		pointer-events: none;
	}
	.line {
		border-inline-start: 1px solid var(--line);
		opacity: 0.6;
	}
	.cursor {
		width: 2px;
		margin-inline-start: -1px;
		background: var(--metal);
		box-shadow:
			0 0 0 1px var(--panel),
			0 0 0.5rem color-mix(in srgb, var(--metal) 65%, transparent);
	}
	.cursor::before {
		position: absolute;
		top: 0;
		left: 50%;
		width: 0.625rem;
		height: 0.625rem;
		background: var(--metal);
		content: '';
		transform: translate(-50%, -50%) rotate(45deg);
	}
	@container (width > 42rem) {
		.track {
			height: clamp(2rem, 3.75dvh, 2.875rem);
		}
		.band .sym {
			font-size: 1.1875rem;
		}
	}
	@container (max-width: 42rem) {
		.plot {
			--label: 0rem;
		}
		.row {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.125rem;
			margin-bottom: 0.375rem;
		}
		.label {
			display: flex;
			align-items: baseline;
			justify-content: space-between;
			gap: 0.75rem;
			padding-inline-end: 0;
		}
		.track {
			height: 1.75rem;
		}
	}
	@container (max-width: 22rem) {
		.scales {
			display: grid;
			width: 100%;
			grid-template-columns: repeat(5, minmax(2.75rem, 1fr));
			gap: 0.25rem;
		}
		.scales button {
			padding-inline: 0.125rem;
			height: 100%;
			font-size: 0.8125rem;
		}
	}
	@container (max-width: 14.74rem) {
		.scales {
			grid-template-columns: repeat(3, minmax(2.75rem, 1fr));
		}
	}
	@media (forced-colors: active) {
		.cursor,
		.cursor::before {
			background: Highlight;
		}
		.band.active {
			border: 2px solid Highlight;
		}
	}
	/* In a secondary desktop pane, keep all eight tracks and the shared draggable cursor. */
	@container mini-bands (min-width: 16rem) {
		.head,
		.rulers,
		.caption,
		.pager,
		.label strong {
			display: none;
		}
		.plot {
			--label: 8rem;
		}
		.row {
			grid-template-columns: var(--label) minmax(0, 1fr);
			margin-bottom: 0.1875rem;
		}
		.track {
			height: 1.375rem;
		}
		.band .sym {
			font-size: 1.0625rem;
		}
		.label {
			padding-inline-end: 0.5rem;
		}
	}
</style>

<script lang="ts">
	import type { Angle, createAngleTracks } from '$lib/astro/angleTracks';
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	interface Props {
		tracks: ReturnType<typeof createAngleTracks>;
		/** Selected UTC Julian day, on a whole minute. */
		moment: number;
		/** First and last selectable moments, both included. */
		min: number;
		max: number;
		/** Width of the plot in hours. */
		hours: number;
		/** IANA zone for the labels. */
		zone: string;
		angle: Angle;
		select: (angle: Angle) => void;
		choose: (moment: number) => void;
	}
	let { tracks, moment, min, max, hours, zone, angle, select, choose }: Props = $props();

	/** The part of time on screen, in whole minutes since 1970 UTC. */
	interface Domain {
		from: number;
		length: number;
	}

	const ANGLES: readonly Angle[] = ['asc', 'mc'];
	/** Grid steps in minutes. Each one lands on round clock times. */
	const STEPS = [1, 5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440];
	const DAY = 1440;
	/** Pixels: a time label, the finest grid, half a label at an edge, and the room a glyph and a name need. */
	const TICK_PX = 60;
	const GRID_PX = 12;
	const EDGE_PX = 22;
	const GLYPH_PX = 20;
	const NAME_PX = 108;
	/** How far a finger moves sideways before it scrubs. Less is a tap, and up or down scrolls the page. */
	const TOUCH_SLOP = 6;
	const EPOCH_JD = 2440587.5;

	// Whole minutes keep band edges, ticks and choices exact. Julian days carry rounding noise.
	const minuteOf = (jd: number) => Math.round((jd - EPOCH_JD) * DAY);
	const jdOf = (minute: number) => EPOCH_JD + minute / DAY;
	const dateOf = (minute: number) => new Date(minute * 60000);
	const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

	const m = $derived(i18n.m);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	// Dates cannot be formatted from NaN, so a broken input shows the error instead of taking the panel down.
	const valid = $derived([moment, min, max, hours].every(Number.isFinite));
	const first = $derived(valid ? minuteOf(min) : 0);
	const last = $derived(valid ? Math.max(first, minuteOf(max)) : first);
	const now = $derived(valid ? clamp(minuteOf(moment), first, last) : first);

	let width = $state(0);
	/** The view at the start of a drag. Time must not slide under a moving pointer. */
	let frozen = $state.raw<Domain | null>(null);
	/** Pointer position from 0 to 1, so the preview stays right when the view moves under a still mouse. */
	let pointer = $state<number | null>(null);

	const live = $derived.by((): Domain => {
		const length = valid ? Math.max(1, Math.min(Math.round(hours * 60), last - first)) : 1;
		return { from: clamp(now - Math.floor(length / 2), first, Math.max(first, last - length)), length };
	});
	const domain = $derived(frozen ?? live);
	const end = $derived(domain.from + domain.length);

	// Bands and ticks are made for a fixed stretch two views long, and reused until the view leaves it.
	const stretch = $derived(Math.floor(domain.from / domain.length) * domain.length);
	const loadFrom = $derived(Math.max(first, stretch));
	const loadTo = $derived(Math.max(loadFrom + 1, Math.min(last, stretch + 2 * domain.length)));
	const bands = $derived.by(() => {
		if (!valid) return null;
		try {
			const found = tracks.bands(jdOf(loadFrom), jdOf(loadTo));
			const whole = (key: Angle) =>
				found[key].map((band) => ({ start: minuteOf(band.start), end: minuteOf(band.end), sign: band.sign }));
			return { asc: whole('asc'), mc: whole('mc') };
		} catch {
			return null;
		}
	});

	const place = (minute: number) => (minute - domain.from) / domain.length;

	/** Only what is on screen, so a glyph sits in the middle of the visible part of its band. */
	const shown = $derived.by(() => {
		const visible = (key: Angle) =>
			(bands?.[key] ?? [])
				.filter((band) => band.end > domain.from && band.start < end)
				.map((band) => {
					const left = place(Math.max(band.start, domain.from));
					return { ...band, left, width: place(Math.min(band.end, end)) - left };
				});
		return { asc: visible('asc'), mc: visible('mc') };
	});

	function signAt(minute: number, key: Angle): number | null {
		if (!bands) return null;
		const band = bands[key].find((item) => item.start <= minute && minute < item.end);
		if (band) return band.sign;
		// The last minute of the range closes its band, so it has to be asked for.
		try {
			return tracks.signAt(jdOf(minute), key);
		} catch {
			return null;
		}
	}
	const signsAt = (minute: number): Record<Angle, number | null> => ({
		asc: signAt(minute, 'asc'),
		mc: signAt(minute, 'mc')
	});
	const signs = $derived(signsAt(now));
	const preview = $derived.by(() => {
		if (pointer === null) return null;
		const minute = minuteAt(pointer);
		return { minute, left: clamp(place(minute), 0, 1), signs: signsAt(minute) };
	});

	const safeZone = $derived.by(() => {
		try {
			return new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone;
		} catch {
			return 'UTC';
		}
	});
	const stamp = $derived(
		new Intl.DateTimeFormat(intl, {
			timeZone: safeZone,
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
			timeZoneName: 'shortOffset'
		})
	);
	const wallClock = $derived(
		new Intl.DateTimeFormat('en-US', {
			timeZone: safeZone,
			calendar: 'gregory',
			numberingSystem: 'latn',
			year: 'numeric',
			month: 'numeric',
			day: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			second: 'numeric',
			hourCycle: 'h23'
		})
	);
	// Ticks are already wall-clock minutes, so their labels must not be shifted a second time.
	const tickTime = $derived(
		new Intl.DateTimeFormat(intl, { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
	);
	const tickDate = $derived(new Intl.DateTimeFormat(intl, { timeZone: 'UTC', month: 'numeric', day: 'numeric' }));

	/** Minutes the zone's clocks are ahead of UTC. */
	function offsetAt(minute: number): number {
		const part: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {};
		for (const { type, value } of wallClock.formatToParts(dateOf(minute))) part[type] = Number(value);
		const wall = Date.UTC(
			part.year ?? 0,
			(part.month ?? 1) - 1,
			part.day ?? 1,
			part.hour ?? 0,
			part.minute ?? 0,
			part.second ?? 0
		);
		return Math.round(wall / 60000) - minute;
	}

	/** Stretches of one offset each. There are two when the clocks change inside the loaded time. */
	const offsets = $derived.by(() => {
		const before = offsetAt(loadFrom);
		const after = offsetAt(loadTo);
		if (before === after) return [{ from: loadFrom, to: loadTo + 1, offset: before }];
		let low = loadFrom;
		let high = loadTo;
		while (high - low > 1) {
			const middle = Math.floor((low + high) / 2);
			if (offsetAt(middle) === before) low = middle;
			else high = middle;
		}
		return [
			{ from: loadFrom, to: high, offset: before },
			{ from: high, to: loadTo + 1, offset: after }
		];
	});

	const perMinute = $derived(width / domain.length);
	const major = $derived(STEPS.find((step) => step * perMinute >= TICK_PX) ?? DAY);
	const minor = $derived(STEPS.find((step) => step * perMinute >= GRID_PX && major % step === 0) ?? major);
	const ticks = $derived.by(() => {
		if (!width) return [];
		return offsets.flatMap(({ from, to, offset }) => {
			const list: { minute: number; label: string | null; midnight: boolean }[] = [];
			for (let wall = Math.ceil((from + offset) / minor) * minor; wall - offset < to; wall += minor) {
				const midnight = wall % DAY === 0;
				const label = wall % major === 0 ? (midnight ? tickDate : tickTime).format(dateOf(wall)) : null;
				list.push({ minute: wall - offset, label, midnight });
			}
			return list;
		});
	});
	const grid = $derived(ticks.filter((tick) => tick.minute >= domain.from && tick.minute <= end));
	const labels = $derived.by(() => {
		let previous = -Infinity;
		return grid.filter((tick) => {
			const x = place(tick.minute) * width;
			// A clock change can bring two labels together, and one cut off at an edge reads as another time.
			if (tick.label === null || x < EDGE_PX || x > width - EDGE_PX || x - previous < TICK_PX * 0.75)
				return false;
			previous = x;
			return true;
		});
	});

	const glyph = (sign: number | null) => (sign === null ? '–' : SIGN_GLYPHS[sign]);
	const signName = (sign: number | null) => (sign === null ? '–' : m.signs[sign]);
	const spoken = $derived(
		[stamp.format(dateOf(now)), ...ANGLES.map((key) => `${m.bodies[key]} ${signName(signs[key])}`)].join(', ')
	);

	function minuteAt(fraction: number): number {
		return clamp(Math.round(domain.from + fraction * domain.length), first, last);
	}

	function pick(minute: number) {
		const next = clamp(minute, first, last);
		if (valid && next !== now) choose(jdOf(next));
	}

	/** The pointer being followed. Not reactive: nothing on screen depends on it. */
	let press: { id: number; x: number; scrubbing: boolean } | null = null;

	type SurfaceEvent = PointerEvent & { currentTarget: HTMLElement };

	function follow(event: SurfaceEvent) {
		const box = event.currentTarget.getBoundingClientRect();
		if (box.width) pointer = clamp((event.clientX - box.left) / box.width, 0, 1);
	}

	function scrub(event: SurfaceEvent) {
		follow(event);
		if (pointer !== null) pick(minuteAt(pointer));
	}

	function down(event: SurfaceEvent) {
		if (event.button !== 0 || !event.isPrimary) return;
		frozen = live;
		press = { id: event.pointerId, x: event.clientX, scrubbing: event.pointerType !== 'touch' };
		event.currentTarget.setPointerCapture(event.pointerId);
		if (press.scrubbing) scrub(event);
	}

	function move(event: SurfaceEvent) {
		if (!press) {
			if (event.pointerType !== 'touch') follow(event);
			return;
		}
		if (press.id !== event.pointerId) return;
		if (!press.scrubbing && Math.abs(event.clientX - press.x) < TOUCH_SLOP) return;
		press.scrubbing = true;
		scrub(event);
	}

	function up(event: SurfaceEvent) {
		if (press?.id !== event.pointerId) return;
		scrub(event);
		press = null;
		frozen = null;
		if (event.pointerType === 'touch') pointer = null;
	}

	/** The browser took the gesture over, to scroll the page. */
	function cancel(event: SurfaceEvent) {
		if (press?.id !== event.pointerId) return;
		press = null;
		frozen = null;
		pointer = null;
	}

	function leave() {
		if (!press) pointer = null;
	}

	function key(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		let next: number;
		if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = now + 1;
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = now - 1;
		else if (event.key === 'PageUp') next = now + 60;
		else if (event.key === 'PageDown') next = now - 60;
		else if (event.key === 'Home') next = domain.from;
		else if (event.key === 'End') next = end;
		else return;
		event.preventDefault();
		pick(next);
	}
</script>

{#if !bands}<p role="alert">{m.errors.calculation}</p>{/if}
<div class="plot" role="group" aria-label={m.angleTracks.title}>
	<div class="axis" aria-hidden="true">
		{#each labels as tick (tick.minute)}
			<span class:midnight={tick.midnight} style:left="{place(tick.minute) * 100}%">{tick.label}</span>
		{/each}
	</div>

	{#each ANGLES as row (row)}
		<div class="row" class:active={angle === row}>
			<button
				type="button"
				aria-pressed={angle === row}
				aria-label="{m.bodies[row]} · {signName(signs[row])}"
				onclick={() => select(row)}
			>
				<span>{m.bodies[row]}</span>
				<span class="sym" aria-hidden="true">{glyph(signs[row])}</span>
			</button>
			<div class="track" aria-hidden="true">
				{#each shown[row] as band (band.start)}
					{@const room = band.width * width}
					<span
						class="band"
						class:odd={band.sign % 2 === 1}
						class:opens={band.start > domain.from}
						class:current={band.start <= now && now < band.end}
						style:left="{band.left * 100}%"
						style:width="{band.width * 100}%"
						style:--tone="var(--{elementOf(band.sign)})"
					>
						{#if room >= GLYPH_PX}<span class="sym">{SIGN_GLYPHS[band.sign]}</span>{/if}
						{#if room >= NAME_PX}<span class="name">{m.signs[band.sign]}</span>{/if}
					</span>
				{/each}
			</div>
		</div>
	{/each}

	<!-- One surface over both rows, so they share the same scale and the same cursor. -->
	<div
		class="surface"
		role="slider"
		tabindex="0"
		aria-label={m.angleTracks.title}
		aria-orientation="horizontal"
		aria-valuemin={0}
		aria-valuemax={last - first}
		aria-valuenow={now - first}
		aria-valuetext={spoken}
		bind:clientWidth={width}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={cancel}
		onlostpointercapture={cancel}
		onpointerleave={leave}
		onkeydown={key}
	>
		{#each grid as tick (tick.minute)}
			<span
				class="line"
				class:major={tick.label !== null}
				class:midnight={tick.midnight}
				style:left="{place(tick.minute) * 100}%"
			></span>
		{/each}
		{#if preview}
			<span class="ghost" style:left="{preview.left * 100}%"></span>
		{/if}
		<span class="cursor" style:left="{clamp(place(now), 0, 1) * 100}%"></span>
		{#if preview}
			<!-- Shifted by its own share of the width, so it never leaves the plot. -->
			<span
				class="tip"
				aria-hidden="true"
				style:left="{preview.left * 100}%"
				style:transform="translateX({preview.left * -100}%)"
			>
				<strong>{stamp.format(dateOf(preview.minute))}</strong>
				{#each ANGLES as row (row)}
					<span class="reading">
						{m.bodies[row]}
						<span class="sym">{glyph(preview.signs[row])}</span>
						{signName(preview.signs[row])}
					</span>
				{/each}
			</span>
		{/if}
	</div>
</div>

<style>
	p {
		margin: 0.25rem 0;
		color: var(--hard);
		font-size: 0.875rem;
	}
	.plot {
		--label: 3rem;

		position: relative;
		isolation: isolate;
		min-width: 0;
	}
	.axis {
		position: relative;
		height: 1.5rem;
		margin-left: var(--label);
		color: var(--dim);
		font: 500 0.75rem/1.5rem var(--mono);
		font-variant-numeric: tabular-nums;
	}
	.axis span {
		position: absolute;
		white-space: nowrap;
		transform: translateX(-50%);
	}
	.axis .midnight {
		color: var(--metal);
	}
	.row {
		display: grid;
		grid-template-columns: var(--label) minmax(0, 1fr);
		height: 2.75rem;
	}
	.row + .row {
		margin-top: 0.25rem;
	}
	button {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.125rem;
		min-width: 2.75rem;
		height: 2.75rem;
		margin-right: 0.25rem;
		padding: 0;
		overflow: hidden;
		color: var(--dim);
		background: transparent;
		border: 1px solid transparent;
		font: 600 0.75rem/1 var(--sans);
		transition: none;
	}
	button:hover {
		color: var(--metal);
		transform: none;
	}
	button[aria-pressed='true'] {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 1px;
	}
	.track {
		position: relative;
		overflow: hidden;
		border-radius: var(--chip-radius);
		background: var(--glow);
	}
	.active .track {
		box-shadow: 0 0 0 1px var(--metal2);
	}
	.band {
		position: absolute;
		inset-block: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		overflow: hidden;
		color: var(--dim);
		background: color-mix(in srgb, var(--tone) 12%, transparent);
		font-size: 0.8125rem;
		white-space: nowrap;
	}
	.band.odd {
		background: color-mix(in srgb, var(--tone) 20%, transparent);
	}
	.band.opens {
		border-left: 1px solid color-mix(in srgb, var(--tone) 55%, transparent);
	}
	.band.current {
		color: var(--ink);
		background: color-mix(in srgb, var(--tone) 32%, transparent);
	}
	.sym {
		font-size: 1.0625rem;
		line-height: 1;
	}
	/* The slider covers the rows. Names stay above its lines without catching the pointer. */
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
		outline-offset: 1px;
		border-radius: var(--chip-radius);
	}
	.line,
	.ghost,
	.cursor {
		position: absolute;
		top: 1.5rem;
		bottom: 0;
		pointer-events: none;
	}
	.line {
		border-left: 1px solid var(--line);
		opacity: 0.35;
	}
	.line.major {
		opacity: 0.8;
	}
	.line.midnight {
		border-color: var(--metal2);
	}
	.ghost {
		border-left: 1px dashed var(--metal);
	}
	.cursor {
		z-index: 2;
		width: 2px;
		margin-left: -1px;
		background: var(--metal);
		box-shadow: 0 0 0 1px var(--panel);
	}
	.cursor::before {
		position: absolute;
		top: 0;
		left: 50%;
		width: 0.5rem;
		height: 0.5rem;
		background: var(--metal);
		content: '';
		transform: translate(-50%, -50%) rotate(45deg);
	}
	.tip {
		position: absolute;
		bottom: 100%;
		z-index: 3;
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 0.75rem;
		width: max-content;
		max-width: 100%;
		padding: 0.375rem 0.625rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--metal);
		border-radius: var(--chip-radius);
		box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 20%);
		font: 500 0.8125rem/1.35 var(--sans);
		pointer-events: none;
	}
	.tip strong {
		color: var(--metal);
		font-variant-numeric: tabular-nums;
	}
	.reading {
		white-space: nowrap;
	}
	@media (forced-colors: active) {
		.cursor,
		.cursor::before {
			background: Highlight;
			forced-color-adjust: none;
		}
		button[aria-pressed='true'] {
			border-color: Highlight;
		}
	}
</style>

<script lang="ts">
	import { SPANS } from './timingOptions';
	import { PLANETS, type Planet } from '$lib/astro/electionTypes';
	import { BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { createTunnelTracks } from '$lib/astro/tunnelTracks';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	interface Props {
		zone: string;
		days: (typeof SPANS)[number];
		planet: BodyId | null;
		chart: Chart;
		/** Selected UTC minute, as a Julian day. It is the near rim of the tunnel. */
		moment: number;
		/** First and last selectable moments, both included. */
		min: number;
		max: number;
		choose: (jd: number) => void;
	}
	let { days = $bindable(), zone, planet = $bindable(), chart, moment, min, max, choose }: Props = $props();

	interface Spot {
		/** Depth from 0 at the near rim to 1 at the far end. */
		t: number;
		lon: number;
	}
	interface Hoop {
		/** Whole days after the selected moment. */
		day: number;
		jd: number;
		date: Date;
		month: boolean;
		enabled: boolean;
		x: number;
		y: number;
		r: number;
		scale: number;
	}

	const SIGNS = Array.from({ length: 12 }, (_, sign) => sign);
	const EPOCH_JD = 2440587.5;
	const DAY = 1440;
	/** How fast the tunnel narrows. The far hoop is 1 / (1 + DEPTH) of the near one. */
	const DEPTH = 3.2;
	const FAR = 1 / (1 + DEPTH);
	/** Radii as shares of the hoop: the zodiac band, the first planet's lane, the lane step and the planet glyphs. */
	const BAND = 0.8;
	const LANE = 0.76;
	const LANE_STEP = 0.018;
	const GLYPH = 0.44;
	/** Each path is cut into pieces by depth, which get thinner and fainter. */
	const PIECES = 6;
	const ARC = 6;
	/** Pixels: room for the dates under the hoops, between two dates, and at the right edge. */
	const LABEL_ROOM = 22;
	const LABEL_GAP = 58;
	const LABEL_EDGE = 28;
	/** A press that moves less than this picks a hoop. More is a turn. */
	const SLOP = 6;

	const minuteOf = (jd: number) => Math.round((jd - EPOCH_JD) * DAY);
	const jdOf = (minute: number) => EPOCH_JD + minute / DAY;
	const turn = (degrees: number) => ((degrees % 360) + 360) % 360;
	const scaleAt = (t: number) => 1 / (1 + DEPTH * t);

	const id = $props.id();
	const m = $derived(i18n.m);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);

	let rotation = $state(0);
	let width = $state(0);
	let height = $state(0);
	let hovered = $state<Planet | null>(null);
	let focused = $state<Planet | null>(null);
	const pinned = $derived(PLANETS.find((body) => body === planet) ?? null);
	/** The hoop under the pointer or the keyboard focus, by its day. */
	let aimed = $state<number | null>(null);
	let dragging = $state(false);
	const active = $derived(hovered ?? focused ?? pinned);

	const tracks = $derived(createTunnelTracks(chart));
	const samples = $derived.by(() => {
		if (![moment, min, max].every(Number.isFinite)) return null;
		try {
			const found = tracks(moment, days);
			const whole = found.every(
				(sample) => Number.isFinite(sample.jd) && PLANETS.every((_, i) => Number.isFinite(sample.longitudes[i]))
			);
			return found.length > 1 && whole ? found : null;
		} catch {
			return null;
		}
	});

	/** Longitudes joined along the shorter arc, with extra points so a fast Moon still draws a round spiral. */
	const lines = $derived.by(() =>
		PLANETS.map((body, index) => {
			const spots: Spot[] = [];
			let last: Spot | null = null;
			for (const sample of samples ?? []) {
				const t = (sample.jd - moment) / days;
				const lon = sample.longitudes[index];
				if (!last) {
					last = { t, lon };
					spots.push(last);
					continue;
				}
				const from: Spot = last;
				const delta = turn(lon - from.lon + 180) - 180;
				const parts = Math.max(1, Math.ceil(Math.abs(delta) / ARC));
				for (let part = 1; part <= parts; part++) {
					last = { t: from.t + ((t - from.t) * part) / parts, lon: from.lon + (delta * part) / parts };
					spots.push(last);
				}
			}
			return { body, lane: LANE - index * LANE_STEP, spots };
		})
	);

	/** Near hoop on the left, vanishing point beyond the right edge. */
	const view = $derived.by(() => {
		const r = Math.max(0, Math.min((height - LABEL_ROOM) / 2 - 3, width * 0.3));
		const x = r + 3;
		const y = (height - LABEL_ROOM) / 2;
		const farX = width - r * FAR - 6;
		return { r, x, y, vanishX: (farX - x * FAR) / (1 - FAR) };
	});
	const centerX = (scale: number) => view.vanishX + (view.x - view.vanishX) * scale;

	/** Aries starts on the left and the signs run counterclockwise, as on the wheels. */
	function project(t: number, lon: number, share: number) {
		const scale = scaleAt(t);
		const angle = ((180 + lon + rotation) * Math.PI) / 180;
		const r = view.r * scale * share;
		return { x: centerX(scale) + r * Math.cos(angle), y: view.y - r * Math.sin(angle) };
	}
	const at = (t: number, lon: number, share: number) => {
		const point = project(t, lon, share);
		return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
	};

	const paths = $derived(
		lines.map(({ body, lane, spots }) => {
			const pieces = Array.from({ length: PIECES }, () => '');
			let whole = '';
			let previous = '';
			for (const spot of spots) {
				const point = at(spot.t, spot.lon, lane);
				const piece = Math.max(0, Math.min(PIECES - 1, Math.floor(spot.t * PIECES)));
				if (pieces[piece]) pieces[piece] += `L${point}`;
				else pieces[piece] = previous ? `M${previous}L${point}` : `M${point}`;
				whole += `${whole ? 'L' : 'M'}${point}`;
				previous = point;
			}
			return { body, whole, pieces };
		})
	);

	/** Where the planets are at the selected moment. Close glyphs are moved apart and keep a line to their dot. */
	const marks = $derived.by(() => {
		if (!samples) return [];
		const list = lines.map(({ body, lane, spots }) => ({
			body,
			lane,
			lon: spots[0].lon,
			place: turn(spots[0].lon)
		}));
		list.sort((a, b) => a.place - b.place);
		const gap = Math.min(32, view.r ? ((view.r > 140 ? 24 : 15) / (view.r * GLYPH)) * (180 / Math.PI) : 32);
		for (let pass = 0; pass < 60; pass++) {
			let moved = false;
			for (let i = 0; i < list.length; i++) {
				const a = list[i];
				const next = (i + 1) % list.length;
				const b = list[next];
				const short = gap - (b.place + (next === 0 ? 360 : 0) - a.place);
				if (short <= 0.01) continue;
				a.place -= short / 2;
				b.place += short / 2;
				moved = true;
			}
			if (!moved) break;
		}
		return list.map(({ body, lane, lon, place }) => ({
			body,
			dot: project(0, lon, lane),
			glyph: project(0, place, GLYPH)
		}));
	});

	const signs = $derived(
		SIGNS.map((sign) => {
			const lon = sign * 30;
			const outer = view.r.toFixed(1);
			const inner = (view.r * BAND).toFixed(1);
			return {
				sign,
				band:
					`M${at(0, lon, 1)}A${outer} ${outer} 0 0 0 ${at(0, lon + 30, 1)}` +
					`L${at(0, lon + 30, BAND)}A${inner} ${inner} 0 0 1 ${at(0, lon, BAND)}Z`,
				// A fixed longitude is a straight line in perspective.
				seam: `M${at(0, lon, 1)}L${at(1, lon, 1)}`,
				glyph: project(0, lon + 15, (1 + BAND) / 2)
			};
		})
	);

	/** Daily hoops in the short view, weekly ones in the middle view, and the first of each month in every view. */
	const dayOfMonth = $derived(new Intl.DateTimeFormat('en', { timeZone: zone, day: 'numeric' }));
	const hoops = $derived.by(() => {
		if (!samples) return [];
		const every = days === 30 ? 1 : days === 90 ? 7 : 0;
		const list: Hoop[] = [];
		for (let day = 1; day <= days; day++) {
			const minute = minuteOf(moment) + day * DAY;
			const date = new Date(minute * 60000);
			const month = dayOfMonth.format(date) === '1';
			if (!month && (!every || day % every !== 0)) continue;
			const jd = jdOf(minute);
			const scale = scaleAt(day / days);
			list.push({
				day,
				jd,
				date,
				month,
				enabled: jd >= min - 1e-9 && jd <= max + 1e-9,
				x: centerX(scale),
				y: view.y,
				r: view.r * scale,
				scale
			});
		}
		return list;
	});
	const aim = $derived(hoops.find((hoop) => hoop.day === aimed && hoop.enabled) ?? null);

	/** Month starts get their date first. The others fill the space that is left. */
	const labels = $derived.by(() => {
		const chosen: Hoop[] = [];
		for (const hoop of [...hoops.filter((item) => item.month), ...hoops.filter((item) => !item.month)]) {
			if (hoop.x > width - LABEL_EDGE || hoop.x - view.x < Math.max(LABEL_GAP * 1.25, view.r * 0.85)) continue;
			if (chosen.every((other) => Math.abs(other.x - hoop.x) >= LABEL_GAP)) chosen.push(hoop);
		}
		return chosen.sort((a, b) => a.day - b.day);
	});

	const fullDate = $derived(
		new Intl.DateTimeFormat(intl, { timeZone: zone, year: 'numeric', month: 'short', day: 'numeric' })
	);
	const shortDate = $derived(
		new Intl.DateTimeFormat(
			intl,
			days === 365 ? { timeZone: zone, month: 'short' } : { timeZone: zone, month: 'short', day: 'numeric' }
		)
	);
	const dayCount = $derived(new Intl.NumberFormat(intl, { style: 'unit', unit: 'day', unitDisplay: 'narrow' }));
	const dayName = $derived(new Intl.NumberFormat(intl, { style: 'unit', unit: 'day', unitDisplay: 'long' }));
	const degrees = $derived(new Intl.NumberFormat(intl, { style: 'unit', unit: 'degree', unitDisplay: 'narrow' }));
	const now = $derived(Number.isFinite(moment) ? new Date(minuteOf(moment) * 60000) : null);
	const heading = $derived(Math.round(turn(rotation)) % 360);

	/** The highlighted planet with its sign at the near and the far end. */
	const readout = $derived.by(() => {
		const spots = lines.find((line) => line.body === active)?.spots;
		if (!active || !spots?.length) return null;
		const signAt = (spot: Spot) => m.signs[Math.floor(turn(spot.lon) / 30) % 12];
		const from = signAt(spots[0]);
		const to = signAt(spots[spots.length - 1]);
		return { name: m.bodies[active], range: from === to ? from : `${from} → ${to}` };
	});

	function pick(hoop: Hoop | null) {
		if (!hoop?.enabled) return;
		aimed = null;
		choose(Math.max(min, Math.min(max, hoop.jd)));
	}

	/** The pointer being followed. Not reactive: nothing on screen depends on it. */
	let press: { id: number; x: number; y: number; from: number; direction: number } | null = null;

	type SurfaceEvent = PointerEvent & { currentTarget: HTMLElement };

	function hoopAt(event: SurfaceEvent): Hoop | null {
		const box = event.currentTarget.getBoundingClientRect();
		const x = event.clientX - box.left;
		const y = event.clientY - box.top;
		let best: Hoop | null = null;
		let distance = event.pointerType === 'touch' ? 22 : 10;
		for (const hoop of hoops) {
			const off = Math.abs(Math.hypot(x - hoop.x, y - hoop.y) - hoop.r);
			if (hoop.enabled && off < distance) {
				best = hoop;
				distance = off;
			}
		}
		return best;
	}

	function down(event: SurfaceEvent) {
		if (event.button !== 0 || !event.isPrimary) return;
		// The wall under the pointer follows it, so the lower half turns the other way.
		const upper = event.clientY - event.currentTarget.getBoundingClientRect().top < view.y;
		press = { id: event.pointerId, x: event.clientX, y: event.clientY, from: rotation, direction: upper ? -1 : 1 };
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function move(event: SurfaceEvent) {
		if (!press) {
			if (event.pointerType !== 'touch') aimed = hoopAt(event)?.day ?? null;
			return;
		}
		if (press.id !== event.pointerId) return;
		const across = event.clientX - press.x;
		if (!dragging && Math.hypot(across, event.clientY - press.y) < SLOP) return;
		dragging = true;
		aimed = null;
		if (view.r) rotation = press.from + (press.direction * across * 180) / (Math.PI * view.r);
	}

	function up(event: SurfaceEvent) {
		if (press?.id !== event.pointerId) return;
		const tapped = !dragging;
		press = null;
		dragging = false;
		if (tapped) pick(hoopAt(event));
	}

	/** The browser took the gesture over, to scroll the page. */
	function cancel(event: SurfaceEvent) {
		if (press?.id !== event.pointerId) return;
		press = null;
		dragging = false;
		aimed = null;
	}

	function leave() {
		if (!press) aimed = null;
	}

	function key(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (event.key === 'ArrowRight' || event.key === 'ArrowUp') rotation += 5;
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') rotation -= 5;
		else if (event.key === 'PageUp') rotation += 30;
		else if (event.key === 'PageDown') rotation -= 30;
		else if (event.key === 'Home') rotation = 0;
		else return;
		event.preventDefault();
	}
</script>

<section class="tunnel" class:large={view.r > 140} aria-label={m.tunnel.title}>
	<div class="head">
		<span class="title">{m.tunnel.title}</span>
		<div class="spans" role="group" aria-label={m.tunnel.span}>
			{#each SPANS as span (span)}
				<button
					type="button"
					aria-pressed={days === span}
					aria-label={dayName.format(span)}
					onclick={() => {
						days = span;
						aimed = null;
					}}
				>
					{dayCount.format(span)}
				</button>
			{/each}
		</div>
		<button
			type="button"
			class="reset"
			aria-label={m.tunnel.reset}
			title={m.tunnel.reset}
			aria-disabled={heading === 0}
			onclick={() => (rotation = 0)}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4v5h5M5.5 9a8 8 0 1 1-1.4 5" /></svg>
		</button>
	</div>

	<div class="stage" bind:clientWidth={width} bind:clientHeight={height}>
		{#if !samples}
			<p role="status">{m.tunnel.unavailable}</p>
		{:else}
			<div
				class="surface"
				class:dragging
				class:aiming={aim !== null}
				role="slider"
				tabindex="0"
				aria-label={m.tunnel.rotate}
				aria-describedby="{id}-help"
				aria-valuemin={0}
				aria-valuemax={359}
				aria-valuenow={heading}
				aria-valuetext={degrees.format(heading)}
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={cancel}
				onlostpointercapture={cancel}
				onpointerleave={leave}
				onkeydown={key}
			>
				{#if view.r > 0}
					<svg {width} {height} aria-hidden="true">
						<defs>
							<radialGradient id="{id}-depth">
								<stop offset="0" stop-color="var(--metal)" stop-opacity="0.22" />
								<stop offset="1" stop-color="var(--metal)" stop-opacity="0" />
							</radialGradient>
						</defs>
						<!-- Light from the far end. -->
						<circle cx={centerX(FAR)} cy={view.y} r={view.r * 0.75} fill="url(#{id}-depth)" />

						{#each signs as { sign, seam } (sign)}
							<path class="seam" d={seam} style:--tone="var(--{elementOf(sign)})" />
						{/each}
						<circle class="hoop end" cx={centerX(FAR)} cy={view.y} r={view.r * FAR} />
						{#each hoops as hoop (hoop.day)}
							<circle
								class="hoop"
								class:month={hoop.month}
								class:off={!hoop.enabled}
								cx={hoop.x}
								cy={hoop.y}
								r={hoop.r}
								stroke-width={(hoop.month ? 1.5 : 0.8) * (0.4 + 0.6 * hoop.scale)}
							/>
						{/each}

						{#each signs as { sign, band, glyph } (sign)}
							<g style:--tone="var(--{elementOf(sign)})">
								<path class="band" d={band} />
								<text class="sym sign" x={glyph.x} y={glyph.y}>{SIGN_GLYPHS[sign]}</text>
							</g>
						{/each}
						<circle class="rim" cx={view.x} cy={view.y} r={view.r} />
						<circle class="rim inner" cx={view.x} cy={view.y} r={view.r * BAND} />

						{#each paths as { body, pieces } (body)}
							<g
								class="path"
								class:faded={active !== null && active !== body}
								class:lit={active === body}
								style:--c="var(--p-{body})"
							>
								{#each pieces as d, piece (piece)}
									{@const scale = scaleAt((piece + 0.5) / PIECES)}
									{#if d}
										<path
											class="halo"
											{d}
											stroke-width={1.5 + 6 * scale}
											opacity={0.06 + 0.16 * scale}
										/>
										<path
											class="core"
											{d}
											stroke-width={0.6 + 1.5 * scale}
											opacity={0.45 + 0.55 * scale}
										/>
									{/if}
								{/each}
							</g>
						{/each}

						{#if aim}
							<circle class="aim" cx={aim.x} cy={aim.y} r={aim.r} />
						{/if}

						<!-- Wide invisible strokes. The slow planets come last, so the Moon's spiral does not cover them. -->
						{#each paths as { body, whole } (body)}
							<path
								role="presentation"
								class="hit"
								d={whole}
								onpointerenter={(event) => {
									if (event.pointerType !== 'touch' && !dragging) hovered = body;
								}}
								onpointerleave={() => (hovered = null)}
							/>
						{/each}

						{#each marks as { body, dot, glyph } (body)}
							<g
								class="mark"
								class:faded={active !== null && active !== body}
								class:lit={active === body}
								style:--c="var(--p-{body})"
							>
								<line x1={dot.x} y1={dot.y} x2={glyph.x} y2={glyph.y} />
								<circle cx={dot.x} cy={dot.y} r="2.75" />
								<text class="sym" x={glyph.x} y={glyph.y}>{BODY_GLYPHS[body].glyph}</text>
							</g>
						{/each}
					</svg>
				{/if}
			</div>

			{#if view.r > 0}
				{#if now}
					<time
						class="now"
						datetime={now.toISOString()}
						style:left="{view.x}px"
						style:top="{view.y + view.r + LABEL_ROOM}px"
					>
						{fullDate.format(now)}
					</time>
				{/if}
				{#each labels as hoop (hoop.day)}
					<button
						type="button"
						class="date"
						class:month={hoop.month}
						disabled={!hoop.enabled}
						aria-label="{fullDate.format(hoop.date)} {zone}"
						style:left="{hoop.x}px"
						style:top="{hoop.y + hoop.r + LABEL_ROOM}px"
						onclick={() => pick(hoop)}
						onpointerenter={() => (aimed = hoop.day)}
						onpointerleave={() => (aimed = null)}
						onfocus={() => (aimed = hoop.day)}
						onblur={() => (aimed = null)}
					>
						{shortDate.format(hoop.date)}
					</button>
				{/each}
				{#if aim}
					<!-- Shifted by its own share of the width, so it never leaves the stage. -->
					<span
						class="tip"
						aria-hidden="true"
						style:left="{aim.x}px"
						style:top="{aim.y + aim.r + LABEL_ROOM}px"
						style:transform="translate({(aim.x / width) * -100}%, -100%)"
					>
						{fullDate.format(aim.date)}
						{zone}
					</span>
				{/if}
			{/if}
		{/if}
	</div>

	{#if samples}
		<div class="foot">
			<div class="planets">
				{#each PLANETS as body (body)}
					<button
						type="button"
						class:lit={active === body}
						aria-pressed={pinned === body}
						aria-label={m.bodies[body]}
						title={m.bodies[body]}
						style:--c="var(--p-{body})"
						onclick={() => (planet = pinned === body ? null : body)}
						onpointerenter={(event) => {
							if (event.pointerType !== 'touch') hovered = body;
						}}
						onpointerleave={() => (hovered = null)}
						onfocus={(event) => {
							// A tap or click also focuses. Only the keyboard should highlight without pinning.
							if (event.currentTarget.matches(':focus-visible')) focused = body;
						}}
						onblur={() => (focused = null)}
					>
						<span class="sym" aria-hidden="true">{BODY_GLYPHS[body].glyph}</span>
					</button>
				{/each}
			</div>
			<!-- Both texts share one cell, so the height stays the same when a planet is highlighted. -->
			<div class="info">
				<span id="{id}-help" class:hidden={readout !== null}>{m.tunnel.help}</span>
				<span class="readout" class:hidden={readout === null}>
					{#if readout}<strong>{readout.name}</strong> {readout.range}{/if}
				</span>
			</div>
		</div>
	{/if}
</section>

<style>
	/* Each planet's colour, as on the astrocartography map. */
	.tunnel {
		--p-sun: #f2c14e;
		--p-moon: #d9d9e6;
		--p-mercury: #9fd27f;
		--p-venus: #f392b4;
		--p-mars: #ff6b4a;
		--p-jupiter: #e5a45a;
		--p-saturn: #bfae8e;
		--p-uranus: #4fd3db;
		--p-neptune: #7b97f7;
		--p-pluto: #c68cf2;
		--target: 2.75rem;

		position: relative;
		container-type: inline-size;
		min-width: 0;
	}
	:global(:root[data-theme='light']) .tunnel {
		--p-sun: #875a00;
		--p-moon: #5d5d73;
		--p-mercury: #336b21;
		--p-venus: #b8345f;
		--p-mars: #c0341a;
		--p-jupiter: #9c5815;
		--p-saturn: #6f6044;
		--p-uranus: #0c6a73;
		--p-neptune: #2b49b8;
		--p-pluto: #7737a8;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}
	.title {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
		font: 500 1.0625rem/1.15 var(--serif);
	}
	.spans {
		display: flex;
	}
	button {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: var(--target);
		min-height: var(--target);
		padding: 0 0.375rem;
		color: var(--dim);
		background: transparent;
		border: 1px solid transparent;
		font: 500 0.8125rem/1 var(--sans);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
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
	.reset[aria-disabled='true'] {
		opacity: 0.45;
		cursor: default;
	}
	.reset svg {
		width: 1.125rem;
		height: 1.125rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.stage {
		position: relative;
		height: var(--tunnel-height, 11.5rem);
		min-width: 0;
	}
	.stage p {
		margin: 0;
		padding-top: 4rem;
		color: var(--dim);
		font-size: 0.875rem;
		text-align: center;
	}
	.surface {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: var(--chip-radius);
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
	}
	.surface.aiming {
		cursor: pointer;
	}
	.surface.dragging {
		cursor: grabbing;
	}
	.surface:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 1px;
	}
	.surface svg {
		display: block;
	}
	.surface path,
	.surface circle,
	.surface line,
	.surface text {
		pointer-events: none;
	}
	.seam {
		stroke: var(--tone);
		stroke-width: 0.7;
		opacity: 0.3;
	}
	.hoop {
		fill: none;
		stroke: var(--metal2);
		opacity: 0.4;
	}
	.hoop.month {
		stroke: var(--metal);
		opacity: 0.85;
	}
	.hoop.end {
		stroke-width: 0.6;
	}
	.hoop.off {
		stroke-dasharray: 2 4;
		opacity: 0.2;
	}
	.band {
		fill: color-mix(in srgb, var(--tone) 20%, var(--panel));
		stroke: color-mix(in srgb, var(--tone) 50%, transparent);
		stroke-width: 0.6;
	}
	.rim {
		fill: none;
		stroke: var(--metal);
		stroke-width: 1.5;
	}
	.rim.inner {
		stroke-width: 0.75;
		opacity: 0.7;
	}
	.surface text {
		text-anchor: middle;
		dominant-baseline: central;
	}
	.sign {
		fill: var(--tone);
		font-size: 0.8125rem;
	}
	.halo,
	.core,
	.hit {
		fill: none;
		stroke: var(--c);
		stroke-linejoin: round;
	}
	.path.lit .core {
		stroke-width: 2.75;
		opacity: 1;
	}
	.path.lit .halo {
		opacity: 0.35;
	}
	.path.faded {
		opacity: 0.32;
	}
	.surface .hit {
		stroke: transparent;
		stroke-width: 10;
		pointer-events: stroke;
	}
	.aim {
		fill: var(--glow);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.mark line {
		stroke: var(--c);
		stroke-width: 0.75;
		opacity: 0.55;
	}
	.mark circle {
		fill: var(--c);
		stroke: var(--panel);
		stroke-width: 1;
	}
	.mark text {
		fill: var(--c);
		stroke: var(--panel);
		stroke-width: 3;
		stroke-linejoin: round;
		paint-order: stroke;
		font-size: 1rem;
	}
	.mark.lit text {
		font-size: 1.25rem;
	}
	.large .sign {
		font-size: 1.375rem;
	}
	.large .mark text {
		font-size: 1.5rem;
	}
	.large .mark.lit text {
		font-size: 1.75rem;
	}
	.mark.faded {
		opacity: 0.6;
	}
	.now,
	.date,
	.tip {
		position: absolute;
		font: 500 0.75rem/1.125rem var(--sans);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		transform: translate(-50%, -100%);
	}
	.now {
		color: var(--metal);
		pointer-events: none;
	}
	/* The target reaches up over the hoop. The date stays under it. */
	.date {
		align-items: flex-end;
		padding: 0 0.125rem;
		border: 0;
	}
	.date:hover {
		transform: translate(-50%, -100%);
	}
	.date.month {
		color: var(--ink);
	}
	.date:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.tip {
		z-index: 1;
		padding: 0 0.375rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--metal);
		border-radius: var(--chip-radius);
		pointer-events: none;
	}
	.planets {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
	}
	.planets button {
		padding: 0;
		color: var(--c);
	}
	.planets .sym {
		font-size: 1.125rem;
	}
	.planets .lit,
	.planets button[aria-pressed='true'] {
		color: var(--c);
		background: var(--glow);
		border-color: var(--c);
	}
	.info {
		display: grid;
		align-items: center;
		min-width: 0;
		color: var(--dim);
		font-size: 0.75rem;
		line-height: 1.25;
	}
	.info > span {
		grid-area: 1 / 1;
		min-width: 0;
	}
	.readout {
		font-size: 0.8125rem;
	}
	.readout strong {
		color: var(--ink);
		font-weight: 600;
	}
	.hidden {
		visibility: hidden;
	}
	@container (max-width: 22rem) {
		.head {
			flex-wrap: wrap;
		}
		.title {
			flex-basis: 100%;
		}
		.spans {
			flex: 1;
		}
		.spans button {
			flex: 1;
		}
	}
	@container (min-width: 28.5rem) {
		.planets {
			grid-template-columns: repeat(10, minmax(0, 1fr));
		}
	}
	/* The tunnel narrows to the right, which leaves the upper corner free for the controls. */
	@container (min-width: 32rem) {
		.head {
			position: absolute;
			top: 0;
			right: 0;
			z-index: 1;
			justify-content: flex-end;
			max-width: calc(100% - 13rem);
			pointer-events: none;
		}
		.head button {
			pointer-events: auto;
		}
		.title {
			flex: 0 1 auto;
			margin-right: 0.375rem;
		}
		.stage {
			height: var(--tunnel-height, 12.5rem);
		}
		.foot {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			align-items: center;
			gap: 0.75rem;
		}
		.planets {
			grid-template-columns: repeat(10, auto);
		}
	}
	/* Compact controls where a mouse is used. Touch keeps the full targets. */
	@media (min-width: 48em) and (hover: hover) and (pointer: fine) {
		.tunnel {
			--target: 2rem;
		}
		.date {
			min-height: 1.25rem;
		}
	}
</style>

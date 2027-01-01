<script lang="ts">
	import { formatDegMin, formatLon, formatOrb } from '$lib/astro/format';
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { PLANETS } from '$lib/astro/electionTypes';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { polar, spreadLabels } from '$lib/wheel/geometry';
	import { timingContacts } from './timingContacts';
	import { layerSectors, type Layer } from './wheelLayers';
	import WheelLayers from './WheelLayers.svelte';
	import { FIT, LEVELS, arrowPan, isDrag, panBy, reveal, toWheel, viewOf, zoomBy, type Zoom } from './wheelZoom';

	interface Props {
		natal: Chart;
		moving: Chart;
		/** Names the moving chart: the sky, the progressed or the directed one. */
		label: string;
		planet: BodyId | null;
		chosenKey: string | null;
		/** Always a planet of the moving chart. */
		onPick: (id: BodyId) => void;
		/** Rings around the wheel, each once, from the innermost outwards. None leaves the wheel as it is. */
		layers: Layer[];
		/** Selected UTC minute, as a Julian day. */
		moment: number;
		/** IANA time zone. */
		zone: string;
		birthDate?: string;
	}
	let {
		natal,
		moving,
		label,
		planet,
		chosenKey = $bindable(),
		onPick,
		layers,
		moment,
		zone,
		birthDate
	}: Props = $props();

	const id = $props.id();

	type Spot = [number, number];

	/** The moving ring holds PLANETS alone: the moving chart's own angles are not part of this comparison. */
	const NATAL_IDS: BodyId[] = [...PLANETS, 'asc', 'mc'];

	/**
	 * Radii in the 1000-unit wheel of polar(). Aspect lines run from the hub (moving) to a circle just inside it
	 * (natal), so that even an exact conjunction has a line to see and to tap.
	 */
	const R = { outer: 490, sign: 457, dial: 424, moving: 368, divider: 322, natal: 274, hub: 226, inner: 190 };
	/** Degrees between neighbouring glyphs: their discs stay apart on each ring. */
	const GAP = { moving: 11.5, natal: 14 };
	/** How far from a glyph or a line, in CSS pixels, a tap still picks it. The nearest one wins. */
	const REACH = { glyph: 28, line: 14 };
	/** Radii of the discs behind the glyphs. Enlarged, a disc can be wider than the reach and still counts whole. */
	const DISC = { moving: 36, natal: 32 };
	/** The space between the wheel and its first layer. It holds the followed planet's pointer. */
	const MOAT = 14;
	const TONES: Record<Layer, string> = {
		gates: 'var(--metal)',
		numerology: 'var(--dim)',
		chinese: 'var(--fire)',
		hebrew: 'var(--water)',
		vedic: 'var(--earth)',
		tarot: 'var(--air)'
	};

	const m = $derived(i18n.m);
	const f = (n: number) => n.toFixed(1);

	/** Both rings share the birth chart's orientation. Without a birth time, 0° Aries is on the left. */
	const asc = $derived(natal.points.find((p) => p.id === 'asc')?.lon ?? 0);
	const at = $derived((lon: number, r: number): Spot => polar(lon, r, asc));

	const signs = $derived(
		SIGN_GLYPHS.map((glyph, i) => ({
			glyph,
			element: elementOf(i),
			from: at(i * 30, R.dial),
			to: at(i * 30, R.outer),
			mid: at(i * 30 + 15, R.sign)
		}))
	);
	const ticks = $derived(
		Array.from({ length: 72 }, (_, i) => ({
			from: at(i * 5, R.dial),
			to: at(i * 5, R.dial - (i % 2 ? 7 : 13))
		}))
	);

	/** Glyphs give way to their neighbours. The mark, the lead's start and the dot keep the true longitude. */
	function ring(chart: Chart, ids: readonly BodyId[], key: 'moving' | 'natal') {
		const points = ids.flatMap((id) => chart.points.find((p) => p.id === id) ?? []);
		const spots = spreadLabels(
			points.map((p) => p.lon),
			GAP[key]
		);
		const [edge, lead, dot] = key === 'moving' ? [R.dial, R.moving + 36, R.hub] : [R.hub, R.natal - 33, R.inner];
		return points.map((p, i) => ({
			id: p.id,
			mark: at(p.lon, edge),
			lead: at(spots[i], lead),
			spot: at(spots[i], R[key]),
			dot: at(p.lon, dot),
			name: `${m.bodies[p.id]}, ${formatDegMin(p.lon)} ${m.signs[p.sign]}`
		}));
	}
	const movingRing = $derived(ring(moving, PLANETS, 'moving'));
	const natalRing = $derived(ring(natal, NATAL_IDS, 'natal'));

	const axes = $derived(
		natal.points
			.filter((p) => p.id === 'asc' || p.id === 'mc')
			.map((p) => ({
				id: p.id,
				ends: [p.lon, p.lon + 180].map((lon) => ({ from: at(lon, R.hub), to: at(lon, R.dial) }))
			}))
	);

	/** Closest first. The lines and the list hold the same contacts: those with both ends on the wheel. */
	const contacts = $derived(
		timingContacts(natal, moving).flatMap((contact) => {
			const from = movingRing.find((b) => b.id === contact.moving)?.dot;
			const to = natalRing.find((b) => b.id === contact.natal)?.dot;
			if (!from || !to) return [];
			// The Moon moves up to 15° in a day, so without a birth time its orb is only approximate.
			const approx = contact.natal === 'moon' && !natal.input.timeKnown ? '≈' : '';
			return [
				{
					...contact,
					key: `${contact.moving}-${contact.natal}-${contact.type}`,
					tone: ASPECT_TONE[contact.type],
					from,
					to,
					orbText: m.reading.orb(`${approx}${formatOrb(contact.orb)}`)
				}
			];
		})
	);
	type Line = (typeof contacts)[number];

	/** A body without a place on the moving ring (a node, an angle) emphasizes nothing. */
	const active = $derived(movingRing.some((b) => b.id === planet) ? planet : null);
	/** The one contact picked here. It counts only while its planet is the chosen one and the aspect holds. */

	const chosen = $derived(contacts.find((c) => c.key === chosenKey && c.moving === active) ?? null);
	let previewKey = $state<string | null>(null);
	const preview = $derived(contacts.find((c) => c.key === previewKey));
	const strong = $derived(preview ? [preview] : chosen ? [chosen] : contacts.filter((c) => c.moving === active));
	const partners = $derived(new Set(strong.map((c) => c.natal)));

	const norm = (lon: number) => ((lon % 360) + 360) % 360;

	/** Kept apart from the planet and the size of the wheel: neither changes the sectors. */
	const divisions = $derived.by(() => {
		const locale = LOCALE_INFO[i18n.locale].intl;
		return layers.map((layer) => ({
			layer,
			sectors: layerSectors(layer, natal, moment, zone, locale, birthDate)
		}));
	});

	/** The layers follow the chosen moving planet, or else the Sun. */
	const followed = $derived<BodyId>(active ?? 'sun');
	const pointer = $derived(moving.points.find((p) => p.id === followed)?.lon ?? null);

	/** The same rings in another order are the same set. */
	const ringSet = $derived([...layers].sort().join());
	/** Scrubbing or reordering keeps a manual selection. A different planet or ring set starts a fresh inspection. */
	let inspection = $derived({ planet: followed, ringSet, picks: {} as Partial<Record<Layer, string>> });

	const details = $derived(
		divisions.map(({ layer, sectors }) => {
			const current = pointer === null ? -1 : sectors.findIndex((s) => norm(pointer - s.start) < s.span);
			// A leap month can move every later month to a different slot.
			const pick = sectors.findIndex((sector) => sector.label === inspection.picks[layer]);
			const picked = pick === current ? -1 : pick;
			const index = picked < 0 ? current : picked;
			return {
				layer,
				tone: TONES[layer],
				sectors,
				current,
				picked,
				index,
				sector: index < 0 ? null : sectors[index]
			};
		})
	);

	const available = $derived(divisions.filter((d) => d.sectors.length).length);
	const band = $derived(available > 3 ? 38 : 44);
	/** Half the side of the drawing. The centre stays at 500, so the wheel itself keeps its coordinates. */
	const half = $derived(available ? R.outer + MOAT + band * available + 4 : 500);
	const rings = $derived(
		details
			.filter((d) => d.sectors.length)
			.map((d, i) => ({
				...d,
				inner: R.outer + MOAT + band * i,
				outer: R.outer + MOAT + band * (i + 1)
			}))
	);
	let dialWidth = $state(0);

	let zoom = $state.raw<Zoom>(FIT);
	/** Zero where the controls are hidden, as in the small pane. The wheel is whole there, and the zoom waits. */
	let controlsWidth = $state(0);
	const shown = $derived(controlsWidth ? zoom : FIT);
	const zoomed = $derived(shown.step > 0);
	/** The visible part of the drawing. The drawing itself, the hit testing and the lettering all go by it. */
	const view = $derived(viewOf(shown, half));
	const unit = $derived(view.size / (dialWidth || 480));
	const percent = $derived(new Intl.NumberFormat(LOCALE_INFO[i18n.locale].intl, { style: 'percent' }));

	type WheelPointer = PointerEvent & { currentTarget: SVGSVGElement };
	let press: { id: number; x: number; y: number; from: Zoom } | null = null;
	let dragging = $state(false);
	/** The click that ends a drag is not a choice. */
	let dragged = false;

	function changeZoom(steps: number) {
		press = null;
		dragging = false;
		zoom = zoomBy(shown, half, steps);
	}
	function fit() {
		press = null;
		dragging = false;
		zoom = FIT;
	}

	/** At fit nothing is captured or prevented, so a swipe over the wheel scrolls the page. */
	function down(event: WheelPointer) {
		if (!event.isPrimary) return;
		dragged = false;
		press =
			zoomed && event.button === 0
				? { id: event.pointerId, x: event.clientX, y: event.clientY, from: shown }
				: null;
	}
	function move(event: WheelPointer) {
		if (press?.id !== event.pointerId) return;
		// Released outside the wheel before it became a drag.
		if (!event.buttons) {
			press = null;
			dragging = false;
			return;
		}
		if (!dragging) {
			if (!isDrag(event.clientX - press.x, event.clientY - press.y, event.pointerType)) return;
			// Only now: capturing on the press would take the click away from the planets.
			event.currentTarget.setPointerCapture(event.pointerId);
			dragging = true;
			dragged = true;
			// From here on, so that the wheel doesn't jump by the distance that made it a drag.
			press = { ...press, x: event.clientX, y: event.clientY };
			return;
		}
		zoom = panBy(press.from, half, (press.x - event.clientX) * unit, (press.y - event.clientY) * unit);
	}
	function release(event: WheelPointer) {
		if (press?.id !== event.pointerId) return;
		press = null;
		dragging = false;
	}
	/** Runs before the handlers of the wheel and of its planets. */
	function afterDrag(event: MouseEvent) {
		if (!dragged) return;
		dragged = false;
		// A click without a pointer, from a screen reader, never ends a drag.
		if (event.detail > 0) event.stopPropagation();
	}
	function panKey(event: KeyboardEvent) {
		if (!zoomed || event.defaultPrevented) return;
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const by = arrowPan(event.key, view);
		if (!by) return;
		event.preventDefault();
		zoom = panBy(shown, half, ...by);
	}
	/** Tabbing to a planet outside the view brings it in. */
	function focusGlyph(event: FocusEvent & { currentTarget: SVGGElement }, spot: Spot) {
		if (zoomed && event.currentTarget.matches(':focus-visible')) zoom = reveal(shown, half, spot, DISC.moving + 8);
	}

	/** Picking the followed planet's own sector makes the layer follow it again. */
	function pickSector(layer: Layer, index: number) {
		const at = { ...inspection.picks };
		const row = details.find((d) => d.layer === layer);
		if (!row?.sectors[index]) return;
		if (index === row.current) delete at[layer];
		else at[layer] = row.sectors[index].label;
		inspection = { ...inspection, picks: at };
	}
	const degree = (lon: number) => `${formatDegMin(lon)} ${m.signs[formatLon(lon).sign]}`;

	function pickPlanet(id: BodyId) {
		chosenKey = null;
		onPick(id);
	}
	function pickContact(contact: Line) {
		chosenKey = contact.key;
		onPick(contact.moving);
	}
	/** A natal point leads to its contact with the chosen planet, or else to its closest one. */
	function pickNatal(id: BodyId) {
		const own = contacts.filter((c) => c.natal === id);
		const contact = own.find((c) => c.moving === active) ?? own[0];
		if (contact) pickContact(contact);
	}

	function nearest<T>(items: T[], distance: (item: T) => number, reach: number): T | undefined {
		let best = reach;
		let found: T | undefined;
		for (const item of items) {
			const d = distance(item);
			if (d <= best) {
				best = d;
				found = item;
			}
		}
		return found;
	}
	function toSegment(x: number, y: number, [ax, ay]: Spot, [bx, by]: Spot) {
		const dx = bx - ax;
		const dy = by - ay;
		const length = dx * dx + dy * dy;
		const t = length ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length)) : 0;
		return Math.hypot(x - ax - t * dx, y - ay - t * dy);
	}

	/** One handler for the whole wheel, so that on a small one the nearest target wins, not the last one drawn. */
	function pickAt(event: MouseEvent & { currentTarget: SVGSVGElement }) {
		const box = event.currentTarget.getBoundingClientRect();
		if (!box.width) return;
		const unit = view.size / box.width;
		const [x, y] = toWheel(view, box, event.clientX, event.clientY);
		const radius = Math.hypot(x - 500, y - 500);
		// Before the glyphs: on a small wheel their reach would extend over the layers.
		if (rings.length && radius > R.outer) {
			const ring = rings.find((r) => radius <= r.outer);
			// The inverse of polar().
			const lon = asc - 180 + (Math.atan2(500 - y, x - 500) * 180) / Math.PI;
			const index = ring?.sectors.findIndex((s) => norm(lon - s.start) < s.span) ?? -1;
			if (ring && index >= 0) pickSector(ring.layer, index);
			return;
		}
		if (radius <= R.hub) {
			const line = nearest(contacts, (c) => toSegment(x, y, c.from, c.to), REACH.line * unit);
			if (line) pickContact(line);
			return;
		}
		const glyph = nearest(
			[
				...movingRing.map((b) => ({ id: b.id, spot: b.spot, pick: pickPlanet })),
				...natalRing.map((b) => ({ id: b.id, spot: b.spot, pick: pickNatal }))
			],
			(b) => Math.hypot(b.spot[0] - x, b.spot[1] - y),
			Math.max(REACH.glyph * unit, DISC.natal)
		);
		glyph?.pick(glyph.id);
	}
	/** A click on the glyph itself, also from a screen reader, needs no search. The discs never overlap. */
	function pressGlyph(event: MouseEvent, id: BodyId) {
		event.stopPropagation();
		pickPlanet(id);
	}
	function keyGlyph(event: KeyboardEvent, id: BodyId) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		pickPlanet(id);
	}
</script>

{#snippet stroke(line: Line, layer: string)}
	<line class={layer} x1={f(line.from[0])} y1={f(line.from[1])} x2={f(line.to[0])} y2={f(line.to[1])} />
	{#if line.type === 'conjunction'}
		<!-- A conjunction's line is very short, so a ring marks it too. -->
		<circle class={layer} cx={f((line.from[0] + line.to[0]) / 2)} cy={f((line.from[1] + line.to[1]) / 2)} r="24" />
	{/if}
{/snippet}

<div class="connections" style:--growth={(half / 500).toFixed(3)}>
	<div class="layout" class:layered={details.length > 0}>
		<figure>
			<figcaption>
				<span class="key outside"><span class="swatch" aria-hidden="true"></span>{label}</span>
				<span class="key inside"><span class="swatch" aria-hidden="true"></span>{m.returns.natal}</span>
			</figcaption>
			<div class="dial" bind:clientWidth={dialWidth}>
				<!-- For the keyboard, the moving planets are buttons, every contact is in the list and each layer has a menu. -->
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<svg
					class="wheel"
					class:zoomed
					class:dragging
					viewBox="{view.x} {view.y} {view.size} {view.size}"
					role="group"
					aria-label="{label} · {m.returns.natal}"
					aria-describedby={zoomed ? `${id}-pan` : undefined}
					onclickcapture={afterDrag}
					onclick={pickAt}
					onkeydown={panKey}
					onpointerdown={down}
					onpointermove={move}
					onpointerup={release}
					onpointercancel={release}
				>
					{#if rings.length}
						<WheelLayers {rings} {asc} {unit} {pointer} edge={R.outer} />
					{/if}
					<g aria-hidden="true">
						<circle class="face" cx="500" cy="500" r={R.outer} />
						<circle
							class="band"
							cx="500"
							cy="500"
							r={(R.divider + R.hub) / 2}
							stroke-width={R.divider - R.hub}
						/>
						<g class="rings">
							{#each [R.dial, R.divider, R.hub] as r (r)}
								<circle cx="500" cy="500" {r} />
							{/each}
							<circle class="inner" cx="500" cy="500" r={R.inner} />
							{#each ticks as tick}
								<line x1={f(tick.from[0])} y1={f(tick.from[1])} x2={f(tick.to[0])} y2={f(tick.to[1])} />
							{/each}
							{#each signs as sign}
								<line x1={f(sign.from[0])} y1={f(sign.from[1])} x2={f(sign.to[0])} y2={f(sign.to[1])} />
							{/each}
						</g>
						{#each axes as axis (axis.id)}
							{#each axis.ends as end}
								<line
									class="axis"
									x1={f(end.from[0])}
									y1={f(end.from[1])}
									x2={f(end.to[0])}
									y2={f(end.to[1])}
								/>
							{/each}
						{/each}
						{#each signs as sign}
							<text class="sym sign" x={f(sign.mid[0])} y={f(sign.mid[1])} fill="var(--{sign.element})">
								{sign.glyph}
							</text>
						{/each}

						<g class="lines" class:quiet={strong.length > 0}>
							{#each contacts as line (line.key)}
								<g class={line.tone}>{@render stroke(line, 'thin')}</g>
							{/each}
						</g>
						<!-- Drawn again over the others, so that no crossing line cuts them. -->
						<g class="lines">
							{#each strong as line (line.key)}
								<g class={line.tone}>
									{#if line === (preview ?? chosen)}{@render stroke(line, 'glow')}{/if}
									{@render stroke(line, 'core')}
								</g>
							{/each}
						</g>

						{#each natalRing as body (body.id)}
							{@const glyph = BODY_GLYPHS[body.id]}
							<g class="natal" class:partner={partners.has(body.id)}>
								<line
									x1={f(body.mark[0])}
									y1={f(body.mark[1])}
									x2={f(body.lead[0])}
									y2={f(body.lead[1])}
								/>
								<circle class="dot" cx={f(body.dot[0])} cy={f(body.dot[1])} r="6" />
								<circle class="halo" cx={f(body.spot[0])} cy={f(body.spot[1])} r={DISC.natal} />
								<text
									class={glyph.isText ? 'letters' : 'sym glyph'}
									x={f(body.spot[0])}
									y={f(body.spot[1])}
								>
									{glyph.glyph}
								</text>
							</g>
						{/each}
						{#each movingRing as body (body.id)}
							<g class="lead" class:selected={body.id === active}>
								<line
									x1={f(body.mark[0])}
									y1={f(body.mark[1])}
									x2={f(body.lead[0])}
									y2={f(body.lead[1])}
								/>
								<circle class="dot" cx={f(body.mark[0])} cy={f(body.mark[1])} r="7" />
								<circle class="dot" cx={f(body.dot[0])} cy={f(body.dot[1])} r="6" />
							</g>
						{/each}
					</g>

					{#each movingRing as body (body.id)}
						<g
							class="moving"
							class:selected={body.id === active}
							role="button"
							tabindex="0"
							aria-label={body.name}
							aria-pressed={body.id === active}
							onclick={(event) => pressGlyph(event, body.id)}
							onkeydown={(event) => keyGlyph(event, body.id)}
							onfocus={(event) => focusGlyph(event, body.spot)}
						>
							<circle class="halo" cx={f(body.spot[0])} cy={f(body.spot[1])} r={DISC.moving} />
							<text class="sym glyph" x={f(body.spot[0])} y={f(body.spot[1])}>
								{BODY_GLYPHS[body.id].glyph}
							</text>
						</g>
					{/each}
				</svg>
			</div>
			<!-- Buttons at their limit stay focusable, so that the arrow keys and the next Tab keep their place. -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div class="zoom" bind:clientWidth={controlsWidth} onkeydown={panKey}>
				<button
					class="tool"
					type="button"
					aria-label={m.wheelView.zoomOut}
					title={m.wheelView.zoomOut}
					aria-disabled={!zoomed}
					onclick={() => changeZoom(-1)}
				>
					<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
				</button>
				<output>{percent.format(LEVELS[shown.step])}</output>
				<button
					class="tool"
					type="button"
					aria-label={m.wheelView.zoomIn}
					title={m.wheelView.zoomIn}
					aria-disabled={shown.step === LEVELS.length - 1}
					onclick={() => changeZoom(1)}
				>
					<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
				</button>
				<button
					class="tool"
					type="button"
					aria-label={m.wheelView.fit}
					title={m.wheelView.fit}
					aria-disabled={!zoomed}
					onclick={fit}
				>
					<svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
						<path d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5" />
					</svg>
				</button>
				<span class="hint" class:idle={!zoomed} id="{id}-pan">{m.wheelView.pan}</span>
			</div>
			{#if details.length}
				<div class="layers" role="group" aria-label={m.wheelLayers.title}>
					{#each details as row (row.layer)}
						<div class="layer" class:changed={row.picked >= 0}>
							{#if row.sectors.length}
								<label>
									<span class="name">
										<span class="tone" style:background={row.tone} aria-hidden="true"></span>
										{m.wheelLayers[row.layer]}
									</span>
									<select
										value={row.index}
										onchange={(event) => pickSector(row.layer, Number(event.currentTarget.value))}
									>
										{#each row.sectors as sector, i (i)}
											<option value={i}>
												{sector.label}{i === row.current ? ` · ${m.bodies[followed]}` : ''}
											</option>
										{/each}
									</select>
								</label>
								{#if row.sector}
									<span class="range">
										{degree(row.sector.start)} – {degree(row.sector.start + row.sector.span)}
									</span>
								{/if}
							{:else}
								<span class="name">
									<span class="tone" style:background={row.tone} aria-hidden="true"></span>
									{m.wheelLayers[row.layer]}
								</span>
								<span class="range">{m.wheelLayers.unavailable}</span>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</figure>

		{#if contacts.length}
			<ul aria-label="{label} · {m.returns.natal}">
				{#each contacts as contact (contact.key)}
					<li>
						<button
							class="contact"
							type="button"
							class:related={contact.moving === active}
							onfocus={(e) => {
								if (e.currentTarget.matches(':focus-visible')) previewKey = contact.key;
							}}
							onblur={() => (previewKey = null)}
							aria-pressed={contact === chosen}
							onclick={() => pickContact(contact)}
						>
							<span class="trio" aria-hidden="true">
								<span class="from" class:sym={!BODY_GLYPHS[contact.moving].isText}>
									{BODY_GLYPHS[contact.moving].glyph}
								</span>
								<span class="sym {contact.tone}">{ASPECT_GLYPHS[contact.type]}</span>
								<span class:sym={!BODY_GLYPHS[contact.natal].isText}>
									{BODY_GLYPHS[contact.natal].glyph}
								</span>
							</span>
							<span class="words">
								<span>
									{m.bodies[contact.moving]}
									{m.aspects[contact.type]}
									{m.bodies[contact.natal]}
								</span>
								<span class="orb">{contact.orbText}</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p role="status">{m.pair.noContacts}</p>
		{/if}
	</div>
</div>

<style>
	.connections {
		container-type: inline-size;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
	}
	figure {
		min-width: 0;
		margin: 0;
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.125rem 1rem;
		margin-bottom: 0.5rem;
		font-size: 0.875rem;
		font-weight: 600;
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-width: 0;
	}
	.outside {
		color: var(--metal);
	}
	/* A small wheel: the outer ring filled for the moving chart, the middle for the birth chart. */
	.swatch {
		flex: none;
		width: 0.875rem;
		height: 0.875rem;
		border: 1px solid currentcolor;
		border-radius: 50%;
	}
	.outside .swatch {
		border-width: 0.25rem;
	}
	.inside .swatch {
		background: radial-gradient(circle, currentcolor 45%, transparent 50%);
	}
	/* With layers the drawing may grow, so that the wheel inside keeps its size where the page has room.
	   3.25rem of that room is for the zoom controls. */
	.dial {
		max-width: var(
			--wheel-preview,
			max(17rem * var(--growth), min(40rem * var(--growth), var(--wheel-room, 100svh - 16rem) - 3.25rem))
		);
		margin-inline: auto;
	}
	.wheel {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 1;
		overflow: hidden;
		cursor: pointer;
	}
	/* One finger moves the enlarged wheel. Two still zoom the page. At fit, touch scrolls as anywhere else. */
	.zoomed {
		cursor: grab;
		touch-action: pinch-zoom;
		user-select: none;
		-webkit-user-select: none;
	}
	.dragging {
		cursor: grabbing;
	}
	.zoom {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		margin-top: 0.5rem;
	}
	.tool {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
	}
	.tool[aria-disabled='true'] {
		color: var(--dim);
		border: 1px dashed var(--line);
		cursor: default;
	}
	.icon {
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentcolor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.75px;
	}
	output {
		min-width: 3.25rem;
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
		text-align: center;
	}
	.hint {
		flex: 1 1 100%;
		color: var(--dim);
		font-size: 0.8125rem;
		text-align: center;
	}
	.idle {
		display: none;
	}
	text {
		text-anchor: middle;
		dominant-baseline: central;
	}
	/* Line widths are in CSS pixels, so that a small wheel keeps them readable. */
	line,
	circle:not(.band) {
		vector-effect: non-scaling-stroke;
	}
	.face {
		fill: var(--bg);
		stroke: var(--metal);
		stroke-width: 1.25px;
	}
	/* Its width comes from the radii, in wheel units. */
	.band {
		fill: none;
		stroke: var(--panel);
	}
	.rings {
		fill: none;
		stroke: var(--metal);
		stroke-opacity: 0.55;
		stroke-width: 0.75px;
	}
	.inner {
		stroke-opacity: 0.25;
	}
	.axis {
		stroke: var(--ink);
		stroke-opacity: 0.4;
		stroke-width: 1.25px;
	}
	.sign {
		font-size: 46px;
	}
	.lines {
		fill: none;
		stroke-linecap: round;
		transition: opacity 0.15s;
	}
	.lines :is(line, circle) {
		stroke: currentcolor;
	}
	.quiet {
		opacity: 0.25;
	}
	/* Hard aspects are heavier as well as warmer: never colour alone. */
	.thin {
		stroke-width: 1.25px;
	}
	.hard .thin {
		stroke-width: 1.75px;
	}
	.core {
		stroke-width: 2.25px;
	}
	.hard .core {
		stroke-width: 3px;
	}
	.glow {
		stroke-opacity: 0.25;
		stroke-width: 9px;
	}
	.natal line,
	.lead line {
		stroke: currentcolor;
		stroke-opacity: 0.7;
		stroke-width: 1.25px;
	}
	.natal {
		color: var(--ink);
	}
	.lead,
	.moving {
		color: var(--metal);
	}
	.moving {
		outline: none;
	}
	.dot {
		fill: currentcolor;
	}
	.halo {
		fill: transparent;
	}
	.glyph,
	.letters {
		fill: currentcolor;
		stroke: var(--bg);
		stroke-width: 8px;
		stroke-linejoin: round;
		paint-order: stroke;
	}
	.natal :is(.glyph, .letters) {
		stroke: var(--panel);
	}
	.moving .glyph {
		font-size: 62px;
	}
	.natal .glyph {
		font-size: 56px;
	}
	.letters {
		font-family: var(--sans);
		font-size: 36px;
		font-weight: 600;
	}
	/* The chosen planet is a filled disc, as in the other wheels. The natal points it meets get a ring. */
	.selected .halo {
		fill: var(--metal);
	}
	.selected .glyph {
		fill: var(--btn-ink);
		stroke: none;
	}
	.selected line {
		stroke-opacity: 1;
		stroke-width: 2.25px;
	}
	.partner .halo {
		stroke: var(--metal);
		stroke-width: 2px;
	}
	.moving:hover .halo {
		stroke: var(--metal);
		stroke-width: 1.25px;
	}
	.moving:focus-visible .halo {
		stroke: var(--ink);
		stroke-width: 3px;
	}
	.layers {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
		gap: 0.5rem 0.75rem;
		margin-top: 0.5rem;
		padding: 0.25rem;
	}
	.layer,
	label {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: 0.125rem;
		min-width: 0;
	}
	.name {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.875rem;
		font-weight: 600;
	}
	.tone {
		flex: none;
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 0.1875rem;
	}
	select {
		width: 100%;
		min-width: 0;
		min-height: 2.75rem;
		padding: 0.375rem 0.625rem;
		padding-inline-end: 2rem;
		color: var(--ink);
		font: 500 0.875rem var(--sans);
		text-overflow: ellipsis;
		background-color: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
	}
	.changed select {
		border-color: var(--metal);
	}
	select:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.range {
		color: var(--dim);
		font-size: 0.8125rem;
		font-variant-numeric: tabular-nums;
	}
	/* The padding leaves room for focus rings where the list scrolls. */
	ul {
		display: grid;
		align-content: start;
		gap: 0.375rem;
		min-width: 0;
		margin: 0;
		padding: 0.25rem;
		list-style: none;
	}
	li {
		min-width: 0;
	}
	.contact {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.375rem 0.625rem;
		color: var(--ink);
		text-align: start;
		background: var(--panel);
		border: 1px solid var(--line);
	}
	button:hover {
		border-color: var(--metal);
		transform: none;
	}
	.related {
		background: var(--glow);
		border-color: var(--metal);
	}
	button[aria-pressed='true'] {
		color: var(--btn-ink);
		background: var(--metal);
		border-color: var(--metal);
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.trio {
		display: grid;
		flex: none;
		grid-template-columns: repeat(3, 1.375rem);
		place-items: center;
		line-height: 1;
	}
	.trio .sym {
		font-size: 1.25rem;
	}
	.from {
		color: var(--metal);
	}
	button[aria-pressed='true'] .trio > span {
		color: inherit;
	}
	.words {
		display: grid;
		min-width: 0;
		line-height: 1.3;
	}
	.orb {
		color: var(--dim);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	button[aria-pressed='true'] .orb {
		color: inherit;
	}
	p {
		margin: 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	@container (min-width: 36rem) {
		.layout {
			grid-template-columns: minmax(0, 1.6fr) minmax(13rem, 1fr);
			align-items: center;
		}
		/* Its line is kept free beside the list, so that the centred wheel stays where it is when the hint appears. */
		.idle {
			display: block;
			visibility: hidden;
		}
		/* The menus make the wheel's column taller, so the list lines up with the wheel instead. */
		.layout.layered {
			align-items: start;
		}
		ul {
			max-height: var(
				--wheel-preview,
				max(17rem * var(--growth), min(40rem * var(--growth), var(--wheel-room, 100svh - 16rem)))
			);
			overflow-y: auto;
			scrollbar-width: thin;
		}
	}
	/* The small workspace pane shows the rings alone, as it does without its other controls. Hiding the zoom
	   controls also shows the whole wheel: see controlsWidth. */
	@container mini-wheel (min-width: 0) {
		.zoom,
		.layers {
			display: none;
		}
	}
	/* That pane is wide and low: the list goes beside the wheel sooner. */
	@container mini-wheel (min-width: 26rem) {
		.layout,
		.layout.layered {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			align-items: center;
		}
		ul {
			max-height: var(--wheel-preview, 17rem);
			overflow-y: auto;
			scrollbar-width: thin;
		}
	}
</style>

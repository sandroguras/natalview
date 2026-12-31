<script lang="ts">
	import type { SkyEclipse } from './skyEclipses';
	import DayHorizon from './DayHorizon.svelte';
	import DayHours from './DayHours.svelte';
	import DayPatterns from './DayPatterns.svelte';
	import DayCalendars from './DayCalendars.svelte';
	import { civilDate } from './dayCalendars';
	import DayNatal from './DayNatal.svelte';
	import DayChanges from './DayChanges.svelte';
	import type { SkyChange } from './skyChanges';
	import { lunarIllumination } from '$lib/astro/ephemeris';
	import { moonDisc, MOON_RADIUS } from './moonDisc';
	import { type DayTarget, passMinute } from './dayWindow';
	import { ageAt } from '$lib/astro/profections';
	import { SKY_FROM } from '$lib/astro/electionMinutes';
	import { buildChart } from '$lib/astro/chart';
	import { PLANETS } from '$lib/astro/electionTypes';
	import { formatDegMin, formatLon, formatOrb } from '$lib/astro/format';
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { TRANSIT_BODIES } from '$lib/astro/transits';
	import type { AspectType, BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import type { SkyPass } from './skyPasses';
	import { timingContacts, timingLimits } from './timingContacts';

	interface Props {
		chart: Chart;
		birthDate?: string;
		/** Selected UTC minute, as a Julian day. */
		moment: number;
		zone: string;
		first: number;
		last: number;
		placeZone: string;
		focusPlanet: (id: BodyId | null) => void;
		setMinute: (jd: number) => void;
		/** Exact aspects of Jupiter to Pluto over the next 365 days, in order. */
		passes: SkyPass[];
		changes: SkyChange[] | null;
		eclipses: SkyEclipse[] | null;
		visit: (change: SkyChange) => void;
		planet: BodyId | null;
		choose: (pass: DayTarget) => void;
		select: (body: BodyId, key?: string) => void;
	}
	let {
		chart,
		birthDate,
		moment,
		zone,
		first,
		last,
		placeZone,
		setMinute,
		focusPlanet,
		passes,
		changes,
		eclipses,
		visit,
		planet,
		choose,
		select
	}: Props = $props();

	// Keep an explicitly entered local date even when the user overrode the UTC offset.
	const birthISO = $derived(birthDate ?? civilDate(chart.input.jdUT, placeZone));
	const selectedISO = $derived(civilDate(moment, zone));
	const SPAN = 365;
	/** How far from a mark, in CSS pixels, a tap still picks it. The nearest one wins. */
	const REACH = 28;

	const m = $derived(i18n.m);
	const copy = $derived(m.dayDashboard);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const instant = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	const day = $derived(
		new Intl.DateTimeFormat(intl, { timeZone: zone, year: 'numeric', month: 'short', day: 'numeric' })
	);
	const minute = $derived(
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
	const number = $derived(new Intl.NumberFormat(intl));
	const percent = $derived(new Intl.NumberFormat(intl, { style: 'percent', maximumFractionDigits: 0 }));

	/** Only the planets are read, so the sky's own houses and angles are left out. */
	const moving = $derived.by(() => {
		try {
			return buildChart({ ...chart.input, jdUT: moment, timeKnown: false });
		} catch {
			return null;
		}
	});
	/** Without a birth time the natal Moon is only approximate, and so is everything measured to it. */
	const approx = $derived((natal: BodyId) => (natal === 'moon' && !chart.input.timeKnown ? '≈' : ''));

	const limits = $derived(new Map(timingLimits(chart.input.settings.advanced).map((l) => [l.type, l.limit])));
	const contacts = $derived(
		(moving ? timingContacts(chart, moving) : []).map((contact) => {
			const limit = limits.get(contact.type) ?? 1;
			return {
				...contact,
				key: `${contact.moving}-${contact.natal}-${contact.type}`,
				/** 1 when exact, 0 at the edge of the orb. */
				closeness: limit > 0 ? Math.max(0, 1 - contact.orb / limit) : 1
			};
		})
	);
	const balance = $derived(
		(Object.keys(ASPECT_GLYPHS) as AspectType[]).map((type) => ({
			type,
			count: contacts.filter((c) => c.type === type).length
		}))
	);
	const retrogrades = $derived(moving?.points.filter((p) => p.retrograde && PLANETS.some((id) => id === p.id)) ?? []);
	const atBirth = $derived(Math.abs(moment - first) < 1e-8);
	let saved = $state<{ birth: number; instant: number } | null>(null);
	const returnTo = $derived(atBirth && saved?.birth === first ? saved.instant : null);
	function jumpToBirth() {
		saved = { birth: first, instant: moment };
		setMinute(first);
	}
	const life = $derived(Math.max(0, Math.floor(moment - chart.input.jdUT + 1e-6)));

	const moon = $derived.by(() => {
		const body = moving?.points.find((p) => p.id === 'moon');
		const sun = moving?.points.find((p) => p.id === 'sun');
		if (!body || !sun) return null;
		try {
			return { lon: body.lon, sign: body.sign, ...moonDisc(body.lon, sun.lon, lunarIllumination(moment)) };
		} catch {
			return null;
		}
	});

	const keyOf = (pass: SkyPass) => `${pass.moving}-${pass.natal}-${pass.type}-${pass.jd}`;
	const marks = $derived(
		passes.flatMap((pass) => {
			const lane = TRANSIT_BODIES.findIndex((id) => id === pass.moving);
			const x = (passMinute(pass.jd) - passMinute(moment)) / SPAN;
			if (lane < 0 || x < 0 || x > 1) return [];
			return [{ pass, key: keyOf(pass), x, y: (lane + 0.5) / TRANSIT_BODIES.length }];
		})
	);
	let previewKey = $state<string | null>(null);
	const preview = $derived(marks.find((mark) => mark.key === previewKey)?.pass);

	/** One handler for the whole track: marks can stand closer together than a fingertip. */
	function nearest(event: MouseEvent & { currentTarget: HTMLElement }) {
		const box = event.currentTarget.getBoundingClientRect();
		let best = REACH;
		let found: (typeof marks)[number] | undefined;
		for (const mark of marks) {
			const distance = Math.hypot(
				box.left + mark.x * box.width - event.clientX,
				box.top + mark.y * box.height - event.clientY
			);
			if (distance > best) continue;
			best = distance;
			found = mark;
		}
		return found;
	}
</script>

{#snippet trio(from: BodyId, type: AspectType, to: BodyId)}
	<span class="trio" aria-hidden="true">
		<span class="sym from">{BODY_GLYPHS[from].glyph}</span>
		<span class="sym {ASPECT_TONE[type]}">{ASPECT_GLYPHS[type]}</span>
		<span class:sym={!BODY_GLYPHS[to].isText}>{BODY_GLYPHS[to].glyph}</span>
	</span>
{/snippet}

<div class="dashboard" role="group" aria-label={copy.title}>
	{#if moving && moon}
		<section class="card moon">
			<h4>{m.election.phase}</h4>
			<div class="phase">
				<svg viewBox="-50 -50 100 100" aria-hidden="true">
					<circle class="disc" r={MOON_RADIUS} />
					<path class="lit" d={moon.lit} transform={moon.waxing ? undefined : 'scale(-1 1)'} />
					<circle class="limb" r={MOON_RADIUS} />
				</svg>
				<div>
					<strong>
						<span class="sym {elementOf(moon.sign)}" aria-hidden="true">{SIGN_GLYPHS[moon.sign]}</span>
						{m.sky.moon(m.signs[moon.sign])}
					</strong>
					<span>{formatDegMin(moon.lon)} · {moon.waxing ? m.election.waxing : m.election.waning}</span>
					<span>{copy.illuminated} <b>{percent.format(moon.illuminated)}</b></span>
				</div>
			</div>
		</section>

		<section class="card">
			<h4>{copy.life}</h4>
			<p class="figure">{chart.input.timeKnown ? '' : '≈'}{number.format(life)}</p>
			<p class="age">{m.profections.age} · {number.format(ageAt(chart.input.jdUT, moment))}</p>
			{#if first >= SKY_FROM}
				<div class="dates">
					<button type="button" class="birth" aria-pressed={atBirth} disabled={atBirth} onclick={jumpToBirth}>
						{copy.birthDate}
					</button>
					{#if returnTo !== null}
						{@const target = returnTo}
						<button type="button" class="resume" onclick={() => setMinute(target)}>
							{minute.format(instant(target))}
							{zone}
						</button>
					{/if}
				</div>
			{/if}
		</section>

		<section class="card">
			<h4>{m.election.retro}</h4>
			{#if retrogrades.length}
				<div class="planets">
					{#each retrogrades as body (body.id)}
						<button type="button" aria-pressed={planet === body.id} onclick={() => select(body.id)}>
							<span class="sym" aria-hidden="true">{BODY_GLYPHS[body.id].glyph}</span>
							{m.bodies[body.id]}
						</button>
					{/each}
				</div>
			{:else}
				<p>{copy.none}</p>
			{/if}
		</section>

		<section class="card">
			<h4>{copy.balance}</h4>
			{#if contacts.length}
				<div class="shares" aria-hidden="true">
					{#each balance as share (share.type)}
						{#if share.count}
							<span class={ASPECT_TONE[share.type]} style:flex-grow={share.count}></span>
						{/if}
					{/each}
				</div>
				<dl>
					{#each balance as share (share.type)}
						<div class:absent={!share.count}>
							<dt>
								<span class="sym {ASPECT_TONE[share.type]}" aria-hidden="true">
									{ASPECT_GLYPHS[share.type]}
								</span>
								{m.aspects[share.type]}
							</dt>
							<dd>{number.format(share.count)}</dd>
						</div>
					{/each}
				</dl>
			{:else}
				<p>{copy.none}</p>
			{/if}
		</section>

		<section class="card wide">
			<h4>{copy.active}</h4>
			{#if contacts.length}
				<ul>
					{#each contacts as contact (contact.key)}
						<li>
							<button
								type="button"
								class="row"
								aria-pressed={planet === contact.moving}
								onclick={() => select(contact.moving, contact.key)}
							>
								{@render trio(contact.moving, contact.type, contact.natal)}
								<span class="words">
									<span>
										{m.bodies[contact.moving]}
										{m.aspects[contact.type]}
										{m.bodies[contact.natal]}
									</span>
									<span class="detail">
										{m.reading.orb(`${approx(contact.natal)}${formatOrb(contact.orb)}`)}
									</span>
									<span class="orb {ASPECT_TONE[contact.type]}" aria-hidden="true">
										<span style:width="{contact.closeness * 100}%"></span>
									</span>
								</span>
							</button>
						</li>
					{/each}
				</ul>
			{:else}
				<p>{copy.none}</p>
			{/if}
		</section>
	{:else}
		<p class="wide" role="alert">{m.errors.calculation}</p>
	{/if}

	<section class="card wide">
		<h4>{copy.upcoming}</h4>
		{#if passes.length}
			<!-- The list below holds the same passes as buttons, for the keyboard and screen readers. -->
			<div class="timeline" aria-hidden="true">
				<div class="lanes">
					{#each TRANSIT_BODIES as id (id)}
						<span class="sym">{BODY_GLYPHS[id].glyph}</span>
					{/each}
				</div>
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<div
					class="track"
					class:hit={preview}
					onclick={(event) => {
						const mark = nearest(event);
						if (mark) choose(mark.pass);
					}}
					onpointermove={(event) => {
						if (event.pointerType === 'mouse') previewKey = nearest(event)?.key ?? null;
					}}
					onpointerleave={() => (previewKey = null)}
				>
					{#each marks as mark (mark.key)}
						<span
							class="mark {ASPECT_TONE[mark.pass.type]}"
							class:current={mark.key === previewKey}
							style:left="{mark.x * 100}%"
							style:top="{mark.y * 100}%"
						></span>
					{/each}
				</div>
				<div class="scale">
					<span>{day.format(instant(moment))}</span>
					<span class="caption">
						{#if preview}
							{m.bodies[preview.moving]}
							{m.aspects[preview.type]}
							{m.bodies[preview.natal]} · {approx(preview.natal)}{day.format(
								instant(passMinute(preview.jd))
							)}
						{:else}
							{copy.nextYear}
						{/if}
					</span>
					<span>{day.format(instant(moment + SPAN))}</span>
				</div>
			</div>
			<ul>
				{#each passes as pass (keyOf(pass))}
					<li>
						<button
							type="button"
							class="row"
							onclick={() => choose(pass)}
							onfocus={() => (previewKey = keyOf(pass))}
							onblur={() => (previewKey = null)}
							onpointerenter={() => (previewKey = keyOf(pass))}
							onpointerleave={() => (previewKey = null)}
						>
							{@render trio(pass.moving, pass.type, pass.natal)}
							<span class="words">
								<span>{m.bodies[pass.moving]} {m.aspects[pass.type]} {m.bodies[pass.natal]}</span>
								<time class="detail" datetime={instant(passMinute(pass.jd)).toISOString()}>
									{approx(pass.natal)}{minute.format(instant(passMinute(pass.jd)))}
									{zone}
								</time>
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p>{copy.empty}</p>
		{/if}
	</section>
	<div class="changes"><DayNatal {chart} /></div>
	<div class="changes"><DayCalendars iso={selectedISO} birth={birthISO} {zone} /></div>
	{#if moving && changes}
		<div class="changes">
			<DayChanges {chart} {moving} {changes} {visit} {minute} {zone} />
		</div>
	{:else if moving}
		<p class="wide" role="alert">{m.errors.calculation}</p>
	{/if}
	<section class="card eclipses">
		<h4>{copy.eclipses.title}</h4>
		<p>{copy.eclipses.note}</p>
		{#if !eclipses}
			<p role="alert">{m.errors.calculation}</p>
		{:else if !eclipses.length}
			<p>{copy.eclipses.empty}</p>
		{:else}
			<ul>
				{#each eclipses as event (event.jd)}
					{@const solar = event.moving === 'sun'}
					{@const at = instant(passMinute(event.jd))}
					{@const sign = formatLon(event.lon).sign}
					<li>
						<button class="maximum" type="button" onclick={() => choose(event)}>
							<svg viewBox="-24 -24 48 48" aria-hidden="true">
								<circle r="18" class="lit" />
								{#if solar}
									<circle
										class="disc"
										r={event.kind === 'annular' ? 15 : 17}
										cx={event.kind === 'partial' ? 8 : 0}
									/>
								{:else}
									<circle
										class="disc"
										opacity={event.kind === 'penumbral' ? 0.35 : 0.8}
										r="18"
										cx={event.kind === 'partial' ? -7 : 0}
									/>
								{/if}
								<circle class="limb" r="18" />
							</svg>
							<span class="words">
								<strong>{solar ? copy.eclipses.solar : copy.eclipses.lunar}</strong>
								<span>{copy.eclipses[event.kind]} · {m.signs[sign]} {formatDegMin(event.lon)}</span>
								<time class="detail" datetime={at.toISOString()}>{minute.format(at)} {zone}</time>
							</span>
						</button>
						{#each event.contacts as contact (contact.natal)}
							<button class="contact" type="button" onclick={() => choose({ ...event, ...contact })}>
								{@render trio(event.moving, contact.type, contact.natal)}
								<span class="words">
									{m.bodies[event.moving]}
									{m.aspects[contact.type]}
									{m.bodies[contact.natal]}
									<span class="detail">{m.reading.orb(formatOrb(contact.orb))}</span>
								</span>
							</button>
						{/each}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
	<div class="changes">
		<DayHorizon {planet} {chart} {moment} {placeZone} {select} />
		<DayHours {planet} {chart} {moment} {zone} {placeZone} {first} {last} {setMinute} {select} />
	</div>
	<DayPatterns {first} {last} {chart} {moment} {zone} {setMinute} selected={planet} focus={focusPlanet} />
</div>

<style>
	.eclipses {
		grid-column: 1/-1;
	}
	.eclipses ul {
		margin-top: 0.625rem;
		grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
	}
	.maximum,
	.contact {
		width: 100%;
	}
	.maximum svg {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
	}
	.contact {
		margin-top: 0.25rem;
	}

	.changes {
		display: contents;
	}
	.dashboard,
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
		gap: 0.75rem;
		min-width: 0;
	}
	.dashboard {
		overflow-wrap: anywhere;
	}
	.card {
		min-width: 0;
		padding: 0.875rem;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
	}
	.wide,
	.changes > :global(.wide) {
		grid-column: 1 / -1;
	}
	h4 {
		margin: 0 0 0.625rem;
		font: 500 1.125rem/1.25 var(--serif);
	}
	p {
		margin: 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	.age {
		margin-top: 0.25rem;
	}
	.dates {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		margin-top: 0.625rem;
	}
	.dates button {
		font-size: 0.875rem;
	}
	.figure {
		color: var(--metal);
		font: 500 2.25rem/1.1 var(--serif);
		font-variant-numeric: lining-nums tabular-nums;
	}
	.phase {
		display: flex;
		align-items: center;
		gap: 0.875rem;
	}
	.phase > div {
		display: grid;
		gap: 0.125rem;
		min-width: 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	.phase strong {
		color: var(--ink);
		font-size: 1rem;
	}
	.phase b {
		color: var(--metal);
	}
	svg {
		flex: none;
		width: 5rem;
		height: 5rem;
	}
	/* The dark side stays darker than the lit one in both themes. */
	.disc {
		fill: #202639;
	}
	.lit {
		fill: #f4e3bd;
	}
	.limb {
		fill: none;
		stroke: var(--metal);
		stroke-width: 1.5;
	}
	.planets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}
	button {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-width: 2.75rem;
		max-width: 100%;
		min-height: 2.75rem;
		padding: 0.375rem 0.625rem;
		color: var(--ink);
		text-align: start;
		background: transparent;
		border: 1px solid var(--line);
	}
	button:hover {
		border-color: var(--metal);
		transform: none;
	}
	button[aria-pressed='true'] {
		background: var(--glow);
		border-color: var(--metal);
		box-shadow: inset 0 0 0 1px var(--metal);
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	button .sym {
		font-size: 1.25rem;
		line-height: 1;
	}
	.shares {
		display: flex;
		gap: 2px;
		height: 0.5rem;
		margin-bottom: 0.5rem;
		overflow: hidden;
		border-radius: var(--chip-radius);
	}
	.shares span {
		flex-basis: 0;
		background: currentcolor;
	}
	dl {
		margin: 0;
		font-size: 0.875rem;
	}
	dl div {
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
	}
	dd {
		margin: 0;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.absent {
		color: var(--dim);
	}
	/* Long lists scroll by themselves. The padding leaves room for focus rings. */
	ul {
		gap: 0.375rem;
		max-height: 20rem;
		margin: 0;
		padding: 0.25rem;
		overflow-y: auto;
		scrollbar-width: thin;
		list-style: none;
	}
	li {
		min-width: 0;
	}
	.row {
		display: flex;
		gap: 0.625rem;
		width: 100%;
		height: 100%;
	}
	.trio {
		display: grid;
		flex: none;
		grid-template-columns: 1.375rem 1.375rem 1.875rem;
		white-space: nowrap;
		place-items: center;
		line-height: 1;
	}
	.from {
		color: var(--metal);
	}
	.words {
		display: grid;
		flex: 1;
		min-width: 0;
		line-height: 1.3;
	}
	.detail {
		color: var(--dim);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	/* The fuller the bar, the closer to exact. */
	.orb {
		height: 0.25rem;
		margin-top: 0.25rem;
		overflow: hidden;
		background: var(--line);
		border-radius: var(--chip-radius);
	}
	.orb span {
		display: block;
		height: 100%;
		background: currentcolor;
	}
	.timeline {
		display: grid;
		grid-template-columns: 1.25rem minmax(0, 1fr);
		gap: 0.375rem 0.75rem;
		margin-bottom: 0.625rem;
		padding-inline-end: 0.5rem;
	}
	.lanes {
		display: grid;
		grid-template-rows: repeat(5, 1.5rem);
		place-items: center;
		color: var(--metal);
		line-height: 1;
	}
	.track {
		position: relative;
		height: 7.5rem;
		background:
			repeating-linear-gradient(to right, var(--line) 0 1px, transparent 1px calc(100% / 12)),
			repeating-linear-gradient(
				to bottom,
				transparent 0 calc(1.5rem - 1px),
				var(--line) calc(1.5rem - 1px) 1.5rem
			);
		border: solid var(--line);
		border-width: 0 1px;
	}
	.hit {
		cursor: pointer;
	}
	.mark {
		position: absolute;
		width: 0.625rem;
		height: 0.625rem;
		background: currentcolor;
		border: 1px solid var(--panel);
		border-radius: 50%;
		transform: translate(-50%, -50%);
	}
	/* Hard aspects are square as well as warmer: never colour alone. */
	.mark.hard {
		border-radius: 0;
	}
	.current {
		z-index: 1;
		outline: 2px solid var(--ink);
	}
	.scale {
		display: flex;
		grid-column: 2;
		justify-content: space-between;
		gap: 0.5rem;
		min-height: 2.5em;
		color: var(--dim);
		font-size: 0.75rem;
		line-height: 1.25;
		font-variant-numeric: tabular-nums;
	}
	.caption {
		color: var(--metal);
		text-align: center;
	}
	@container (min-width: 33rem) {
		.dashboard {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@container (min-width: 64rem) {
		.dashboard {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.wide,
		.changes > :global(.wide) {
			grid-column: span 2;
		}
		.wide:first-of-type {
			grid-column: 1/-1;
		}
	}
</style>

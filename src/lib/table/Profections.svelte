<script module lang="ts">
	import type { NodeOrder } from '$lib/astro/firdaria';
	import type { Lot } from '$lib/astro/releasing';
	import type { TunnelSpan } from './timingOptions';

	interface Choices {
		local: boolean;
		nodes: NodeOrder;
		lot: Lot;
		yearDays: 360 | 365.25;
		days: TunnelSpan;
	}
	/** The clock and method choices, kept in memory while the reader moves between timing and the dashboard. */
	let choices: Choices = { local: false, nodes: 'late', lot: 'spirit', yearDays: 360, days: 90 };
</script>

<script lang="ts">
	import type { ComparisonMode } from './timingOptions';
	import { onMount, tick, untrack, type ComponentProps } from 'svelte';
	import type { SkyChange } from './skyChanges';
	import { changeMinute, passMinute } from './dayWindow';
	import type { DayTarget } from './dayWindow';
	import TimingDivider from './TimingDivider.svelte';
	import { paneRange, readSplit, saveSplit } from './timingSplit';
	import TimingLayout from './TimingLayout.svelte';
	import TimingTools from './TimingTools.svelte';
	import TimingSettings from './TimingSettings.svelte';
	import { savedPins, type TimingTool } from './timingPins';
	import TimingFocus from './TimingFocus.svelte';
	import AngleDock from './AngleDock.svelte';
	import { SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
	import Firdaria from './Firdaria.svelte';
	import Releasing from './Releasing.svelte';
	import TimingOverview from './TimingOverview.svelte';
	import ElectionSearch from './ElectionSearch.svelte';
	import TimingSky from './TimingSky.svelte';
	import type { Layer } from './wheelLayers';
	import { readAppearance, saveAppearance, type WheelAppearance } from './wheelAppearance';
	import { readWheelLayers, saveWheelLayers } from './wheelPreferences';
	import { selectedContact } from './explorerBridge';
	import { timingContacts } from './timingContacts';
	import { buildChart } from '$lib/astro/chart';
	import { BODY_GLYPHS, SIGN_GLYPHS } from '$lib/astro/glyphs';
	import { useSky } from '$lib/transits/context';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';
	import TimelineRange from '$lib/transits/TimelineRange.svelte';
	import { cursorAt, fromMinute, monthStart, toMinute } from '$lib/astro/profectionCursor';
	import { birthday, MAX_PROFECTION_AGE, profectionYear, type ProfectionPeriod } from '$lib/astro/profections';
	import { isDayChart } from '$lib/astro/firdaria';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	/** One minute, in days. */
	const MINUTE = 1 / 1440;

	interface Props {
		chart: Chart;
		birthDate?: string;
		timezone: string;
		/** The panel is the page itself: always open, without its summary, and starting on the tunnel. */
		standalone?: boolean;
		/** Only the day dashboard and its date controls, without the timing workspace. */
		dashboard?: boolean;
		/** Where to start, read once when the component mounts: a Julian day, a planet and its contact. */
		initialMinute?: number;
		initialPlanet?: BodyId;
		initialKey?: string;
		/** Asks the page for another surface at the selected minute. */
		onTool?: (tool: 'dashboard' | 'timing' | 'explorer', minute: number, planet?: BodyId, key?: string) => void;
	}
	let {
		chart,
		timezone,
		birthDate,
		standalone = false,
		dashboard = false,
		initialMinute,
		initialPlanet,
		initialKey,
		onTool
	}: Props = $props();
	/** A planet handed to the timing workspace opens its wheel. */
	const opensWheel = untrack(() => !dashboard && initialPlanet !== undefined);
	const m = $derived(i18n.m);
	const copy = $derived(m.profections);
	const birth = $derived(chart.input.jdUT);
	const rising = $derived(
		chart.input.timeKnown ? (chart.points.find((point) => point.id === 'asc')?.sign ?? null) : null
	);
	const now = () => Date.now() / 86400000 + 2440587.5;
	const instant = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	/** The whole UTC minute a moment falls in. The small allowance absorbs Julian day rounding, as in monthStart. */
	const minuteOf = (jd: number) => 2440587.5 + Math.floor((jd - 2440587.5) * 1440 + 0.0001) / 1440;
	const minutesBetween = (from: number, to: number) => Math.round((to - from) * 1440);
	const leap = $derived(instant(birth).getUTCMonth() === 1 && instant(birth).getUTCDate() === 29);
	let open = $state(false);
	const active = $derived(dashboard || standalone || open);
	let planet = $state<BodyId | null>(untrack(() => initialPlanet ?? null));
	let layout = $state<TimingLayout>();
	let pins = $state<TimingTool[]>([]);
	onMount(() => {
		pins = savedPins();
		appearance = readAppearance();
		layers = readWheelLayers();
		if (layers.length) connections = true;
		preferredWidth = readSplit('width');
		preferredHeight = readSplit('height');
		// Coming from another surface, the control that had the focus is gone.
		if (initialMinute !== undefined) dayHeading?.focus({ preventScroll: true });
	});
	let dayHeading = $state<HTMLHeadingElement>();
	let dock = $state<AngleDock>();
	let search = $state<ElectionSearch>();
	let connections = $state(opensWheel);
	let appearance = $state<WheelAppearance>('classic');
	function setAppearance(next: WheelAppearance) {
		appearance = next;
		saveAppearance(next);
	}

	let layers = $state<Layer[]>([]);
	function setLayers(next: Layer[]) {
		layers = next;
		saveWheelLayers(next);
	}
	let chosenKey = $state<string | null>(untrack(() => initialKey ?? null));
	let mode = $state<ComparisonMode>('sky');
	let days = $state<TunnelSpan>(choices.days);
	let comparison = $state<TimingSky>();
	function showMatch(jd: number) {
		pin(jd);
		if (focus !== 'all') chosen = 'wheel';
		void comparison?.showSky();
	}
	let clock = $state(now());
	/** Method choices, set in Firdaria and Releasing and followed by the overview. */
	let nodes = $state<NodeOrder>(choices.nodes);
	let lot = $state<Lot>(choices.lot);
	let yearDays = $state<360 | 365.25>(choices.yearDays);
	let local = $state(choices.local);
	$effect(() => {
		choices = { local, nodes, lot, yearDays, days };
	});
	const placeZone = $derived.by(() => {
		try {
			return new Intl.DateTimeFormat('en', { timeZone: timezone }).resolvedOptions().timeZone;
		} catch {
			return 'UTC';
		}
	});
	/** Measured, as both change with wrapping and language. On narrow panels only the track and its timestamp stick (see the styles). */
	let dockHeight = $state(0);
	let toolbarHeight = $state(0);
	let trackHeight = $state(0);
	const barHeight = $derived(Math.max(toolbarHeight, trackHeight));
	const getSky = useSky();
	const sky = $derived(getSky());
	let selected = $state<number | 'today' | null>(
		untrack(() =>
			initialMinute !== undefined && Number.isFinite(initialMinute) ? monthStart(initialMinute) : null
		)
	);
	const skyAvailable = $derived(!!sky?.on && sky.jd >= birth && sky.jd < birthday(birth, MAX_PROFECTION_AGE + 1));
	const following = $derived(selected === null && skyAvailable);
	const moment = $derived(typeof selected === 'number' ? selected : following && sky ? sky.jd : clock);
	/** The first and last whole minutes the cursor can hold. A birth time can carry seconds (local mean time). */
	const first = $derived(monthStart(birth));
	const last = $derived(minuteOf(birthday(birth, MAX_PROFECTION_AGE + 1) - MINUTE));
	/** The one selected UTC minute. The field, slider, profections, Firdaria, releasing and sky wheel all use it. */
	const minute = $derived(Math.min(last, Math.max(first, minuteOf(moment))));
	/** The selected UTC minute as a Julian day, for the page's links to its other surfaces. */
	export function currentMinute(): number {
		return minute;
	}
	const covered = $derived(active && minute >= SKY_FROM && minute < SKY_UNTIL);
	/**
	 * The selected transit, null when there is none. The wheel's rules: its planet is still the selected one and the
	 * aspect is in orb at this minute. A progressed or directed contact has the same key but is not a transit.
	 */
	export function currentContact(): ReturnType<typeof selectedContact> {
		if (!covered || mode !== 'sky' || planet === null || chosenKey === null) return null;
		try {
			const moving = buildChart({ ...chart.input, jdUT: minute, timeKnown: false });
			return selectedContact(timingContacts(chart, moving), planet, chosenKey);
		} catch {
			return null;
		}
	}
	const dayModule = $derived(dashboard && covered ? import('./TimingDay.svelte') : null);
	const loadTunnel = $derived(!dashboard && covered ? import('./SkyTunnel.svelte') : null);
	const zone = $derived(local && covered ? placeZone : 'UTC');
	const cursor = $derived(cursorAt(birth, minute));
	const age = $derived(cursor.age);
	const year = $derived(profectionYear(birth, rising, age));
	const yearFirst = $derived(monthStart(birthday(birth, age)));
	const yearLast = $derived(Math.min(last, monthStart(birthday(birth, age + 1)) - MINUTE));
	const elapsed = $derived(minutesBetween(yearFirst, minute));
	const value = $derived(toMinute(minute));
	// Follows the clock from one UTC minute to the next, until a moment is pinned.
	$effect(() => {
		if (typeof selected === 'number' || !active) return;
		let timer: number | undefined;
		const arm = () => {
			window.clearTimeout(timer);
			timer = window.setTimeout(refresh, 60_000 - (Date.now() % 60_000) + 20);
		};
		const refresh = () => {
			clock = now();
			arm();
		};
		arm();
		document.addEventListener('visibilitychange', refresh);
		return () => {
			window.clearTimeout(timer);
			document.removeEventListener('visibilitychange', refresh);
		};
	});
	const month = $derived(year?.months[cursor.part]);
	type Focus = ComponentProps<typeof TimingFocus>['value'];
	/** Null until the reader or a tool picks a pane. */
	let chosen = $state<Focus | null>(opensWheel ? 'wheel' : null);
	const wanted = $derived<Focus>(chosen ?? (standalone ? 'tunnel' : 'all'));
	const hasBands = $derived(!!year && !!month);
	const focus = $derived((wanted === 'bands' && !hasBands) || (wanted === 'tunnel' && !covered) ? 'all' : wanted);
	// The standalone page starts focused without arrange(), which would scroll. The wheel pane still has to open.
	// Once only, so a wheel the reader closes stays closed.
	let started = false;
	$effect(() => {
		if (started || !standalone || focus === 'all' || !comparison) return;
		started = true;
		comparison.expand();
		if (opensWheel) workspace?.querySelector<HTMLElement>('.primary')?.focus({ preventScroll: true });
	});
	let panel = $state<HTMLDetailsElement>();
	// Not an open attribute: on the result page nothing but the reader may open or close the panel.
	$effect(() => {
		if (standalone && panel) panel.open = true;
	});

	let preferredWidth = $state(60);
	let preferredHeight = $state(50);
	let spanX = $state(0);
	let spanY = $state(0);
	let scale = $state(0);
	const columns = $derived(paneRange('width', preferredWidth, spanX, scale / 10));
	const rows = $derived(paneRange('height', preferredHeight, spanY, scale / 10));
	let workspace = $state<HTMLDivElement>();
	let switchHeight = $state(0);
	/** Standalone only: the page's own title and the gaps above the panes, so the first screen fits without scrolling. */
	let lead = $state(0);
	$effect(() => {
		if (!standalone || !workspace) return;
		const element = workspace;
		const bars = barHeight + switchHeight;
		const measure = () => {
			lead = Math.max(0, Math.round(element.getBoundingClientRect().top + window.scrollY - bars));
		};
		measure();
		window.addEventListener('resize', measure);
		return () => window.removeEventListener('resize', measure);
	});
	async function arrange(next: Focus) {
		chosen = next;
		if (next !== 'all') comparison?.expand();
		await tick();
		if (!workspace) return;
		// Keep all instruments mounted. Only their grid positions and visible controls change.
		for (const pane of workspace.querySelectorAll<HTMLElement>('[data-pane]')) pane.scrollTop = 0;
		workspace.scrollIntoView({ block: 'start', behavior: 'instant' });
	}
	async function navigate(tool: TimingTool) {
		layout?.close();
		if (tool === 'dashboard') {
			onTool?.('dashboard', minute, planet ?? undefined, chosenKey ?? undefined);
			return;
		}
		if (tool === 'angles') {
			dock?.reveal();
			return;
		}
		if (tool === 'tunnel' || tool === 'bands' || tool === 'wheel') {
			await arrange(tool);
			workspace?.querySelector<HTMLElement>('.primary')?.focus({ preventScroll: true });
			return;
		}
		if (tool === 'search') search?.expand();
		await tick();
		const selector = {
			search: '.finder summary',
			cycle: '.cycle h3',
			months: '.months h3',
			firdaria: '.firdaria h3',
			releasing: '.releasing h3'
		}[tool];
		const destination = workspace?.querySelector<HTMLElement>(selector);
		destination?.focus({ preventScroll: true });
		destination?.scrollIntoView({ block: 'start', behavior: 'instant' });
	}
	const cycle = $derived(
		Array.from({ length: 12 }, (_, i) => age - (age % 12) + i).filter((n) => n <= MAX_PROFECTION_AGE)
	);
	const format = $derived(
		new Intl.DateTimeFormat(LOCALE_INFO[i18n.locale].intl, {
			timeZone: zone,
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hourCycle: 'h23',
			hour: '2-digit',
			minute: '2-digit'
		})
	);

	/** Pins the first whole minute at or after a moment, so a period's start lands inside that period. */
	function pin(jd: number) {
		selected = monthStart(jd);
	}

	/** From the dashboard: the page reopens the timing workspace on the wheel, at this minute and contact. */
	function selectTransit(id: BodyId, key?: string) {
		chosenKey = key ?? null;
		planet = id;
		onTool?.('timing', minute, id, key);
	}
	function visitChange(change: SkyChange) {
		pin(changeMinute(change.jd));
		selectTransit(change.moving);
	}
	function visitPass(pass: DayTarget) {
		pin(passMinute(pass.jd));
		selectTransit(pass.moving, 'natal' in pass ? [pass.moving, pass.natal, pass.type].join('-') : undefined);
	}
	function choose(n: number | null) {
		clock = now();
		if (n === null) selected = sky?.on ? 'today' : null;
		else pin(birthday(birth, n));
	}

	function enter(field: HTMLInputElement) {
		const jd = fromMinute(field.value);
		if (field.value === value) return;
		if (jd === null || !field.validity.valid) {
			field.value = value;
			return;
		}
		pin(jd);
	}
</script>

{#snippet period(value: ProfectionPeriod, label: string)}
	<div class="period">
		<div>
			<span>{m.table.house(value.house)}</span>
			<strong><span class="sym" aria-hidden="true">{SIGN_GLYPHS[value.sign]}</span> {m.signs[value.sign]}</strong>
		</div>
		<div>
			<span>{label}</span>
			<strong>
				<span class="sym" aria-hidden="true">{BODY_GLYPHS[value.ruler].glyph}</span>
				{m.bodies[value.ruler]}
			</strong>
		</div>
		<div class="dates">{format.formatRange(instant(value.start), instant(value.end))} {zone}</div>
	</div>
{/snippet}

{#snippet transitTunnel()}
	{#if loadTunnel}
		<div
			class="transit-tunnel"
			tabindex="-1"
			role="region"
			aria-label={m.tunnel.title}
			data-pane="tunnel"
			class:primary={focus === 'tunnel'}
		>
			{#await loadTunnel}
				<p role="status">{m.table.calculating}</p>
			{:then module}
				<module.default
					bind:days
					bind:planet
					{zone}
					{chart}
					moment={minute}
					min={Math.max(first, SKY_FROM)}
					max={Math.min(last, SKY_UNTIL - MINUTE)}
					choose={pin}
				/>
			{:catch}
				<p role="alert">{m.tunnel.unavailable}</p>
			{/await}
		</div>
	{/if}
{/snippet}

{#snippet toolbar()}
	<div class="toolbar" bind:offsetHeight={toolbarHeight}>
		<!-- aria-disabled, not disabled: reaching the first or last year must not drop the keyboard focus. -->
		<div class="nav">
			<button
				type="button"
				aria-label={copy.previous}
				aria-disabled={age === 0}
				onclick={() => {
					if (age > 0) choose(age - 1);
				}}
			>
				<TimelineChevron to="earlier" />
			</button>
			<button type="button" onclick={() => choose(null)}>{copy.current}</button>
			<button
				type="button"
				aria-label={copy.next}
				aria-disabled={age === MAX_PROFECTION_AGE}
				onclick={() => {
					if (age < MAX_PROFECTION_AGE) choose(age + 1);
				}}
			>
				<TimelineChevron to="later" />
			</button>
		</div>
		<div class="scrub">
			<label>
				{m.form.date} · {m.form.time} (UTC)
				<input
					type="datetime-local"
					min={toMinute(first)}
					max={toMinute(last)}
					{value}
					onchange={(e) => {
						if (e.currentTarget.validity.valid && e.currentTarget.value) enter(e.currentTarget);
					}}
					onblur={(e) => enter(e.currentTarget)}
					onkeydown={(e) => {
						if (e.key === 'Enter') enter(e.currentTarget);
					}}
				/>
			</label>
			{#if skyAvailable}
				<button type="button" aria-pressed={following} onclick={() => (selected = null)}>
					{m.sky.yourSky}
				</button>
			{/if}
			<div class="track" bind:offsetHeight={trackHeight}>
				<time class="mobile-time" datetime={instant(minute).toISOString()}>
					{format.format(instant(minute))}
					{zone}
				</time>
				{#if year}<div class="signs" aria-hidden="true">
						{#each year.months as span, i (span.start)}
							<span class="sym" class:active={cursor.part === i}>{SIGN_GLYPHS[span.sign]}</span>
						{/each}
					</div>
				{/if}<TimelineRange
					min={0}
					max={minutesBetween(yearFirst, yearLast)}
					value={elapsed}
					label={year ? copy.months : m.form.date}
					valueText={format.format(instant(minute)) + ' ' + zone + (month ? ' · ' + m.signs[month.sign] : '')}
					oninput={(minutes) => pin(yearFirst + minutes / 1440)}
				/>
			</div>
		</div>
	</div>
{/snippet}

{#if dashboard}
	<div class="profections standalone" style:--dock="0px" style:--switch="0px" style:--bar="{barHeight}px">
		{#if clock < birth && moment < birth}
			<p>{copy.before}</p>
		{:else}
			{@render toolbar()}
			<div class="day">
				<div class="day-heading">
					<h2 tabindex="-1" bind:this={dayHeading}>{m.dayDashboard.title}</h2>
					<time datetime={instant(minute).toISOString()}>
						{format.format(instant(minute))}
						{zone}
					</time>
					{#if covered && placeZone !== 'UTC'}
						<button type="button" aria-pressed={local} onclick={() => (local = !local)}>
							{m.angleTracks.local} · {placeZone}
						</button>
					{/if}
				</div>
				{#if dayModule}
					{#await dayModule}
						<p role="status">{m.table.calculating}</p>
					{:then module}
						<module.default
							{chart}
							moment={minute}
							{zone}
							{last}
							{planet}
							{first}
							{placeZone}
							{birthDate}
							setMinute={pin}
							focusPlanet={(id) => {
								chosenKey = null;
								planet = id;
							}}
							choose={visitPass}
							visit={visitChange}
							select={selectTransit}
						/>
					{:catch}
						<p role="alert">{m.errors.engine}</p>
					{/await}
				{:else}
					<p role="status">{m.releasing.outside}</p>
				{/if}
			</div>
		{/if}
	</div>
{:else}
	<details
		class="profections"
		class:standalone
		bind:this={panel}
		style:--lead="{lead}px"
		style:--dock={covered && rising !== null ? dockHeight + 'px' : '0px'}
		style:--switch="{switchHeight}px"
		style:--bar="{barHeight}px"
		ontoggle={(e) => {
			open = e.currentTarget.open;
			clock = now();
		}}
	>
		<summary>
			<span>
				{#if rising !== null}
					<span>{copy.title}</span> · {m.firdaria.title} · {m.releasing.title} ·
				{/if}
				{m.directions.progressed} · {m.directions.arc}
			</span>
			{#if year && moment >= birth}
				<span class="summary-value">{copy.age} {age} · {m.signs[year.sign]} · {m.bodies[year.ruler]}</span>
			{/if}
			<span class="chevron" aria-hidden="true"><TimelineChevron to="later" /></span>
		</summary>
		{#if clock < birth && moment < birth}
			<p>{copy.before}</p>
		{:else}
			{@render toolbar()}
			{#if !year || !month}<p>{m.directions.unknown}</p>{/if}
			<TimingLayout bind:this={layout} bind:switchHeight {standalone}>
				{#snippet tools(compact: boolean)}
					<TimingTools
						{compact}
						current={focus === 'all' ? undefined : focus}
						bind:pins
						bands={hasBands}
						tunnel={covered}
						hasFirdaria={isDayChart(chart) !== null}
						choose={navigate}
					/>
				{/snippet}
				{#snippet switcher()}
					<TimingFocus value={focus} bands={hasBands} tunnel={covered} choose={arrange} />
				{/snippet}
				{#snippet settings(compact: boolean)}
					<TimingSettings
						{compact}
						{chart}
						{covered}
						{hasBands}
						{placeZone}
						bind:appearance={() => appearance, setAppearance}
						bind:layers={() => layers, setLayers}
						bind:connections
						bind:mode
						bind:planet
						bind:local
						bind:lot
						bind:yearDays
						bind:nodes
						bind:days
						showWheel={() => navigate('wheel')}
					/>
				{/snippet}
				<div
					class="workspace"
					style:--split-x={columns.value / 100}
					style:--split-y={rows.value / 100}
					bind:this={workspace}
					class:focused={focus !== 'all'}
					data-focus={focus}
					class:pair={!hasBands || !covered}
				>
					{#if focus !== 'all'}
						<div class="measure" aria-hidden="true" bind:offsetWidth={spanX} bind:offsetHeight={spanY}>
							<span bind:offsetWidth={scale}></span>
						</div>
						<div class="divider vertical">
							<TimingDivider
								{...columns}
								change={(value, commit) => {
									preferredWidth = value;
									if (commit) saveSplit('width', value);
								}}
							/>
						</div>
						{#if hasBands && covered}
							<div class="divider horizontal">
								<TimingDivider
									{...rows}
									change={(value, commit) => {
										preferredHeight = value;
										if (commit) saveSplit('height', value);
									}}
								/>
							</div>
						{/if}
					{/if}
					<div class="overview">
						<div class="finder">
							<ElectionSearch
								bind:this={search}
								{chart}
								{first}
								{last}
								moment={minute}
								{active}
								choose={showMatch}
							/>
						</div>
						{#if year && month}
							<div
								tabindex="-1"
								role="region"
								aria-label={copy.overview}
								data-pane="bands"
								class:primary={focus === 'bands'}
							>
								<TimingOverview
									{zone}
									{chart}
									moment={minute}
									choose={pin}
									{lot}
									{yearDays}
									nodeOrder={nodes}
								/>
							</div>
						{/if}
						{@render transitTunnel()}
					</div>

					<div
						class="sky"
						tabindex="-1"
						role="region"
						aria-label={m.timingFocus.wheel}
						data-pane="wheel"
						class:primary={focus === 'wheel'}
					>
						<TimingSky
							{birthDate}
							bind:chosenKey
							bind:appearance={() => appearance, setAppearance}
							bind:layers={() => layers, setLayers}
							bind:connections
							bind:mode
							bind:planet
							{zone}
							bind:this={comparison}
							{chart}
							moment={minute}
							{active}
						/>
					</div>
					{#if year && month}<div class="main">
							<div class="columns">
								<section class="cycle">
									<h3 tabindex="-1">{copy.cycle}</h3>
									<div class="grid">
										{#each cycle as n (n)}
											{@const sign = ((rising ?? 0) + n) % 12}
											<button
												type="button"
												aria-pressed={n === age}
												aria-label={copy.age + ' ' + n + ' · ' + m.signs[sign]}
												onclick={() => choose(n)}
											>
												<span class="sym" aria-hidden="true">{SIGN_GLYPHS[sign]}</span>{n}
											</button>
										{/each}
									</div>
									<div aria-live="polite">{@render period(year, copy.ruler)}</div>
								</section>
								<section class="months">
									<h3 tabindex="-1">{copy.months}</h3>
									<div class="grid">
										{#each year.months as segment, i (segment.start)}
											<button
												type="button"
												aria-pressed={month === segment}
												aria-label={copy.months + ' ' + (i + 1) + ' · ' + m.signs[segment.sign]}
												onclick={() => pin(segment.start)}
											>
												<span class="sym" aria-hidden="true">
													{SIGN_GLYPHS[segment.sign]}
												</span>{i + 1}
											</button>
										{/each}
									</div>
									<div aria-live="polite">{@render period(month, copy.monthRuler)}</div>
								</section>
							</div>
							<p>
								{copy.method}{#if leap}
									{copy.leap}{/if}
							</p>
							<Firdaria {zone} {chart} moment={minute} choose={pin} bind:nodes />
							<Releasing {zone} {chart} moment={minute} choose={pin} bind:lot bind:yearDays />
						</div>{/if}
				</div>
			</TimingLayout>
			{#if covered && year && month}
				<div class="dock" bind:offsetHeight={dockHeight}>
					<AngleDock
						bind:this={dock}
						{chart}
						{placeZone}
						bind:local
						moment={minute}
						min={Math.max(first, SKY_FROM)}
						max={Math.min(last, SKY_UNTIL - MINUTE)}
						choose={pin}
					/>
				</div>
			{/if}
		{/if}
	</details>
{/if}

<style>
	/* Each planet's colour, as on the astrocartography map. */
	.profections {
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
	}
	:global(:root[data-theme='light']) .profections {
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

	.profections {
		container-type: inline-size;
		/* Keeps the toolbar's z-index inside this panel. */
		isolation: isolate;
		margin-top: 1.5rem;
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		background: var(--panel);
		padding: 0.5rem 1rem;
		overflow-wrap: anywhere;
	}
	summary,
	.nav,
	.period {
		display: flex;
		align-items: center;
		gap: 0.5rem 1rem;
		flex-wrap: wrap;
	}
	summary {
		cursor: pointer;
		min-height: 2.75rem;
		list-style: none;
		font: 500 1.5rem/1.2 var(--serif);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.summary-value {
		margin-inline-start: auto;
		font: 500 0.9375rem var(--sans);
		color: var(--metal);
	}
	.chevron {
		transform: rotate(90deg);
		color: var(--metal);
		font: 1.25rem var(--sans);
	}
	[open] .chevron {
		transform: rotate(-90deg);
	}
	/* Opaque and as wide as the panel, so nothing shows through or beside it while it sticks. */
	.toolbar {
		z-index: 3;
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.5rem 1.25rem;
		margin: 0.5rem -1rem 1rem;
		padding: 0.5rem 1rem;
		background: var(--panel);
		border-block: 1px solid var(--line);
	}
	.nav {
		justify-content: center;
		gap: 0.5rem;
		flex-wrap: nowrap;
	}
	button {
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
		min-height: 2.75rem;
		min-width: 2.75rem;
		padding: 0.25rem;
	}
	.nav button {
		padding-inline: 0.75rem;
	}
	.nav button[aria-label] {
		display: grid;
		place-items: center;
	}
	button:hover {
		transform: none;
	}
	button[aria-pressed='true'],
	button:not([aria-disabled='true']):hover {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	button[aria-disabled='true'] {
		opacity: 0.5;
		cursor: default;
	}
	:is(summary, button, input):focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.scrub {
		display: flex;
		flex: 1 1 44rem;
		align-items: end;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		min-width: 0;
	}
	.scrub > button {
		padding-inline: 0.75rem;
	}
	.scrub label {
		display: grid;
		gap: 0.375rem;
		min-width: 0;
		color: var(--dim);
		font: 500 0.875rem var(--sans);
	}
	input {
		min-height: 2.75rem;
		min-width: 0;
		width: 100%;
		box-sizing: border-box;
		accent-color: var(--metal);
		margin: 0;
		cursor: pointer;
	}
	input[type='datetime-local'] {
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		padding: 0.375rem;
		font: 1rem var(--sans);
	}
	.track {
		--range-surface: var(--panel);
		flex: 1 1 16rem;
		min-width: 0;
	}
	.mobile-time {
		display: none;
	}
	.signs {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		color: var(--dim);
		text-align: center;
	}
	.signs .sym {
		font-size: clamp(0.875rem, 6cqw, 1.25rem);
	}
	.signs .active {
		color: var(--metal);
		background: var(--glow);
		border-radius: var(--chip-radius);
	}
	.transit-tunnel {
		margin-block: 0.75rem 1rem;
		min-width: 0;
	}
	.overview {
		min-width: 0;
	}
	.workspace {
		scroll-margin-top: calc(var(--bar) + var(--switch));
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	.sky {
		min-width: 0;
	}
	/* Its own container: the year and month grids follow this column's width, not the whole panel's. */
	.main {
		container-type: inline-size;
		min-width: 0;
	}
	.columns {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.5rem;
	}
	h3 {
		font-size: 1rem;
		margin: 0 0 0.625rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 0.375rem;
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
		font-size: 0.875rem;
		color: var(--dim);
	}
	.period strong {
		display: block;
		color: var(--ink);
		font-size: 1.0625rem;
	}
	.dates {
		font-variant-numeric: tabular-nums;
	}
	p {
		color: var(--dim);
		font-size: 0.875rem;
		margin: 1rem 0 0.5rem;
	}
	/* Narrow panels: the toolbar's boxes dissolve, so the buttons and the date scroll away and only the track and its timestamp stick.
	   The whole toolbar would cover about a third of a phone. */
	@container (max-width: 48rem) {
		.mobile-time {
			display: block;
			text-align: center;
			font: 500 0.8125rem/1.5 var(--sans);
			font-variant-numeric: tabular-nums;
			color: var(--metal);
			margin-bottom: 0.25rem;
		}
		.toolbar,
		.scrub {
			display: contents;
		}
		.nav {
			margin-block: 0.75rem;
		}
		.scrub > button {
			display: block;
			width: 100%;
			margin-top: 0.625rem;
		}
		.track {
			z-index: 3;
			margin: 0.625rem -1rem 1rem;
			padding: 0.375rem 1rem 0;
			background: var(--panel);
			border-block: 1px solid var(--line);
		}
	}
	@container (min-width: 52rem) {
		.workspace {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			column-gap: 1.5rem;
		}
		.overview {
			grid-area: 1 / 1;
		}
		.main {
			grid-area: 2 / 1;
		}
		.sky {
			grid-row: 1 / span 2;
			grid-column: 2;
			align-self: start;
		}
	}
	@container (min-width: 52rem) {
		.workspace:has(.sky :global(details:not([open]))) .sky {
			grid-row: 1;
		}
		.workspace:has(.sky :global(details:not([open]))) .main {
			grid-column: 1 / -1;
		}
	}
	/* Room for both wheels side by side (ReturnCharts needs 40rem inside), with Firdaria still at its wide layout. */
	@container (min-width: 87rem) {
		.workspace {
			grid-template-columns: minmax(0, 1fr) 43rem;
		}
	}
	.dock {
		position: sticky;
		bottom: 0;
		z-index: 2;
		margin: 1rem -1rem 0;
	}
	@media (max-height: 39.99em) {
		.dock {
			position: static;
		}
	}
	/* Nothing sticks on short screens (a phone on its side, a zoomed page). */
	@media (min-height: 30em) {
		.overview :global(:is(a, button, input, select, summary, [tabindex])),
		.workspace :global(:is(a, button, input, select, summary, [tabindex])),
		.day :global(:is(a, button, input, select, summary, [tabindex])) {
			/* Focus moving backwards must not land under the bar. */
			scroll-margin-top: calc(var(--bar) + var(--switch) + 0.5rem);
			scroll-margin-bottom: calc(var(--dock) + 0.5rem);
		}
		@container (max-width: 48rem) {
			.track {
				position: sticky;
				top: 0;
			}
		}
	}
	@media (min-height: 40em) {
		.toolbar {
			position: sticky;
			top: 0;
		}
		@container (min-width: 52rem) {
			/* Scrolls by itself when the open wheels are taller than the screen. The padding leaves room for focus rings. */
			.sky {
				position: sticky;
				top: calc(var(--bar) + var(--switch) + 0.5rem);
				--wheel-room: calc(100svh - var(--bar) - var(--switch) - var(--dock) - 14rem);
				max-height: calc(100svh - var(--bar) - var(--switch) - var(--dock) - 1rem);
				margin: -0.25rem;
				padding: 0.25rem;
				overflow-y: auto;
				scrollbar-width: thin;
			}
			.sky :global(:is(a, button, input, select, summary, [tabindex])) {
				scroll-margin-top: 0.5rem;
				scroll-margin-bottom: 0.5rem;
			}
		}
	}
	.focused .overview {
		display: contents;
	}
	.day {
		min-width: 0;
		margin-block: 0.75rem;
	}
	.day-heading {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
		min-height: 2.75rem;
		margin-bottom: 0.5rem;
	}
	.day-heading h2 {
		margin: 0;
		font: 500 1.25rem/1.25 var(--serif);
	}
	.day-heading h2:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.day-heading time {
		margin-inline-start: auto;
		color: var(--metal);
		font: 500 0.875rem/1.4 var(--sans);
		font-variant-numeric: tabular-nums;
	}
	.day-heading button {
		max-width: 100%;
		padding-inline: 0.75rem;
	}
	.focused .finder {
		grid-row: 2;
		grid-column: 1 / -1;
		margin-top: 1rem;
	}
	.focused .main {
		grid-column: 1 / -1;
		grid-row: 3;
	}
	.focused [data-pane] {
		min-width: 0;
		margin: 0;
		grid-area: 1 / 1;
	}
	.measure,
	.divider {
		display: none;
	}
	@container (width < 52rem) {
		.focused [data-pane]:not(.primary) {
			display: none;
		}
	}
	@container (min-width: 52rem) {
		.workspace.focused {
			--room: max(
				var(--room-floor, 32rem),
				calc(100svh - var(--lead) - var(--bar) - var(--switch) - var(--dock) - 1rem)
			);
			--usable: calc(var(--room) - 0.75rem);
			--lower: calc(var(--usable) * (1 - var(--split-y)));
			grid-template-columns: calc((100% - 0.75rem) * var(--split-x)) minmax(0, 1fr);
			grid-template-rows: calc(var(--usable) * var(--split-y)) var(--lower) auto auto;
			gap: 0.75rem;
		}
		.measure {
			display: block;
			grid-area: 1 / 1 / 3 / 3;
			visibility: hidden;
			width: calc(100% - 0.75rem);
			height: var(--usable);
		}
		.measure span {
			display: block;
			width: 10rem;
		}
		.divider {
			display: grid;
			z-index: 1;
		}
		.vertical {
			grid-area: 1 / 1 / 3 / 2;
			justify-self: end;
			width: 0.75rem;
			margin-right: -0.75rem;
		}
		.horizontal {
			grid-area: 1 / 2;
			align-self: end;
			height: 0.75rem;
			margin-bottom: -0.75rem;
		}
		.focused .finder {
			grid-row: 3;
		}
		.workspace.focused .main {
			grid-row: 4;
		}
		.workspace.focused [data-pane] {
			grid-column: 2;
			grid-row: 1;
			align-self: stretch;
			position: static;
			overflow: auto;
			scrollbar-width: thin;
			border: 1px solid var(--line);
			border-radius: var(--menu-radius);
			padding: 0.5rem;
			--wheel-room: calc(var(--room) - 13rem);
		}
		.workspace.focused [data-pane].primary {
			grid-column: 1;
			grid-row: 1 / 3;
			--tunnel-height: min(31rem, calc(var(--room) - 6rem));
		}
		.workspace.focused .sky:not(.primary),
		.workspace.focused[data-focus='wheel'] .transit-tunnel {
			grid-row: 2;
		}
		.workspace.focused.pair [data-pane]:not(.primary) {
			grid-row: 1 / 3;
		}
		.focused [data-pane] :global(:is(a, button, input, select, summary, [tabindex])) {
			scroll-margin-block: 0.5rem;
		}
		.focused [data-pane='bands'] :global(section.overview) {
			margin: 0;
		}
		.focused [data-pane='bands']:not(.primary) {
			container: mini-bands / inline-size;
		}
		.focused:not(.pair) .sky:not(.primary) {
			container: mini-wheel / inline-size;
			--wheel-preview: calc(var(--lower) - 5.125rem);
		}
		.focused .transit-tunnel:not(.primary) {
			--tunnel-height: clamp(9rem, calc(var(--lower) - 5.625rem), 14rem);
		}
	}
	[data-pane]:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: -2px;
	}
	/* Two grids of six 2.75rem buttons need this much. */
	@container (max-width: 38.5rem) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@container (max-width: 42rem) {
		summary {
			display: grid;
			grid-template-columns: 1fr auto;
			gap: 0.25rem;
			padding-block: 0.375rem;
			font-size: 1.25rem;
		}
		.summary-value {
			grid-column: 1;
			margin-inline-start: 0;
		}
		.chevron {
			grid-column: 2;
			grid-row: 1;
		}
	}
	@container (max-width: 20rem) {
		.grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	/* The panel as a page of its own: no card around it, and less space above the panes. */
	.profections.standalone {
		/* Two 14rem panes, the least the divider allows. */
		--room-floor: 28.75rem;
		margin-top: 0;
		padding-block: 0;
		border: 0;
		border-radius: 0;
	}
	/* Hidden, not removed: without a summary the browser adds its own "Details" label. */
	.profections.standalone > summary {
		display: none;
	}
	.profections.standalone > .toolbar {
		margin-block: 0 0.25rem;
	}
</style>

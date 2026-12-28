<script lang="ts">
	import { onDestroy, onMount, type Snippet } from 'svelte';
	import type { ChartSettings, HouseSystem } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { isFutureDate, MIN_BIRTH_DATE, todayIso } from '$lib/time/dates';
	import { formatOffset, formatOffsetSeconds, resolveBirthTime, type BirthTimeResult } from '$lib/time/resolve';
	import { samePerson } from '$lib/people/people';
	import { castBlocker } from './blocker';
	import AdvancedSettings from './AdvancedSettings.svelte';
	import DateField from './DateField.svelte';
	import PlaceSearch from './PlaceSearch.svelte';
	import type { BirthFormValue } from './types';
	import PersonChip, { type Chip } from './PersonChip.svelte';
	import { dropPickedHour, hourPicked, pickHour } from './repeatedHour';
	import { clockOpensPicker } from './timePicker';

	let {
		value = $bindable(),
		oncast,
		second,
		chip,
		submitLabel,
		settingsMode = 'full',
		above
	}: {
		value: BirthFormValue;
		oncast: () => void;
		/** Second-person mode: no settings block, the first chart's settings are used; Cancel only with `oncancel`. */
		second?: { first: BirthFormValue; settings: ChartSettings; oncancel?: () => void };
		/** The Compatibility tab's person chip over the fields (it replaces the second form's own heading). */
		chip?: Chip;
		/** The button's text, when it is not "Cast my chart" or "Show compatibility". */
		submitLabel?: string;
		/** 'node': the settings block holds only the node (the Vedic page fixes zodiac and houses itself); 'none': no settings. */
		settingsMode?: 'full' | 'node' | 'none';
		/** Under the heading, before the fields: the saved people to pick from instead of typing. */
		above?: Snippet;
	} = $props();
	const sx = $derived(second ? '-b' : '');
	const msg = $derived(i18n.m);

	// The time field reads value.time directly so a form filled from a share link shows the right time.
	let remembered = $state('12:00');

	/**
	 * The time field's clock is drawn by us, like the date field's calendar: Chrome draws its own icon there,
	 * Safari and Firefox none, so the two fields looked different by browser. The clock lets taps through to the
	 * field (iOS opens its time wheel only for a tap on the input itself); a click on it elsewhere opens the
	 * browser's time picker where there is one.
	 */
	/** What pressed the time field last: Safari does not say on the click itself whether it was a finger. */
	let lastPointer = 'mouse';
	function clockClick(e: MouseEvent & { currentTarget: HTMLInputElement }) {
		if (!clockOpensPicker(lastPointer)) return;
		const clock = e.currentTarget.nextElementSibling;
		if (!clock || e.clientX < clock.getBoundingClientRect().left) return;
		// Mac Safari has no time picker, and a click on the field's empty right edge does not enter it: focus
		// puts the caret on the hours, ready for digits or the arrow keys. Then the picker, where there is one.
		e.currentTarget.focus();
		try {
			e.currentTarget.showPicker();
		} catch {
			// No picker for time fields here (Mac Safari, older browsers): the focus above is what the click does.
		}
	}
	let editingOffset = $state(false);
	// Set on the client: the page is prerendered, so the build date must not become the limit.
	let today = $state('2399-12-31');
	onMount(() => (today = todayIso()));
	const future = $derived(/^\d{4}-\d{2}-\d{2}$/.test(value.date) && isFutureDate(value.date, today));
	const tooEarly = $derived(/^\d{4}-\d{2}-\d{2}$/.test(value.date) && value.date < MIN_BIRTH_DATE);
	/** Why "Cast my chart" is inactive, in its tooltip (future/too-early dates have their own message). */
	const duplicate = $derived(second && samePerson(second.first, value));
	const blocker = $derived(
		duplicate ? msg.pair.samePerson : future || tooEarly ? null : castBlocker(value, msg, second ? 'other' : 'own')
	);
	let offsetText = $state('');
	let offsetError = $state('');

	const HOUSE_ORDER: HouseSystem[] = [
		'placidus',
		'whole-sign',
		'koch',
		'equal',
		'porphyry',
		'regiomontanus',
		'campanus'
	];

	const resolved = $derived.by<BirthTimeResult | null>(() => {
		if (
			future ||
			tooEarly ||
			!value.place ||
			!/^\d{4}-\d{2}-\d{2}$/.test(value.date) ||
			!(value.time === null || /^\d{2}:\d{2}$/.test(value.time))
		)
			return null;
		try {
			return resolveBirthTime({
				date: value.date,
				time: value.time,
				tz: value.place.tz,
				lon: value.place.lon,
				offsetOverrideMinutes: value.offsetOverrideMinutes,
				overlap: value.overlap
			});
		} catch {
			return null;
		}
	});

	const offsetTyped = $derived(value.offsetOverrideMinutes !== undefined && !hourPicked(value, resolved));
	function pick(hour: 'earlier' | 'later', offsetMinutes: number) {
		pickHour(value, hour, offsetMinutes);
		// An offset editor left open over another time would come back with that one's offset.
		editingOffset = false;
	}

	/** Zodiac, houses and node of the first chart, named as the settings fields name them. */
	function settingNames(s: ChartSettings): string {
		return [
			s.zodiac === 'tropical' ? msg.form.tropical : msg.form.sidereal,
			msg.form.houseSystems[s.houseSystem],
			nodeName(s),
			...(second && s.advanced ? [msg.form.customAdvanced] : [])
		].join(', ');
	}
	const nodeName = (s: ChartSettings) => (s.node === 'mean' ? msg.form.meanNode : msg.form.trueNode);

	function saveOffset() {
		const m = offsetText
			.trim()
			.replace('−', '-')
			.match(/^(?:UTC)?\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/i);
		if (!m || Number(m[2]) > 14 || Number(m[3] ?? 0) > 59) {
			offsetError = msg.form.offsetFormatError;
			return;
		}
		value.overlap = undefined;
		value.offsetOverrideMinutes = (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
		offsetError = '';
		editingOffset = false;
	}

	/** "Cast my chart" can't run yet: details are missing or wrong (Enter in a field still submits, so it is checked here too). */
	const blocked = $derived(Boolean(duplicate) || resolved?.status !== 'ok');
	/** The tooltip that says what is missing, shown for a moment after a tap or click on the inactive button. */
	let tipShown = $state(false);
	/** Esc hides the tooltip until the pointer or the focus leaves the button. */
	let tipDismissed = $state(false);
	let tipTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(tipTimer));
	function castClick(e: MouseEvent) {
		if (!blocked) return;
		e.preventDefault();
		if (!blocker) return;
		tipDismissed = false;
		tipShown = true;
		clearTimeout(tipTimer);
		tipTimer = setTimeout(() => (tipShown = false), 2200);
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!blocked) oncast();
	}
</script>

<form onsubmit={submit} novalidate>
	{#if chip}
		<div class="chip"><PersonChip {chip} /></div>
	{:else if second}
		<h2 class="second-title">{msg.pair.secondTitle}</h2>
		<p class="fine second-local">{msg.pair.secondLocal}</p>
	{/if}
	{@render above?.()}
	<!-- Date and time share one row; "unknown time" sits under it. -->
	<div class="pair when">
		<DateField
			idSuffix={sx}
			bind:value={value.date}
			onchange={() => {
				value.overlap = undefined;
				value.offsetOverrideMinutes = undefined;
			}}
		/>
		<div class="field">
			<label for="time{sx}">{msg.form.time}</label>
			<div class="time-box">
				<input
					id="time{sx}"
					class="time-input"
					type="time"
					disabled={value.time === null}
					value={value.time ?? remembered}
					oninput={(e) => {
						dropPickedHour(value, resolved);
						value.time = e.currentTarget.value;
					}}
					onpointerdown={(e) => (lastPointer = e.pointerType)}
					onclick={clockClick}
				/>
				<svg class="clock" viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" />
				</svg>
			</div>
		</div>
	</div>
	{#if future}<p class="note err" role="alert">{msg.form.future}</p>{/if}
	{#if tooEarly}<p class="note err" role="alert">{msg.form.tooEarly}</p>{/if}
	<label class="check unknown">
		<input
			type="checkbox"
			checked={value.time === null}
			onchange={(e) => {
				dropPickedHour(value, resolved);
				if (e.currentTarget.checked) {
					remembered = value.time ?? remembered;
					value.time = null;
				} else value.time = remembered;
			}}
		/>
		{msg.form.unknownTime}
	</label>

	<PlaceSearch
		idSuffix={sx}
		bind:place={
			() => value.place,
			(place) => {
				dropPickedHour(value, resolved);
				value.place = place;
			}
		}
	/>

	{#if resolved?.status === 'ok'}
		<div class="offset">
			{#if editingOffset}
				<!-- Labelled like the other fields; a real Save button the height of the field, and a way out. -->
				<div class="offset-edit">
					<label for="offset{sx}">{msg.form.offsetLabel}</label>
					<div class="offset-row">
						<input
							id="offset{sx}"
							placeholder="+04:00"
							autocomplete="off"
							bind:value={offsetText}
							onkeydown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									saveOffset();
								} else if (e.key === 'Escape') {
									editingOffset = false;
									offsetError = '';
								}
							}}
						/>
						<button type="button" class="save" onclick={saveOffset}>{msg.form.offsetSave}</button>
						<button
							type="button"
							class="link"
							onclick={() => ((editingOffset = false), (offsetError = ''))}
						>
							{msg.form.offsetCancel}
						</button>
					</div>
					{#if offsetError}<p class="err" role="alert">{offsetError}</p>{/if}
				</div>
			{:else}
				<span class="mono">{formatOffsetSeconds(resolved.offsetSeconds)}</span>
				<span>
					· {offsetTyped ? msg.form.offsetSetByYou : resolved.lmt ? msg.form.offsetLmt : value.place?.tz}
				</span>
				{#if resolved.dst}<span>· {msg.form.offsetDst}</span>{/if}
				<button
					type="button"
					class="link"
					onclick={() => {
						offsetText = formatOffset(resolved.offsetMinutes).replace('UTC', '').replace('−', '-');
						editingOffset = true;
					}}
				>
					{msg.form.offsetEdit}
				</button>
				{#if offsetTyped}<button
						type="button"
						class="link"
						onclick={() => (value.offsetOverrideMinutes = undefined)}
					>
						{msg.form.offsetReset}
					</button>{/if}
			{/if}
		</div>
		{#if resolved.pre1970}<p class="note">{msg.form.pre1970}</p>{/if}
		{#if resolved.lmt}<p class="note">{msg.form.lmtNote}</p>{/if}
		{#if resolved.yearNote === 'limited-testing'}<p class="note">{msg.form.limitedTesting}</p>{/if}
	{:else if resolved?.status === 'overlap'}
		<p class="note">{msg.form.overlap(value.place?.tz ?? '')}</p>
		<div class="choices">
			<button type="button" class="ghost" onclick={() => pick('earlier', resolved.earlierOffsetMinutes)}>
				{msg.form.overlapFirst(formatOffset(resolved.earlierOffsetMinutes))}
			</button>
			<button type="button" class="ghost" onclick={() => pick('later', resolved.laterOffsetMinutes)}>
				{msg.form.overlapSecond(formatOffset(resolved.laterOffsetMinutes))}
			</button>
		</div>
	{:else if resolved?.status === 'gap'}
		<p class="note">
			{msg.form.gap}
			<button type="button" class="link" onclick={() => (value.time = resolved.suggestedTime)}>
				{msg.form.gapUse(resolved.suggestedTime)}
			</button>
		</p>
	{:else if resolved?.status === 'out-of-range'}
		<p class="note err">{msg.form.outOfRange}</p>
	{/if}

	<!-- Closed by default (as before eb7ef18): friends testing the site were baffled by zodiac, houses and node, and
	     most people keep the defaults. The closed row says what is set, so nobody has to open it to know. -->
	{#if second && settingsMode !== 'none'}
		<p class="fine same">{msg.pair.sameSettings(settingNames(second.settings))}</p>
	{:else if settingsMode === 'none'}
		<!-- No settings: the page's result doesn't depend on them (the astrocartography lines). -->
	{:else}
		<details class="settings">
			<summary>
				<span class="s-title">{msg.form.settings}</span>
				<span class="s-now">
					{settingsMode === 'node' ? nodeName(value.settings) : settingNames(value.settings)}
				</span>
				<svg class="s-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
			</summary>
			<div class="s-body">
				{#if settingsMode === 'full'}
					<div class="pair">
						<div class="field">
							<label for="zodiac">{msg.form.zodiac}</label>
							<select id="zodiac" bind:value={value.settings.zodiac}>
								<option value="tropical">{msg.form.tropical}</option>
								<option value="sidereal-lahiri">{msg.form.sidereal}</option>
							</select>
						</div>
						<div class="field">
							<label for="houses">{msg.form.houses}</label>
							<select id="houses" bind:value={value.settings.houseSystem}>
								{#each HOUSE_ORDER as v}<option value={v}>{msg.form.houseSystems[v]}</option>{/each}
							</select>
						</div>
					</div>
				{/if}
				<div class="field">
					<label for="node">{msg.form.node}</label>
					<select id="node" bind:value={value.settings.node}>
						<option value="mean">{msg.form.meanNode}</option>
						<option value="true">{msg.form.trueNode}</option>
					</select>
				</div>
			</div>
		</details>
		{#if settingsMode === 'full'}
			<details class="settings advanced">
				<summary>
					<span class="s-title">{msg.form.advanced}</span>
					<span class="s-now">{value.settings.advanced ? msg.form.customAdvanced : ''}</span>
					<svg class="s-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
				</summary>
				<AdvancedSettings bind:value={value.settings.advanced} />
			</details>
		{/if}
	{/if}

	<!-- What is still missing is a tooltip over the button, not a line under it: on hover, on keyboard focus and for a
	     moment after a tap (phones have no hover). So the button stays focusable while inactive (aria-disabled). -->
	<div class="cast-wrap">
		<button
			class="cast"
			type="submit"
			aria-disabled={blocked}
			aria-describedby={blocker ? `cast-blocker${sx}` : undefined}
			onclick={castClick}
			onkeydown={(e) => {
				if (e.key !== 'Escape' || !blocker) return;
				tipDismissed = true;
				tipShown = false;
			}}
			onblur={() => (tipDismissed = false)}
			onpointerleave={() => (tipDismissed = false)}
		>
			{submitLabel ?? (second ? msg.pair.show : msg.form.cast)}
			<svg
				width="1.25em"
				height="1.25em"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M4 12h16m-6-6 6 6-6 6" />
			</svg>
		</button>
		{#if blocker}<span
				class="tip"
				class:shown={tipShown}
				class:dismissed={tipDismissed}
				id="cast-blocker{sx}"
				role="tooltip"
			>
				{blocker}
			</span>{/if}
	</div>
	{#if second?.oncancel}<button type="button" class="link cancel" onclick={second.oncancel}>
			{msg.pair.cancel}
		</button>{/if}
</form>

<style>
	label {
		display: block;
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--ink);
		margin: 0 0 0.375rem;
	}
	.field {
		margin-bottom: 0.875rem;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
	}
	input,
	select {
		width: 100%;
		background: var(--panel);
		border: 1px solid var(--line);
		color: var(--ink);
		font: 500 0.9375rem var(--mono);
		padding: 0.625rem 0.75rem;
		outline: 0;
		border-radius: 0.625rem;
	}
	select {
		background-color: var(--bg);
		font-family: var(--sans);
	}
	input:focus,
	select:focus {
		border-color: var(--metal);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--metal) 16%, transparent);
	}
	input:disabled {
		opacity: 0.4;
	}
	/* The native time field is taller than a text field (clock icon); pin it to the date field's height. */
	.time-input {
		box-sizing: border-box;
		height: 2.875rem;
		padding-right: 2.25rem;
		cursor: text;
	}
	/* Our own clock instead of the browser's (Chrome only draws one): same size and place as the date's calendar. */
	.time-input::-webkit-calendar-picker-indicator {
		display: none;
	}
	.time-box {
		position: relative;
	}
	.clock {
		position: absolute;
		right: 0.625rem;
		top: 50%;
		transform: translateY(-50%);
		width: 1.125rem;
		height: 1.125rem;
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
		pointer-events: none;
	}
	.time-input:disabled + .clock {
		opacity: 0.4;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		text-transform: none;
		letter-spacing: 0;
		font: 400 0.8125rem var(--sans);
		color: var(--dim);
		margin: 0;
	}
	.when {
		align-items: start;
	}
	.when .field {
		margin-bottom: 0.25rem;
	}
	/* Air between the date (and its spelled-out echo) and the checkbox, and below it before the place. */
	.unknown {
		margin: 0.125rem 0 1rem;
		cursor: pointer;
	}
	/* No browser margin: the box lines up with the fields' left edge. */
	.check input:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.check input {
		width: 1rem;
		height: 1rem;
		padding: 0;
		margin: 0;
		accent-color: var(--metal);
		cursor: pointer;
	}
	.offset {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.8125rem;
		color: var(--dim);
		margin: -0.25rem 0 0.5rem;
	}
	.offset .mono {
		color: var(--ink);
	}
	.offset-edit {
		width: 100%;
	}
	.offset-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.offset-row input {
		width: 7rem;
		flex: none;
		box-sizing: border-box;
		height: 2.375rem;
	}
	.save {
		flex: none;
		height: 2.375rem;
		padding: 0 1rem;
		background: transparent;
		border: 1px solid var(--metal);
		color: var(--metal);
		font: 600 0.8125rem var(--sans);
		text-transform: capitalize;
	}
	.save:hover {
		background: color-mix(in srgb, var(--metal) 14%, transparent);
	}
	.offset-edit .err {
		margin: 0.375rem 0 0;
	}
	.note {
		font-size: 0.75rem;
		color: var(--metal);
		margin: 0 0 0.5rem;
	}
	.err {
		color: var(--hard);
		font-size: 0.75rem;
	}
	.choices {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.625rem;
	}
	.ghost {
		flex: 1;
		padding: 0.625rem;
		background: transparent;
		border: 1px solid var(--line);
		color: var(--ink);
	}
	.link {
		background: none;
		border: 0;
		padding: 0;
		color: var(--metal);
		font: 400 0.75rem var(--sans);
		text-decoration: underline;
		text-underline-offset: 0.1875rem;
	}
	.link:hover {
		transform: none;
	}
	/* Just more fields of the form: no line, no visible title (the legend stays for screen readers). */
	/* One quiet row like the fields above (label left, hairline under it); opens into the three selects. */
	.settings {
		min-width: 0;
		margin: 0.5rem 0 0.75rem;
	}
	.settings.advanced {
		margin-top: -0.75rem;
	}
	.settings.advanced summary {
		min-height: 2.75rem;
		display: grid;
		grid-template-columns: 1fr auto 1rem;
		gap: 0.5rem;
	}
	.advanced .s-now {
		width: auto;
		white-space: normal;
		color: var(--metal);
	}
	.settings summary {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 2.5rem;
		list-style: none;
		cursor: pointer;
		border-bottom: 1px solid var(--line);
	}
	.settings summary::-webkit-details-marker {
		display: none;
	}
	.settings summary:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.s-title {
		flex: none;
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--ink);
	}
	/* width 0 + flex-grow: the summary takes what is left and never widens the card (one-line text otherwise sets
	   the card's minimum width, and on phones the page scrolled sideways). */
	.s-now {
		flex: 1 1 0;
		width: 0;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		text-align: right;
		font-size: 0.8125rem;
		color: var(--dim);
	}
	.s-chev {
		flex: none;
		width: 1rem;
		height: 1rem;
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 0.2s;
	}
	.settings[open] .s-chev {
		transform: rotate(180deg);
	}
	.s-body {
		padding-top: 1rem;
	}
	.cast-wrap {
		position: relative;
		margin-top: 0.25rem;
	}
	.cast {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		width: 100%;
		padding: 0.9375rem;
		background: var(--metal);
		border: 1px solid var(--metal);
		color: var(--btn-ink);
		border-radius: var(--control-radius);
		font: 600 1rem var(--sans);
	}
	.cast[aria-disabled='true'] {
		opacity: 0.7;
		cursor: not-allowed;
		transform: none;
	}
	/* The tooltip: centred above the button, wrapping long translations; as "Copy link" in the share menu. */
	.tip {
		position: absolute;
		left: 50%;
		bottom: calc(100% + 0.5rem);
		z-index: 2;
		width: max-content;
		max-width: min(22rem, 100%);
		padding: 0.5rem 0.75rem;
		border-radius: var(--chip-radius);
		background: var(--ink);
		color: var(--bg);
		font: 500 0.8125rem/1.35 var(--sans);
		text-align: center;
		pointer-events: none;
		opacity: 0;
		transform: translate(-50%, 0.125rem);
		transition:
			opacity 0.12s,
			transform 0.12s;
	}
	.tip::after {
		content: '';
		position: absolute;
		top: 100%;
		left: 50%;
		margin-left: -0.3125rem;
		border: 0.3125rem solid transparent;
		border-top-color: var(--ink);
	}
	.cast:focus-visible + .tip,
	.tip.shown {
		opacity: 1;
		transform: translate(-50%, 0);
	}
	/* Hover only where there is a real one: a phone's tap would leave it stuck on. */
	@media (hover: hover) {
		.cast-wrap:hover .tip {
			opacity: 1;
			transform: translate(-50%, 0);
		}
	}
	.cast-wrap .tip.dismissed {
		opacity: 0;
	}
	.fine {
		text-align: center;
		font-size: 0.75rem;
		color: var(--dim);
		margin: 0.5rem 0 0;
	}
	.chip {
		margin: 0 0 1.125rem;
	}
	.second-title {
		font: 600 1.125rem var(--sans);
		color: var(--ink);
		margin: 0 0 0.5rem;
	}
	.second-local {
		margin: 0 0 1.5rem;
	}
	.same {
		margin: 1rem 0 0.25rem;
	}
	.cancel {
		display: block;
		margin: 1.25rem auto 0;
	}
	/* Touch: 44px targets and 16px text in fields (iOS zooms into smaller ones). */
	@media (pointer: coarse) {
		input,
		select {
			font-size: 1rem;
			min-height: 2.75rem;
		}
		.time-input {
			padding-inline: 0.5rem 2rem;
			font-family: var(--sans);
		}
		.offset-row input,
		.save {
			height: 2.75rem;
		}
		.save {
			padding: 0 1.25rem;
			font-size: 0.875rem;
		}
		.check {
			min-height: 2.75rem;
			font-size: 0.875rem;
			gap: 0.625rem;
		}
		.settings summary {
			min-height: 2.75rem;
		}
		.check input {
			width: 1.25rem;
			height: 1.25rem;
			min-height: 0;
			margin: 0;
		}
		.unknown {
			margin: 0 0 0.5rem;
		}
		.link {
			display: inline-flex;
			align-items: center;
			min-height: 2.75rem;
		}
		.cancel {
			display: flex;
			justify-content: center;
		}
	}
	/* iOS Safari draws the time field as a centred button that ignores the height above, so its line sat
	   lower than the date's. A plain field instead: text on the left, centred in the same height. */
	@supports (-webkit-touch-callout: none) {
		.time-input {
			-webkit-appearance: none;
			appearance: none;
			display: block;
			text-align: left;
			padding-block: 0;
			line-height: calc(2.875rem - 2px);
		}
		.time-input::-webkit-date-and-time-value {
			text-align: left;
			margin: 0;
		}
	}
</style>

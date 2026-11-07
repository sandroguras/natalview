<script lang="ts">
	import { onMount } from 'svelte';
	import type { HouseSystem } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { isFutureDate, MIN_BIRTH_DATE, todayIso } from '$lib/time/dates';
	import { formatOffset, formatOffsetSeconds, resolveBirthTime, type BirthTimeResult } from '$lib/time/resolve';
	import { castBlocker } from './blocker';
	import DateField from './DateField.svelte';
	import PlaceSearch from './PlaceSearch.svelte';
	import type { BirthFormValue } from './types';

	let { value = $bindable(), oncast }: { value: BirthFormValue; oncast: () => void } = $props();
	const msg = $derived(i18n.m);

	// The time field reads value.time directly so a form filled from a share link shows the right time.
	let remembered = $state('12:00');
	let editingOffset = $state(false);
	// Set on the client: the page is prerendered, so the build date must not become the limit.
	let today = $state('2399-12-31');
	onMount(() => (today = todayIso()));
	const future = $derived(/^\d{4}-\d{2}-\d{2}$/.test(value.date) && isFutureDate(value.date, today));
	const tooEarly = $derived(/^\d{4}-\d{2}-\d{2}$/.test(value.date) && value.date < MIN_BIRTH_DATE);
	/** Why "Cast my chart" is disabled, shown under it (future/too-early dates have their own message). */
	const blocker = $derived(future || tooEarly ? null : castBlocker(value, msg));
	let offsetText = $state('');
	let offsetError = $state('');

	const HOUSE_ORDER: HouseSystem[] = ['placidus', 'whole-sign', 'koch', 'equal', 'porphyry', 'regiomontanus', 'campanus'];

	const resolved = $derived.by<BirthTimeResult | null>(() => {
		if (future || tooEarly || !value.place || !/^\d{4}-\d{2}-\d{2}$/.test(value.date) || !(value.time === null || /^\d{2}:\d{2}$/.test(value.time))) return null;
		try {
			return resolveBirthTime({
				date: value.date, time: value.time, tz: value.place.tz, lon: value.place.lon,
				offsetOverrideMinutes: value.offsetOverrideMinutes, overlap: value.overlap
			});
		} catch {
			return null;
		}
	});

	function saveOffset() {
		const m = offsetText.trim().replace('−', '-').match(/^(?:UTC)?\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/i);
		if (!m || Number(m[2]) > 14 || Number(m[3] ?? 0) > 59) {
			offsetError = msg.form.offsetFormatError;
			return;
		}
		value.offsetOverrideMinutes = (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
		offsetError = '';
		editingOffset = false;
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (resolved?.status === 'ok') oncast();
	}
</script>

<form onsubmit={submit} novalidate>
	<!-- Date and time share one row; "unknown time" sits under it. -->
	<div class="pair when">
		<DateField bind:value={value.date} onchange={() => { value.overlap = undefined; value.offsetOverrideMinutes = undefined; }} />
		<div class="field">
			<label for="time">{msg.form.time}</label>
			<div class="clock-box">
				<input
					id="time"
					type="time"
					disabled={value.time === null}
					value={value.time ?? remembered}
					oninput={(e) => { value.time = e.currentTarget.value; value.overlap = undefined; }}
				/>
				<!-- Our own clock, drawn like the date field's calendar: iOS shows none, Chrome's own is hidden under it. -->
				<svg class="clock" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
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
				if (e.currentTarget.checked) {
					remembered = value.time ?? remembered;
					value.time = null;
				} else value.time = remembered;
			}}
		/>
		{msg.form.unknownTime}
	</label>

	<PlaceSearch bind:place={value.place} />

	{#if resolved?.status === 'ok'}
		<div class="offset">
			{#if editingOffset}
				<input aria-label={msg.form.offsetLabel} bind:value={offsetText} onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), saveOffset())} />
				<button type="button" class="link" onclick={saveOffset}>{msg.form.offsetSave}</button>
				{#if offsetError}<span class="err">{offsetError}</span>{/if}
			{:else}
				<span class="mono">{formatOffsetSeconds(resolved.offsetSeconds)}</span>
				<span>· {value.offsetOverrideMinutes !== undefined ? msg.form.offsetSetByYou : resolved.lmt ? msg.form.offsetLmt : value.place?.tz}</span>
				{#if resolved.dst}<span>· {msg.form.offsetDst}</span>{/if}
				<button type="button" class="link" onclick={() => { offsetText = formatOffset(resolved.offsetMinutes).replace('UTC', '').replace('−', '-'); editingOffset = true; }}>{msg.form.offsetEdit}</button>
				{#if value.offsetOverrideMinutes !== undefined}<button type="button" class="link" onclick={() => (value.offsetOverrideMinutes = undefined)}>{msg.form.offsetReset}</button>{/if}
			{/if}
		</div>
		{#if resolved.pre1970}<p class="note">{msg.form.pre1970}</p>{/if}
		{#if resolved.lmt}<p class="note">{msg.form.lmtNote}</p>{/if}
		{#if resolved.yearNote === 'limited-testing'}<p class="note">{msg.form.limitedTesting}</p>{/if}
	{:else if resolved?.status === 'overlap'}
		<p class="note">{msg.form.overlap(value.place?.tz ?? '')}</p>
		<div class="choices">
			<button type="button" class="ghost" onclick={() => (value.overlap = 'earlier')}>{msg.form.overlapFirst(formatOffset(resolved.earlierOffsetMinutes))}</button>
			<button type="button" class="ghost" onclick={() => (value.overlap = 'later')}>{msg.form.overlapSecond(formatOffset(resolved.laterOffsetMinutes))}</button>
		</div>
	{:else if resolved?.status === 'gap'}
		<p class="note">
			{msg.form.gap}
			<button type="button" class="link" onclick={() => (value.time = resolved.suggestedTime)}>{msg.form.gapUse(resolved.suggestedTime)}</button>
		</p>
	{:else if resolved?.status === 'out-of-range'}
		<p class="note err">{msg.form.outOfRange}</p>
	{/if}

	<details class="settings">
		<summary>{msg.form.settings}</summary>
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
		<div class="field">
			<label for="node">{msg.form.node}</label>
			<select id="node" bind:value={value.settings.node}>
				<option value="mean">{msg.form.meanNode}</option>
				<option value="true">{msg.form.trueNode}</option>
			</select>
		</div>
	</details>

	<button class="cast" type="submit" disabled={resolved?.status !== 'ok'} aria-describedby={blocker ? 'cast-blocker' : undefined}>{msg.form.cast}</button>
	{#if blocker}<p class="fine blocker" id="cast-blocker">{blocker}</p>{/if}
	<p class="fine">{msg.form.privacy}</p>
</form>

<style>
	label { display: block; font-size: 0.6875rem; font-weight: 600; letter-spacing: 0.11em; text-transform: uppercase; color: var(--dim); margin: 0 0 0.375rem; }
	.field { margin-bottom: 0.875rem; }
	.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
	input, select { width: 100%; background: transparent; border: 0; border-bottom: 1px solid var(--line); color: var(--ink); font: 500 0.9375rem var(--mono); padding: 0.4375rem 0; outline: 0; border-radius: 0; color-scheme: light dark; }
	select { background-color: var(--bg); font-family: var(--sans); }
	input:focus, select:focus { border-color: var(--metal); }
	input:disabled { opacity: 0.4; }
	/* The native time field is taller than a text field (clock icon); pin it to the date field's height. */
	#time { box-sizing: border-box; height: 2.375rem; padding-right: 2rem; }
	/* The clock sits where the calendar sits in the date field; Chrome's own picker button stays clickable over it. */
	.clock-box { position: relative; }
	.clock { position: absolute; right: 0.3125rem; top: 50%; transform: translateY(-50%); width: 1.125rem; height: 1.125rem; fill: none; stroke: var(--ink); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
	.clock-box:has(input:disabled) .clock { opacity: 0.4; }
	#time::-webkit-calendar-picker-indicator { position: absolute; right: 0; top: 0; width: 1.75rem; height: 100%; margin: 0; padding: 0; opacity: 0; cursor: pointer; }
	.check { display: flex; align-items: center; gap: 0.5rem; text-transform: none; letter-spacing: 0; font: 400 0.8125rem var(--sans); color: var(--dim); margin: 0; }
	.when { align-items: start; }
	.when .field { margin-bottom: 0.25rem; }
	/* Air between the date (and its spelled-out echo) and the checkbox, and below it before the place. */
	.unknown { margin: 0.875rem 0 1.375rem; }
	/* No browser margin: the box lines up with the fields' left edge. */
	.check input { width: auto; margin: 0; }
	.offset { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; font-size: 0.8125rem; color: var(--dim); margin: -0.25rem 0 0.5rem; }
	.offset .mono { color: var(--ink); }
	.offset input { width: 5.625rem; font-size: 0.8125rem; padding: 2px 0; }
	.note { font-size: 0.75rem; color: var(--metal); margin: 0 0 0.5rem; }
	.err { color: var(--hard); font-size: 0.75rem; }
	.choices { display: flex; gap: 0.5rem; margin-bottom: 0.625rem; }
	.ghost { flex: 1; padding: 0.625rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.link { background: none; border: 0; padding: 0; color: var(--metal); font: 400 0.75rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.link:hover { transform: none; }
	.settings { margin: 0.25rem 0 0.875rem; font-size: 0.8125rem; color: var(--dim); }
	.settings summary { cursor: pointer; margin-bottom: 0.625rem; }
	.cast { width: 100%; margin-top: 0.25rem; padding: 0.9375rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); letter-spacing: 0.03em; }
	.cast:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
	.fine { font-size: 0.75rem; color: var(--faint); margin: 0.75rem 0 0; }
	.blocker { color: var(--metal); }
	/* Touch: 44px targets and 16px text in fields (iOS zooms into smaller ones). */
	@media (pointer: coarse) {
		input, select { font-size: 1rem; min-height: 2.75rem; }
		#time { height: 2.75rem; padding-right: 2.75rem; }
		#time::-webkit-calendar-picker-indicator { width: 2.75rem; }
		.check { min-height: 2.75rem; font-size: 0.875rem; gap: 0.625rem; }
		.check input { width: 1.25rem; height: 1.25rem; min-height: 0; margin: 0; }
		.unknown { margin: 0.5rem 0 1rem; }
		/* Padding rather than flex, so the disclosure triangle stays. */
		.settings summary { padding: 0.75rem 0; margin-bottom: 0.25rem; }
		.link { display: inline-flex; align-items: center; min-height: 2.75rem; }
	}
	/* iOS Safari draws the time field as a centred button that ignores the height above, so its line sat
	   lower than the date's. A plain field instead: text on the left, centred in the same height. */
	@supports (-webkit-touch-callout: none) {
		#time { -webkit-appearance: none; appearance: none; display: block; text-align: left; padding: 0 2rem 0 0; line-height: calc(2.375rem - 1px); }
		#time::-webkit-date-and-time-value { text-align: left; margin: 0; }
		@media (pointer: coarse) {
			#time { line-height: calc(2.75rem - 1px); padding-right: 2.75rem; }
		}
	}
</style>

<script lang="ts">
	import Firdaria from './Firdaria.svelte';
	import Releasing from './Releasing.svelte';
	import TimingSky from './TimingSky.svelte';
	import { BODY_GLYPHS, SIGN_GLYPHS } from '$lib/astro/glyphs';
	import { useSky } from '$lib/transits/context';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';
	import TimelineRange from '$lib/transits/TimelineRange.svelte';
	import { cursorAt, fromMinute, monthStart, toMinute } from '$lib/astro/profectionCursor';
	import { birthday, MAX_PROFECTION_AGE, profectionYear, type ProfectionPeriod } from '$lib/astro/profections';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	/** One minute, in days. */
	const MINUTE = 1 / 1440;

	let { chart }: { chart: Chart } = $props();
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
	let clock = $state(now());
	const getSky = useSky();
	const sky = $derived(getSky());
	let selected = $state<number | 'today' | null>(null);
	const skyAvailable = $derived(!!sky?.on && sky.jd >= birth && sky.jd < birthday(birth, MAX_PROFECTION_AGE + 1));
	const following = $derived(selected === null && skyAvailable);
	const moment = $derived(typeof selected === 'number' ? selected : following && sky ? sky.jd : clock);
	/** The first and last whole minutes the cursor can hold. A birth time can carry seconds (local mean time). */
	const first = $derived(monthStart(birth));
	const last = $derived(minuteOf(birthday(birth, MAX_PROFECTION_AGE + 1) - MINUTE));
	/** The one selected UTC minute. The field, slider, profections, Firdaria, releasing and sky wheel all use it. */
	const minute = $derived(Math.min(last, Math.max(first, minuteOf(moment))));
	const cursor = $derived(cursorAt(birth, minute));
	const age = $derived(cursor.age);
	const year = $derived(profectionYear(birth, rising, age));
	const yearFirst = $derived(year ? monthStart(year.start) : first);
	const yearLast = $derived(year ? Math.min(last, monthStart(year.end) - MINUTE) : last);
	const elapsed = $derived(minutesBetween(yearFirst, minute));
	const value = $derived(toMinute(minute));
	// Follows the clock from one UTC minute to the next, until a moment is pinned.
	$effect(() => {
		if (typeof selected === 'number' || rising === null) return;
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
	const cycle = $derived(
		Array.from({ length: 12 }, (_, i) => age - (age % 12) + i).filter((n) => n <= MAX_PROFECTION_AGE)
	);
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

	/** Pins the first whole minute at or after a moment, so a period's start lands inside that period. */
	function pin(jd: number) {
		selected = monthStart(jd);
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
		<div class="dates">{format.formatRange(instant(value.start), instant(value.end))} UTC</div>
	</div>
{/snippet}

<details
	class="profections"
	ontoggle={(e) => {
		open = e.currentTarget.open;
		clock = now();
	}}
>
	<summary>
		<span>
			<span>{copy.title}</span>
			{#if rising !== null}
				· {m.firdaria.title} · {m.releasing.title}{/if}
		</span>
		{#if year && moment >= birth}
			<span class="summary-value">{copy.age} {age} · {m.signs[year.sign]} · {m.bodies[year.ruler]}</span>
		{/if}
		<span class="chevron" aria-hidden="true">⌄</span>
	</summary>
	{#if !year || !month}
		<p>{m.releasing.unknown}</p>
	{:else if clock < birth && moment < birth}
		<p>{copy.before}</p>
	{:else}
		<div class="nav">
			<button type="button" aria-label={copy.previous} disabled={age === 0} onclick={() => choose(age - 1)}>
				<TimelineChevron to="earlier" />
			</button>
			<button type="button" onclick={() => choose(null)}>{copy.current}</button>
			<button
				type="button"
				aria-label={copy.next}
				disabled={age === MAX_PROFECTION_AGE}
				onclick={() => choose(age + 1)}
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
			<div class="track">
				<div class="signs" aria-hidden="true">
					{#each year.months as span, i (span.start)}
						<span class="sym" class:active={cursor.part === i}>{SIGN_GLYPHS[span.sign]}</span>
					{/each}
				</div>
				<TimelineRange
					min={0}
					max={minutesBetween(yearFirst, yearLast)}
					value={elapsed}
					label={copy.months}
					valueText={format.format(instant(minute)) + ' UTC · ' + m.signs[month.sign]}
					oninput={(minutes) => pin(yearFirst + minutes / 1440)}
				/>
			</div>
		</div>
		<TimingSky {chart} moment={minute} active={open} />
		<div class="columns">
			<section>
				<h3>{copy.cycle}</h3>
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
			<section>
				<h3>{copy.months}</h3>
				<div class="grid">
					{#each year.months as segment, i (segment.start)}
						<button
							type="button"
							aria-pressed={month === segment}
							aria-label={copy.months + ' ' + (i + 1) + ' · ' + m.signs[segment.sign]}
							onclick={() => pin(segment.start)}
						>
							<span class="sym" aria-hidden="true">{SIGN_GLYPHS[segment.sign]}</span>{i + 1}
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
		<Firdaria {chart} moment={minute} choose={pin} />
		<Releasing {chart} moment={minute} choose={pin} />
	{/if}
</details>

<style>
	.profections {
		container-type: inline-size;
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
		color: var(--metal);
		font: 1.25rem var(--sans);
	}
	[open] .chevron {
		transform: rotate(180deg);
	}
	.nav {
		justify-content: center;
		margin: 0.75rem 0;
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
	button:enabled:hover {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	:is(summary, button, input):focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.scrub {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.625rem 1rem;
		padding-block: 0.875rem;
		margin-bottom: 1rem;
		border-block: 1px solid var(--line);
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
		flex: 1 1 22rem;
		min-width: 0;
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
	@container (max-width: 42rem) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}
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
</style>

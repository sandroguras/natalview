<script lang="ts">
	import { calendarRows, maya, personalDay } from './dayCalendars';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	interface Props {
		/** The selected civil day, YYYY-MM-DD. */
		iso: string;
		/** The original birth date. It only feeds the sum and is never written to the page. */
		birth: string;
		/** The zone the selected day is counted in. */
		zone: string;
	}
	let { iso, birth, zone }: Props = $props();

	/** Calendars shown at once. The rest open on request. */
	const SHOWN = 4;
	/** Radii of the dial: nine segments outside, their numerals inside. */
	const RING = 45;
	const NUMERALS = 34;
	const DIGITS = Array.from({ length: 9 }, (_, i) => {
		const angle = ((i + 1) / 9) * 2 * Math.PI;
		return { digit: i + 1, x: NUMERALS * Math.sin(angle), y: -NUMERALS * Math.cos(angle) };
	});

	const m = $derived(i18n.m);
	const copy = $derived(m.dayDashboard.calendar);
	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const number = $derived(new Intl.NumberFormat(intl, { useGrouping: false }));

	const calendars = $derived.by(() => {
		try {
			// A civil date has no time, so it is formatted in UTC: in another zone it could slip to the day before.
			const day = new Intl.DateTimeFormat(intl, {
				timeZone: 'UTC',
				year: 'numeric',
				month: 'long',
				day: 'numeric'
			});
			const rows = calendarRows(iso, intl);
			return {
				date: day.format(new Date(`${iso}T00:00:00Z`)),
				first: rows.slice(0, SHOWN),
				rest: rows.slice(SHOWN),
				maya: maya(iso)
			};
		} catch {
			return null;
		}
	});

	/** The first sum, then each sum of its digits, down to one digit. */
	const chain = $derived.by(() => {
		try {
			return personalDay(birth, iso);
		} catch {
			return [];
		}
	});
	const digitsOf = (value: number) => Array.from(String(value), Number);
	const steps = $derived(
		chain.map((value, index) => {
			const digits = digitsOf(value);
			const sum = digits.map((digit) => number.format(digit)).join(' + ');
			const next = chain.at(index + 1);
			return { value, digits, line: next === undefined ? null : `${sum} = ${number.format(next)}` };
		})
	);
	const sums = $derived(
		steps.flatMap((step) => (step.line === null ? [] : [{ value: step.value, line: step.line }]))
	);

	/** A choice belongs to one chain: another day starts again from its result. */
	let picked = $state.raw<{ chain: number[]; index: number } | null>(null);
	const selected = $derived(picked?.chain === chain ? picked.index : steps.length - 1);
	const current = $derived(steps.at(selected));
	const lit = $derived(DIGITS.filter(({ digit }) => current?.digits.includes(digit)));
</script>

<section class="card wide calendars">
	<h4>{copy.title}</h4>
	{#if calendars}
		<p class="date"><time datetime={iso}>{calendars.date}</time> · {zone}</p>
		<dl>
			{#each calendars.first as row (row.id)}
				<div>
					<dt>{row.label}</dt>
					<dd>{row.value}</dd>
				</div>
			{/each}
			<div>
				<dt>{copy.maya}</dt>
				<dd>{calendars.maya}</dd>
			</div>
		</dl>
		{#if calendars.rest.length}
			<details>
				<summary>
					<span>{copy.more}</span>
					<span class="chevron" aria-hidden="true">⌄</span>
				</summary>
				<dl>
					{#each calendars.rest as row (row.id)}
						<div>
							<dt>{row.label}</dt>
							<dd>{row.value}</dd>
						</div>
					{/each}
				</dl>
			</details>
		{/if}
		<p class="note">{copy.civil}</p>
	{:else}
		<p role="alert">{m.errors.calculation}</p>
	{/if}
</section>

<section class="card wide personal">
	<h4>{copy.personal}</h4>
	{#if current}
		<div class="reckoning">
			<!-- The buttons beside the dial hold the same numbers for the keyboard and screen readers. -->
			<svg viewBox="-50 -50 100 100" aria-hidden="true">
				{#each DIGITS as { digit } (digit)}
					<!-- One ninth of the circle, centred on its numeral, with a small gap on each side. -->
					<circle
						class="segment"
						class:lit={current.digits.includes(digit)}
						r={RING}
						pathLength="360"
						stroke-dasharray="36 324"
						transform="rotate({digit * 40 - 108})"
					/>
				{/each}
				<polygon class="link" points={lit.map(({ x, y }) => `${x},${y}`).join(' ')} />
				{#each DIGITS as { digit, x, y } (digit)}
					{@const on = current.digits.includes(digit)}
					<circle class="seat" class:lit={on} cx={x} cy={y} r="6.5" />
					<text class="numeral" class:lit={on} {x} {y} text-anchor="middle" dominant-baseline="central">
						{number.format(digit)}
					</text>
				{/each}
				<circle class="hub" r="20" />
				<text
					class="figure"
					class:long={current.digits.length > 2}
					text-anchor="middle"
					dominant-baseline="central"
				>
					{number.format(current.value)}
				</text>
			</svg>
			<div class="words">
				<ol aria-label={copy.personal}>
					{#each steps as step, index (index)}
						<li>
							{#if index}<span class="arrow" aria-hidden="true">→</span>{/if}
							<button
								type="button"
								class:result={index === steps.length - 1}
								aria-pressed={index === selected}
								onclick={() => (picked = { chain, index })}
							>
								{number.format(step.value)}
							</button>
						</li>
					{/each}
				</ol>
				<!-- Always one line tall, so the dial stays still between steps. -->
				<p class="sum" aria-live="polite">{current.line ?? ''}</p>
				<p>{copy.numerology}</p>
			</div>
		</div>
		<details>
			<summary>
				<span>{copy.method}</span>
				<span class="chevron" aria-hidden="true">⌄</span>
			</summary>
			<p>{copy.explain}</p>
			{#if sums.length}
				<ol class="sums">
					{#each sums as sum (sum.value)}
						<li>{sum.line}</li>
					{/each}
				</ol>
			{/if}
		</details>
	{:else}
		<p role="alert">{m.errors.calculation}</p>
	{/if}
</section>

<style>
	.card {
		min-width: 0;
		padding: 0.875rem;
		overflow-wrap: anywhere;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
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
	.date {
		margin-bottom: 0.625rem;
	}
	.date time {
		color: var(--ink);
		font-weight: 600;
	}
	.note {
		margin-top: 0.625rem;
	}
	dl {
		display: grid;
		margin: 0;
		font-size: 0.875rem;
	}
	/* A long name or date takes its own line instead of squeezing the other. */
	dl div {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0 0.75rem;
		min-width: 0;
		padding: 0.375rem 0;
		border-top: 1px solid var(--line);
	}
	dt {
		min-width: 0;
		color: var(--dim);
	}
	dd {
		min-width: 0;
		margin: 0 0 0 auto;
		font-weight: 600;
		font-variant-numeric: lining-nums tabular-nums;
		text-align: end;
	}
	details {
		border-top: 1px solid var(--line);
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		min-height: 2.75rem;
		font-size: 0.875rem;
		font-weight: 600;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.chevron {
		color: var(--metal);
		font-size: 1.25rem;
	}
	[open] .chevron {
		transform: rotate(180deg);
	}
	/* The dial sits above its numbers on phones and beside them once both fit. */
	.reckoning {
		display: grid;
		gap: 0.875rem;
		justify-items: center;
		margin-bottom: 0.875rem;
	}
	svg {
		width: 11rem;
		max-width: 100%;
		height: auto;
	}
	.segment {
		fill: none;
		stroke: var(--line);
		stroke-width: 3;
		transition: stroke 0.2s;
	}
	.segment.lit {
		stroke: var(--metal);
		stroke-width: 5;
	}
	.link {
		fill: var(--glow);
		stroke: var(--metal2);
		stroke-width: 1;
		stroke-linejoin: round;
	}
	.seat {
		fill: var(--panel);
	}
	.seat.lit {
		fill: var(--metal);
	}
	.numeral {
		fill: var(--dim);
		font: 500 9px var(--serif);
		font-variant-numeric: lining-nums;
	}
	.numeral.lit {
		fill: var(--btn-ink);
		font-weight: 600;
	}
	.hub {
		fill: var(--panel);
		stroke: var(--line);
		stroke-width: 1;
	}
	.figure {
		fill: var(--metal);
		font: 500 30px var(--serif);
		font-variant-numeric: lining-nums;
	}
	.figure.long {
		font-size: 18px;
	}
	.words {
		display: grid;
		gap: 0.375rem;
		justify-items: center;
		width: 100%;
		min-width: 0;
		text-align: center;
	}
	ol {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.375rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
	.arrow {
		color: var(--dim);
	}
	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.625rem;
		color: var(--ink);
		font-variant-numeric: lining-nums tabular-nums;
		background: transparent;
		border: 1px solid var(--line);
	}
	.result {
		color: var(--metal);
		font-size: 1.125rem;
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
	.sum {
		min-height: 1.5em;
		color: var(--ink);
		font-variant-numeric: lining-nums tabular-nums;
	}
	.sums {
		display: grid;
		justify-content: start;
		margin-top: 0.5rem;
		font-size: 0.875rem;
		font-weight: 600;
		font-variant-numeric: lining-nums tabular-nums;
	}
	@container (min-width: 33rem) {
		.reckoning {
			grid-template-columns: auto minmax(0, 1fr);
			align-items: center;
		}
		.words {
			justify-items: start;
			text-align: start;
		}
		ol {
			justify-content: flex-start;
		}
	}
</style>

<script lang="ts">
	import { BODY_GLYPHS, SIGN_GLYPHS } from '$lib/astro/glyphs';
	import { ageAt, MAX_PROFECTION_AGE, profectionYear, type ProfectionPeriod } from '$lib/astro/profections';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	let { chart }: { chart: Chart } = $props();
	const m = $derived(i18n.m);
	const copy = $derived(m.profections);
	const birth = $derived(chart.input.jdUT);
	const rising = $derived(
		chart.input.timeKnown ? (chart.points.find((point) => point.id === 'asc')?.sign ?? null) : null
	);
	const now = () => Date.now() / 86400000 + 2440587.5;
	const instant = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	const leap = $derived(instant(birth).getUTCMonth() === 1 && instant(birth).getUTCDate() === 29);
	let clock = $state(now());
	let selected = $state<number | null>(null);
	let part = $state<number | null>(null);
	const current = $derived(ageAt(birth, clock));
	const age = $derived(selected ?? Math.min(MAX_PROFECTION_AGE, Math.max(0, current)));
	$effect(() => {
		if (selected !== null || rising === null) return;
		const refresh = () => {
			clock = now();
		};
		const timer = window.setInterval(refresh, 60_000);
		document.addEventListener('visibilitychange', refresh);
		return () => {
			window.clearInterval(timer);
			document.removeEventListener('visibilitychange', refresh);
		};
	});
	const year = $derived(profectionYear(birth, rising, age));
	const month = $derived(
		year?.months[
			part ??
				Math.max(
					0,
					year.months.findIndex((p) => p.start <= clock && p.end > clock)
				)
		]
	);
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

	function choose(value: number | null) {
		clock = now();
		selected = value;
		part = null;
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

<details class="profections" ontoggle={() => (clock = now())}>
	<summary>
		<span>{copy.title}</span>
		{#if year && current >= 0}
			<span class="summary-value">{copy.age} {age} · {m.signs[year.sign]} · {m.bodies[year.ruler]}</span>
		{/if}
		<span class="chevron" aria-hidden="true">⌄</span>
	</summary>
	{#if !year || !month}
		<p>{copy.unknown}</p>
	{:else if current < 0}
		<p>{copy.before}</p>
	{:else}
		<div class="nav">
			<button type="button" aria-label={copy.previous} disabled={age === 0} onclick={() => choose(age - 1)}>
				‹
			</button>
			<button type="button" onclick={() => choose(null)}>{copy.current}</button>
			<button
				type="button"
				aria-label={copy.next}
				disabled={age === MAX_PROFECTION_AGE}
				onclick={() => choose(age + 1)}
			>
				›
			</button>
		</div>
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
							onclick={() => {
								selected = age;
								part = i;
							}}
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
		margin-left: auto;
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
		font-size: 1.375rem;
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
	:is(summary, button):focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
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
		}
		.summary-value {
			grid-column: 1;
			margin-left: 0;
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

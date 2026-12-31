<script lang="ts">
	import type ReturnChartsComponent from './ReturnCharts.svelte';
	import { buildChart } from '$lib/astro/chart';
	import { formatDegMin, formatLon } from '$lib/astro/format';
	import { BODY_GLYPHS, SIGN_GLYPHS } from '$lib/astro/glyphs';
	import { fromMinute, toMinute } from '$lib/astro/profectionCursor';
	import type { ReturnBody, ReturnPass } from '$lib/astro/returns';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';

	interface Request {
		body: ReturnBody;
		/** UTC Julian day the search starts from. */
		anchor: number;
		/** Which side of the anchor to show first. */
		side: 'earlier' | 'later';
	}
	interface Found {
		chart: Chart;
		request: Request;
		passes: ReturnPass[];
	}

	/** One minute, in days: steps the anchor just past a pass, so the next search moves on from it. */
	const STEP = 1 / 1440;
	/** The last day the site's ephemeris covers. */
	const LAST_DATE = '2399-12-31';

	let { chart }: { chart: Chart } = $props();
	const m = $derived(i18n.m);
	const copy = $derived(m.returns);
	const birth = $derived(chart.input.jdUT);

	let open = $state(false);
	// The full list and the charts arrive with the lazy modules, on first opening.
	let bodies = $state.raw<readonly ReturnBody[]>(['saturn']);
	let ReturnCharts = $state.raw<typeof ReturnChartsComponent | null>(null);
	let request = $state.raw<Request | null>(null);
	let found = $state.raw<Found | null>(null);
	let status = $state<'idle' | 'searching' | 'failure'>('idle');
	let picked = $state<number | null>(null);

	// The previous passes stay up while the same planet is searched again, so the panel does not jump.
	const current = $derived(found && found.chart === chart && found.request.body === request?.body ? found : null);
	const passes = $derived(current?.passes ?? []);
	const before = $derived(passes.filter((item) => current && item.jd < current.request.anchor));
	const after = $derived(passes.filter((item) => current && item.jd >= current.request.anchor));
	const initial = $derived(
		current?.request.side === 'earlier' ? (before.at(-1) ?? after[0]) : (after[0] ?? before.at(-1))
	);
	const pass = $derived(passes.find((item) => item.jd === picked) ?? initial);
	const natalPoint = $derived(current ? chart.points.find((point) => point.id === current.request.body) : undefined);
	const returned = $derived.by(() => {
		if (!open || !pass) return null;
		try {
			return buildChart({ ...chart.input, jdUT: pass.jd });
		} catch {
			return null;
		}
	});
	const failed = $derived(status === 'failure' || (status === 'idle' && !!pass && !returned));

	const date = $derived(request ? toMinute(request.anchor).slice(0, 10) : '');
	const firstDate = $derived(toMinute(birth).slice(0, 10));
	const instant = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	const format = $derived(
		new Intl.DateTimeFormat(LOCALE_INFO[i18n.locale].intl, {
			timeZone: 'UTC',
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		})
	);

	$effect(() => {
		if (!open || !request) return;
		const wanted = request;
		const natal = chart;
		const controller = new AbortController();
		const { signal } = controller;
		status = 'searching';
		void (async () => {
			try {
				const [returns, charts] = await Promise.all([
					import('$lib/astro/returns'),
					import('./ReturnCharts.svelte')
				]);
				if (signal.aborted) return;
				bodies = returns.RETURN_BODIES;
				ReturnCharts = charts.default;
				const result = await returns.findReturns(natal, wanted.body, wanted.anchor, signal);
				if (signal.aborted) return;
				found = { chart: natal, request: wanted, passes: result };
				picked = null;
				status = 'idle';
			} catch {
				if (signal.aborted) return;
				found = null;
				status = 'failure';
			}
		})();
		return () => controller.abort();
	});

	function search(anchor: number, side: Request['side'] = 'later', body: ReturnBody = request?.body ?? 'saturn') {
		request = { body, anchor: Math.max(birth, anchor), side };
	}

	const today = () => search(Date.now() / 86400000 + 2440587.5);

	function toggle(isOpen: boolean) {
		open = isOpen;
		if (isOpen && !request) today();
	}

	function chooseBody(value: string) {
		const body = bodies.find((item) => item === value);
		if (body && request) search(request.anchor, 'later', body);
	}

	function enter(field: HTMLInputElement) {
		if (field.value === date) return;
		const jd = fromMinute(field.value + 'T00:00');
		if (jd === null || !field.validity.valid) {
			field.value = date;
			return;
		}
		search(jd);
	}

	function earlier() {
		if (before.length) search(passes[0].jd - STEP, 'earlier');
	}

	function later() {
		if (after.length) search(passes[passes.length - 1].jd + STEP);
	}
</script>

<details class="returns" ontoggle={(e) => toggle(e.currentTarget.open)}>
	<summary>
		<span>{copy.title}</span>
		<span class="chevron" aria-hidden="true">⌄</span>
	</summary>
	{#if open && request}
		<div class="controls">
			<label>
				{copy.planet}
				<select value={request.body} onchange={(e) => chooseBody(e.currentTarget.value)}>
					{#each bodies as body (body)}
						<option value={body}>{m.bodies[body]}</option>
					{/each}
				</select>
			</label>
			<label>
				{copy.anchor} (UTC)
				<input
					type="date"
					min={firstDate}
					max={LAST_DATE}
					value={date}
					onchange={(e) => {
						if (e.currentTarget.validity.valid && e.currentTarget.value) enter(e.currentTarget);
					}}
					onblur={(e) => enter(e.currentTarget)}
					onkeydown={(e) => {
						if (e.key === 'Enter') enter(e.currentTarget);
					}}
				/>
			</label>
			<!-- aria-disabled rather than disabled: a button that switches off under the finger keeps keyboard focus. -->
			<div class="nav">
				<button type="button" aria-label={copy.earlier} aria-disabled={!before.length} onclick={earlier}>
					<TimelineChevron to="earlier" />
				</button>
				<button type="button" onclick={today}>{m.sky.today}</button>
				<button type="button" aria-label={copy.later} aria-disabled={!after.length} onclick={later}>
					<TimelineChevron to="later" />
				</button>
			</div>
		</div>

		<p class="status" role="status">
			{#if status === 'searching'}{copy.searching}{:else if failed}{copy.failure}{:else if current && !passes.length}{copy.empty}{/if}
		</p>

		{#if current && pass}
			<div aria-busy={status === 'searching'}>
				<div class="passes" role="group" aria-label={copy.title + ' · ' + m.bodies[current.request.body]}>
					{#each passes as item (item.jd)}
						<button type="button" aria-pressed={item === pass} onclick={() => (picked = item.jd)}>
							<span>{format.format(instant(item.jd))} UTC</span>
							<span class="direction">{item.retrograde ? copy.retrograde : copy.direct}</span>
						</button>
					{/each}
				</div>

				<div class="detail" aria-live="polite">
					<strong>
						<span class="sym" aria-hidden="true">{BODY_GLYPHS[current.request.body].glyph}</span>
						{m.bodies[current.request.body]}
					</strong>
					{#if natalPoint}
						{@const sign = formatLon(natalPoint.lon).sign}
						<strong>
							<span class="sym" aria-hidden="true">{SIGN_GLYPHS[sign]}</span>
							{m.signs[sign]}
							{formatDegMin(natalPoint.lon)}
						</strong>
						<span>{chart.input.settings.zodiac === 'tropical' ? m.form.tropical : m.form.sidereal}</span>
					{/if}
					<span>{pass.retrograde ? copy.retrograde : copy.direct}</span>
					<time datetime={instant(pass.jd).toISOString()}>{format.format(instant(pass.jd))} UTC</time>
				</div>
				{#if !chart.input.timeKnown}<p>{copy.approximate}</p>{/if}

				{#if ReturnCharts && returned}
					<div class="charts"><ReturnCharts natal={chart} {returned} body={current.request.body} /></div>
				{/if}
			</div>
		{/if}
		<p>{copy.method}</p>
	{/if}
</details>

<style>
	.returns {
		container-type: inline-size;
		margin-top: 1.5rem;
		padding: 0.5rem 1rem;
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		background: var(--panel);
		overflow-wrap: anywhere;
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
		min-height: 2.75rem;
		list-style: none;
		cursor: pointer;
		font: 500 1.5rem/1.2 var(--serif);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.chevron {
		color: var(--metal);
		font: 1.25rem var(--sans);
	}
	[open] .chevron {
		transform: rotate(180deg);
	}
	.controls {
		display: flex;
		align-items: flex-end;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		margin-top: 0.75rem;
		padding-block: 0.875rem;
		border-block: 1px solid var(--line);
	}
	label {
		display: grid;
		flex: 1 1 10rem;
		gap: 0.375rem;
		min-width: 0;
		color: var(--dim);
		font: 500 0.875rem var(--sans);
	}
	select,
	input {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		min-height: 2.75rem;
		margin: 0;
		padding: 0.375rem 0.625rem;
		color: var(--ink);
		background-color: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		accent-color: var(--metal);
		font: 1rem var(--sans);
	}
	.nav {
		display: flex;
		gap: 0.5rem;
	}
	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.25rem 0.75rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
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
	:is(summary, button, select, input):focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.passes {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
		gap: 0.375rem;
	}
	.passes button {
		display: grid;
		gap: 0.125rem;
		padding-block: 0.5rem;
		text-align: start;
		font-variant-numeric: tabular-nums;
	}
	.direction {
		color: var(--dim);
		font-weight: 400;
	}
	.detail {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		margin-top: 0.875rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	.detail strong {
		color: var(--ink);
		font-size: 1.0625rem;
	}
	.sym {
		font-size: 1.25rem;
	}
	time {
		font-variant-numeric: tabular-nums;
	}
	.charts {
		min-width: 0;
		margin-top: 1rem;
	}
	p {
		margin: 1rem 0 0.5rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	/* Holds its line when empty, so the passes stay put as a search starts and ends. */
	.status {
		min-height: 1.5em;
		margin: 0.5rem 0;
	}
	@container (max-width: 24rem) {
		.nav {
			flex: 1 1 100%;
		}
		.nav button {
			flex: 1 1 auto;
		}
	}
</style>

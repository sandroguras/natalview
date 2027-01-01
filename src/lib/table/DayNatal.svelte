<script lang="ts">
	import { houseOf } from '$lib/astro/chart';
	import { formatDegMin, formatLon, norm360 } from '$lib/astro/format';
	import { BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { PLANETS } from '$lib/astro/electionTypes';
	import { type BodyId, type Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	interface Props {
		chart: Chart;
	}
	let { chart }: Props = $props();

	/** Radii of the dial: the twelve signs outside, the 30 degrees of the current sign inside. */
	const SIGN_RING = 45;
	const DEGREE_RING = 35;
	const SIGNS = Array.from({ length: 12 }, (_, sign) => sign);

	const BIG_THREE: BodyId[] = ['sun', 'moon', 'asc'];

	const m = $derived(i18n.m);
	const number = $derived(new Intl.NumberFormat(LOCALE_INFO[i18n.locale].intl));
	const cusps = $derived(chart.input.timeKnown ? chart.cusps : null);
	const system = $derived(chart.input.timeKnown ? chart.houseSystemUsed : null);
	const ascendant = $derived(chart.input.timeKnown ? chart.points.find((p) => p.id === 'asc') : undefined);

	const dials = $derived(
		BIG_THREE.flatMap((id) => {
			const point = id === 'asc' ? ascendant : chart.points.find((p) => p.id === id);
			if (!point) return [];
			const degree = norm360(point.lon) % 30;
			const angle = (degree / 30) * 2 * Math.PI;
			return [
				{
					id,
					label: id === 'asc' ? m.pair.angles.asc : m.bodies[id],
					/** Without a birth time the Moon is only approximate, and its sign may be too. */
					approx: id === 'moon' && !chart.input.timeKnown ? '≈' : '',
					lon: point.lon,
					sign: formatLon(point.lon).sign,
					degree,
					x: DEGREE_RING * Math.sin(angle),
					y: -DEGREE_RING * Math.cos(angle),
					house: id === 'asc' ? 1 : cusps ? houseOf(point.lon, cusps) : null
				}
			];
		})
	);

	/** Whole Sign houses start at 0° of the sign that holds the true Ascendant. */
	const wholeCusps = $derived(ascendant ? SIGNS.map((i) => ((ascendant.sign + i) % 12) * 30) : null);
	const isWhole = $derived(system === 'whole-sign');
	const rows = $derived(
		PLANETS.flatMap((id) => {
			const point = chart.points.find((p) => p.id === id);
			if (!point || !cusps || !wholeCusps) return [];
			const house = houseOf(point.lon, cusps);
			const whole = isWhole ? house : houseOf(point.lon, wholeCusps);
			return [{ id, house, whole, differs: house !== whole }];
		})
	);
	const differing = $derived(rows.filter((row) => row.differs).length);
</script>

<section class="card wide natal-summary">
	<h4>{m.returns.natal}</h4>
	<ul>
		{#each dials as dial (dial.id)}
			<li>
				<svg class={elementOf(dial.sign)} viewBox="-50 -50 100 100" aria-hidden="true">
					{#each SIGNS as sign (sign)}
						<!-- One twelfth of the circle, with a small gap on each side. -->
						<circle
							class="segment"
							class:current={sign === dial.sign}
							r={SIGN_RING}
							pathLength="360"
							stroke-dasharray="26 334"
							transform="rotate({sign * 30 - 88})"
						/>
					{/each}
					<circle class="track" r={DEGREE_RING} />
					<circle
						class="progress"
						r={DEGREE_RING}
						pathLength="30"
						stroke-dasharray="{dial.degree} 30"
						transform="rotate(-90)"
					/>
					<circle
						class="ticks"
						r="28.5"
						pathLength="30"
						stroke-dasharray="0.12 0.88"
						transform="rotate(-90.72)"
					/>
					<circle class="marker" cx={dial.x} cy={dial.y} r="4" />
					<text class="sym glyph" text-anchor="middle" dominant-baseline="central">
						{SIGN_GLYPHS[dial.sign]}
					</text>
				</svg>
				<div class="words">
					<span class="label">
						<span class:sym={!BODY_GLYPHS[dial.id].isText} aria-hidden="true">
							{BODY_GLYPHS[dial.id].glyph}
						</span>
						{dial.label}
					</span>
					<strong>{dial.approx}{m.signs[dial.sign]}</strong>
					<span class="detail">{dial.approx}{formatDegMin(dial.lon)}</span>
					{#if dial.house !== null}<span class="detail">{m.table.house(dial.house)}</span>{/if}
				</div>
			</li>
		{/each}
	</ul>
</section>

<section class="card wide method">
	<h4>{m.directions.method}</h4>
	<dl>
		<div>
			<dt>{m.form.zodiac}</dt>
			<dd>{chart.input.settings.zodiac === 'tropical' ? m.form.tropical : m.form.sidereal}</dd>
		</div>
		{#if system}
			<div>
				<dt>{m.form.houses}</dt>
				<dd>{m.form.houseSystems[system]}</dd>
			</div>
			{#if !isWhole && rows.length}
				<div>
					<dt>{m.dayDashboard.differentHouse} · {m.form.houseSystems['whole-sign']}</dt>
					<dd class="count">{number.format(differing)} / {number.format(rows.length)}</dd>
				</div>
			{/if}
		{/if}
	</dl>

	{#if system && rows.length}
		{#if chart.input.settings.houseSystem === 'placidus' && system === 'porphyry'}
			<p>{m.result.polarHouses}</p>
		{/if}
		<details>
			<summary>
				<span>{m.form.houses}</span>
				<span class="chevron" aria-hidden="true">⌄</span>
			</summary>
			<table>
				<thead>
					<tr>
						<th scope="col">{m.returns.planet}</th>
						<th scope="col">{m.form.houseSystems[system]}</th>
						{#if !isWhole}<th scope="col">{m.form.houseSystems['whole-sign']}</th>{/if}
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.id)}
						<tr class:differs={row.differs}>
							<th scope="row">
								<span class="planet">
									<span class="sym" aria-hidden="true">{BODY_GLYPHS[row.id].glyph}</span>
									<span>{m.bodies[row.id]}</span>
								</span>
							</th>
							<td>{number.format(row.house)}</td>
							{#if !isWhole}
								<td>
									{#if row.differs}<span class="difference" aria-hidden="true">≠</span>{/if}
									{number.format(row.whole)}
								</td>
							{/if}
						</tr>
					{/each}
				</tbody>
			</table>
		</details>
	{:else}
		<p>{m.result.unknownTime}</p>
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
		margin: 0.625rem 0 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	/* Dials sit beside their words on phones and above them once three fit in a row. */
	ul {
		display: grid;
		gap: 0.75rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		min-width: 0;
	}
	svg {
		flex: none;
		width: 6rem;
		height: 6rem;
	}
	circle {
		fill: none;
	}
	.segment {
		stroke: var(--line);
		stroke-width: 3;
	}
	.current {
		stroke: currentcolor;
		stroke-width: 5;
	}
	.track {
		stroke: var(--glow);
		stroke-width: 5;
	}
	.progress {
		stroke: currentcolor;
		stroke-width: 3;
	}
	.ticks {
		stroke: var(--faint);
		stroke-width: 3;
	}
	.marker {
		fill: currentcolor;
		stroke: var(--panel);
		stroke-width: 2;
	}
	.glyph {
		fill: currentcolor;
		font-size: 30px;
	}
	.words {
		display: grid;
		flex: 1;
		min-width: 0;
		font-size: 0.875rem;
		line-height: 1.3;
	}
	.label {
		color: var(--dim);
	}
	.label > :first-child {
		color: var(--metal);
	}
	strong {
		font: 500 1.25rem/1.25 var(--serif);
	}
	.detail {
		color: var(--dim);
		font-variant-numeric: tabular-nums;
	}
	dl {
		display: grid;
		gap: 0.375rem;
		margin: 0;
		font-size: 0.875rem;
	}
	dl div {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
	}
	dt {
		min-width: 0;
		color: var(--dim);
	}
	dd {
		min-width: 0;
		margin: 0;
		font-weight: 600;
		text-align: end;
	}
	.count {
		flex: none;
		color: var(--metal);
		font-variant-numeric: tabular-nums;
	}
	details {
		margin-top: 0.625rem;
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
	summary:focus-visible {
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
	table {
		width: 100%;
		font-size: 0.875rem;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 0.375rem 0.25rem;
		font-weight: 400;
		text-align: end;
		border-top: 1px solid var(--line);
	}
	th:first-child {
		text-align: start;
	}
	thead th {
		color: var(--dim);
		font-size: 0.75rem;
		vertical-align: bottom;
		border-top: 0;
	}
	td {
		font-variant-numeric: lining-nums tabular-nums;
	}
	.planet {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
	.planet .sym {
		flex: none;
		width: 1.375rem;
		color: var(--metal);
		font-size: 1.25rem;
		line-height: 1;
		text-align: center;
	}
	.differs {
		background: var(--glow);
	}
	.differs td {
		font-weight: 700;
	}
	.difference {
		color: var(--metal);
	}
	@container (min-width: 33rem) {
		ul {
			grid-auto-columns: minmax(0, 1fr);
			grid-auto-flow: column;
		}
		li {
			flex-direction: column;
			gap: 0.5rem;
			text-align: center;
		}
		.words {
			flex: none;
			width: 100%;
		}
	}
</style>

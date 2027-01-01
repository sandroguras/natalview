<script lang="ts">
	import PatternWheel from './PatternWheel.svelte';
	import { ASPECT_ANGLES } from '$lib/astro/aspects';
	import { ASPECT_TONE, BODY_GLYPHS } from '$lib/astro/glyphs';
	import { findPatterns, type Pattern, type PatternEdge } from '$lib/astro/patterns';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	let { chart }: { chart: Chart } = $props();

	const id = $props.id();
	const MINOR_ORBS = [0, 1, 2, 3];
	const m = $derived(i18n.m);
	const copy = $derived(m.patterns);

	let minorOrb = $state(2);
	let chosen = $state<string | null>(null);
	// Edges are remembered by key and looked up again, so a new chart or orb never leaves an old edge on the wheel.
	let hovered = $state<string | null>(null);
	let focused = $state<string | null>(null);
	let pinned = $state<string | null>(null);

	const patterns = $derived(findPatterns(chart, minorOrb));
	const selected = $derived<Pattern | null>(patterns.find((pattern) => pattern.id === chosen) ?? patterns[0] ?? null);
	const highlighted = $derived(edgeAt(selected, hovered) ?? edgeAt(selected, focused) ?? edgeAt(selected, pinned));

	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const whole = $derived(new Intl.NumberFormat(intl, { maximumFractionDigits: 1 }));
	const tenths = $derived(new Intl.NumberFormat(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

	const edgeKey = (pattern: Pattern, edge: PatternEdge) => pattern.id + '|' + edge.a + '|' + edge.b;

	function edgeAt(pattern: Pattern | null, key: string | null): PatternEdge | null {
		if (!pattern || key === null) return null;
		return pattern.edges.find((edge) => edgeKey(pattern, edge) === key) ?? null;
	}

	/** The colour class the wheel gives the same line. The extra angles are neutral. */
	function tone(angle: number): string {
		const major = ASPECT_ANGLES.find(([, exact]) => exact === angle);
		return major ? ASPECT_TONE[major[0]] : 'neut';
	}

	function choose(pattern: Pattern) {
		chosen = pattern.id;
		pinned = null;
	}
</script>

{#snippet planet(body: BodyId)}
	<span class="planet"><span class="sym" aria-hidden="true">{BODY_GLYPHS[body].glyph}</span> {m.bodies[body]}</span>
{/snippet}

<details class="patterns">
	<summary>
		<span>{copy.title}</span>
		<span class="summary-value">{whole.format(patterns.length)}</span>
		<span class="chevron" aria-hidden="true">⌄</span>
	</summary>

	<div class="orbs" role="group" aria-labelledby="{id}-orb">
		<span id="{id}-orb">{copy.minor}</span>
		<div class="options">
			{#each MINOR_ORBS as orb (orb)}
				<button type="button" aria-pressed={minorOrb === orb} onclick={() => (minorOrb = orb)}>
					{orb === 0 ? copy.off : whole.format(orb) + '°'}
				</button>
			{/each}
		</div>
	</div>

	<div aria-live="polite">
		{#if !selected}
			<p>{copy.empty}</p>
		{/if}
	</div>

	{#if selected}
		<ul class="figures" aria-label={copy.title}>
			{#each patterns as pattern (pattern.id)}
				<li>
					<button type="button" aria-pressed={pattern.id === selected.id} onclick={() => choose(pattern)}>
						<strong>{copy[pattern.kind]}</strong>
						<span class="planets">
							{#each pattern.bodies as body (body)}
								{@render planet(body)}
							{/each}
						</span>
					</button>
				</li>
			{/each}
		</ul>

		<section class="detail" aria-labelledby="{id}-figure">
			<div class="wheel">
				<PatternWheel {chart} pattern={selected} edge={highlighted} />
			</div>
			<div class="links">
				<h3 id="{id}-figure" aria-live="polite">{copy[selected.kind]}</h3>
				<div class="head" aria-hidden="true">
					<span>{copy.aspect}</span>
					<span>{copy.orb}</span>
				</div>
				<ul aria-label={copy.aspect}>
					{#each selected.edges as edge (edgeKey(selected, edge))}
						{@const key = edgeKey(selected, edge)}
						<li>
							<button
								type="button"
								class="edge"
								class:lit={edge === highlighted}
								aria-pressed={pinned === key}
								onpointerenter={(e) => {
									if (e.pointerType !== 'touch') hovered = key;
								}}
								onpointerleave={() => (hovered = null)}
								onfocus={(e) => {
									if (e.currentTarget.matches(':focus-visible')) focused = key;
								}}
								onblur={() => (focused = null)}
								onclick={() => (pinned = pinned === key ? null : key)}
							>
								<span class="pair">
									{@render planet(edge.a)}
									<span aria-hidden="true">–</span>
									{@render planet(edge.b)}
								</span>
								<span class="angle {tone(edge.angle)}">{whole.format(edge.angle)}°</span>
								<span class="orb">
									<span class="hidden">{copy.orb}</span>
									{tenths.format(edge.orb)}°
								</span>
							</button>
						</li>
					{/each}
				</ul>
			</div>
		</section>
	{/if}
	<p>{copy.method}</p>
</details>

<style>
	.patterns {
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
		gap: 0.5rem 1rem;
		min-height: 2.75rem;
		list-style: none;
		font: 500 1.5rem/1.2 var(--serif);
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary > :first-child {
		min-width: 0;
	}
	.summary-value {
		margin-left: auto;
		color: var(--metal);
		font: 500 0.9375rem var(--sans);
		font-variant-numeric: tabular-nums;
	}
	.chevron {
		color: var(--metal);
		font: 1.25rem var(--sans);
	}
	[open] .chevron {
		transform: rotate(180deg);
	}
	.orbs,
	.options {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.orbs {
		gap: 0.5rem 1rem;
		margin-block: 0.75rem 1rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		min-width: 0;
	}
	button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.25rem 0.75rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
	}
	/* An edge row is lit only while the wheel shows that edge; on phones :hover would stay after a tap. */
	button:not(.edge)[aria-pressed='true'],
	button:not(.edge):hover,
	.edge.lit {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	:is(summary, button):focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.figures {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
		gap: 0.5rem;
	}
	.figures button {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		width: 100%;
		height: 100%;
		padding-block: 0.625rem;
		text-align: start;
	}
	.figures strong {
		font-size: 1rem;
	}
	.planets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 0.625rem;
		color: var(--dim);
		font-weight: 400;
		font-size: 0.8125rem;
	}
	.sym {
		font-size: 1.125rem;
		line-height: 1;
	}
	.detail {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		gap: 1.5rem;
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px solid var(--line);
	}
	.wheel,
	.links {
		min-width: 0;
	}
	h3 {
		margin: 0 0 0.5rem;
		font: 500 1.375rem/1.2 var(--serif);
	}
	.head {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0 0.75rem 0.375rem;
		color: var(--dim);
		font-size: 0.8125rem;
	}
	.links ul {
		display: grid;
		gap: 0.375rem;
	}
	.edge {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto 3.25rem;
		align-items: center;
		gap: 0.25rem 0.75rem;
		width: 100%;
		font-weight: 500;
		text-align: start;
	}
	/* Rows sit close together: a lift under the pointer would make the highlight flicker between them. */
	.edge:hover {
		transform: none;
	}
	.pair {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.375rem;
	}
	.angle,
	.orb {
		font: 500 0.875rem var(--mono);
		font-variant-numeric: tabular-nums;
		text-align: end;
	}
	.orb {
		color: var(--dim);
	}
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	p {
		margin: 1rem 0 0.5rem;
		color: var(--dim);
		font-size: 0.875rem;
	}
	@container (max-width: 42rem) {
		.detail {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@container (max-width: 20rem) {
		.edge {
			padding-inline: 0.5rem;
			column-gap: 0.5rem;
		}
		.head {
			padding-inline: 0.5rem;
		}
	}
</style>

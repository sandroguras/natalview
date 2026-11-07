<script lang="ts">
	import { SIGN_GLYPHS } from '$lib/astro/glyphs';
	import type { PairLabels } from '$lib/content/pair';

	/** A small switch next to the chart data: whose chart it shows. Bound to the same `show` as the wheel's switch. */
	let {
		labels, signA, signB, show = $bindable()
	}: { labels: PairLabels; signA: number; signB: number; show: 'a' | 'b' } = $props();

	const id = $props.id();
	const sides = $derived([
		{ who: 'a' as const, sign: signA, label: labels.a },
		{ who: 'b' as const, sign: signB, label: labels.b }
	]);
</script>

<div class="pick" role="radiogroup" aria-label={labels.pair}>
	{#each sides as s (s.who)}
		<label class="opt {s.who}" class:on={show === s.who}>
			<input type="radio" name="pick-{id}" value={s.who} bind:group={show} />
			<span class="sym" aria-hidden="true">{SIGN_GLYPHS[s.sign]}</span>
			<span class="name">{s.label}</span>
		</label>
	{/each}
</div>

<style>
	.pick { display: inline-flex; gap: 0.5rem; min-width: 0; }
	/* The person's chip; the one shown is filled with the gold edge, the other one quiet. */
	.opt { position: relative; display: inline-flex; align-items: center; gap: 0.3125rem; min-width: 0; min-height: 2rem; padding: 0 0.75rem; border: 1px solid var(--line); border-radius: 999px; font: 500 0.8125rem var(--sans); color: var(--dim); cursor: pointer; white-space: nowrap; transition: background-color 0.2s, border-color 0.2s, color 0.2s; }
	.opt.a { background: color-mix(in srgb, var(--chip-a) 35%, transparent); }
	.opt.b { background: color-mix(in srgb, var(--chip-b) 35%, transparent); }
	.opt.a.on { background: var(--chip-a); }
	.opt.b.on { background: var(--chip-b); }
	.opt.on { border-color: var(--metal); color: var(--ink); }
	.opt:hover { border-color: var(--metal); }
	.opt input { position: absolute; opacity: 0; pointer-events: none; }
	.opt:has(input:focus-visible) { outline: 2px solid var(--metal); outline-offset: 2px; }
	.sym { font-size: 0.9375rem; line-height: 1; }
	.name { overflow: hidden; text-overflow: ellipsis; }
	@media (pointer: coarse) {
		.opt { min-height: 2.75rem; padding: 0 0.875rem; font-size: 0.875rem; }
	}
</style>

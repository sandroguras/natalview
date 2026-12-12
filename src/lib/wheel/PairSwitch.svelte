<script lang="ts">
	import { SIGN_GLYPHS } from '$lib/astro/glyphs';
	import type { PairLabels } from '$lib/content/pair';

	/** Above the wheel in pair view: whose chart the wheel (and the chart data table) shows. */
	let {
		labels, signA, signB, show = $bindable()
	}: { labels: PairLabels; signA: number; signB: number; show: 'a' | 'b' } = $props();

	const sides = $derived([
		{ who: 'a' as const, sign: signA, label: labels.a },
		{ who: 'b' as const, sign: signB, label: labels.b }
	]);
</script>

<div class="switch" role="radiogroup" aria-label={labels.pair}>
	{#each sides as s (s.who)}
		<label class="seg {s.who}" class:on={show === s.who}>
			<input type="radio" name="pair-show" value={s.who} bind:group={show} />
			<span class="sym" aria-hidden="true">{SIGN_GLYPHS[s.sign]}</span>
			<span class="name">{s.label}</span>
		</label>
	{/each}
</div>

<style>
	.switch { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; width: min(100%, 22rem); margin: 0 auto 2rem; }
	.seg { position: relative; display: flex; align-items: center; justify-content: center; gap: 0.4375rem; min-width: 0; min-height: 2.5rem; padding: 0 0.75rem; border: 1px solid var(--line); border-radius: var(--control-radius); font: 500 0.875rem var(--sans); color: var(--dim); cursor: pointer; transition: background-color 0.2s, border-color 0.2s, color 0.2s; }
	/* Both sides keep their person's colour; the one shown is filled, with the gold edge. */
	.seg.a { background: color-mix(in srgb, var(--chip-a) 35%, transparent); }
	.seg.b { background: color-mix(in srgb, var(--chip-b) 35%, transparent); }
	.seg.a.on { background: var(--chip-a); }
	.seg.b.on { background: var(--chip-b); }
	.seg.on { border-color: var(--metal); color: var(--ink); }
	.seg:hover { border-color: var(--metal); }
	.seg input { position: absolute; opacity: 0; pointer-events: none; }
	.seg:has(input:focus-visible) { outline: 2px solid var(--metal); outline-offset: 2px; }
	/* Sign glyphs draw high in the symbol fonts (Apple Symbols: about 0.07em above the letters' middle, measured
	   across all twelve signs), so each is nudged down to sit level with the label. */
	.sym { font-size: 1.0625rem; line-height: 1; position: relative; top: 0.08em; }
	.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	@media (pointer: coarse) {
		/* Phones: clear of the header above, and of the wheel's degree labels below. */
		.switch { margin: 1.25rem auto 1.5rem; }
		.seg { min-height: 2.75rem; font-size: 0.9375rem; }
	}
</style>

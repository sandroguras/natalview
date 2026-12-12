<script lang="ts" module>
	/** A person in the Compatibility tab: their Sun sign once a date is typed, in the pair's colour for them. */
	export interface Chip {
		label: string;
		tone: 'a' | 'b';
		/** The Sun's sign (0–11) for the glyph; null before a date is typed. */
		sign: number | null;
	}
</script>

<script lang="ts">
	import { SIGN_GLYPHS } from '$lib/astro/glyphs';

	let { chip }: { chip: Chip } = $props();
</script>

<span class="chip {chip.tone}">
	{#if chip.sign !== null}<span class="sym" aria-hidden="true">{SIGN_GLYPHS[chip.sign]}</span>{/if}
	<span class="t">{chip.label}</span>
</span>

<style>
	/* The pair view's tabs (PairTabs, PairSwitch), not clickable here. */
	.chip { display: inline-flex; align-items: center; gap: 0.5rem; max-width: 100%; min-height: 2.125rem; padding: 0 0.875rem; border: 1px solid var(--metal); border-radius: var(--chip-radius); font: 500 0.875rem var(--sans); color: var(--ink); }
	.chip.a { background: var(--chip-a); }
	.chip.b { background: var(--chip-b); }
	.t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	/* Sign glyphs draw high in the symbol fonts; nudged down as in the pair tabs. */
	.sym { font-size: 1.0625rem; line-height: 1; position: relative; top: 0.08em; }
</style>

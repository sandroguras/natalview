<script lang="ts">
	import { SIGN_GLYPHS } from '$lib/astro/glyphs';

	/** One person of a pair as a chip: their quiet colour around their Sun sign's glyph and label ("Leo", "Gemini 1"). */
	let { who, sign, label }: { who: 'a' | 'b'; sign: number; label: string } = $props();
</script>

<span class="chip {who}">
	<span class="sym" aria-hidden="true">{SIGN_GLYPHS[sign]}</span><span class="t">{label}</span>
</span>

<style>
	/* A long label (a saved name: "Aries (Anna Maria)") wraps onto a second line rather than widening its table or
	   the page. */
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.3125rem;
		max-width: 100%;
		padding: 0.125rem 0.625rem;
		border-radius: var(--chip-radius);
		font: 500 0.8125rem/1.35 var(--sans);
		color: var(--ink);
	}
	.t {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.chip.a {
		background: var(--chip-a);
		border: 1px solid color-mix(in srgb, var(--chip-a) 65%, var(--ink));
	}
	.chip.b {
		background: var(--chip-b);
		border: 1px solid color-mix(in srgb, var(--chip-b) 65%, var(--ink));
	}
	/* Sign glyphs draw high in the symbol fonts (Apple Symbols: about 0.07em above the letters' middle, measured
	   across all twelve signs), so each is nudged down to sit level with the label. */
	.sym {
		font-size: 0.9375rem;
		line-height: 1;
		position: relative;
		top: 0.08em;
	}
</style>

<script lang="ts">
	import { SIGN_GLYPHS } from '$lib/astro/glyphs';

	/** One person of a pair as a chip: their quiet colour around their Sun sign's glyph and label ("Leo", "Gemini 1"). */
	let { who, sign, label }: { who: 'a' | 'b'; sign: number; label: string } = $props();
</script>

<span class="chip {who}"><span class="sym" aria-hidden="true">{SIGN_GLYPHS[sign]}</span>{label}</span>

<style>
	.chip { display: inline-flex; align-items: center; gap: 0.3125rem; max-width: 100%; padding: 0.125rem 0.625rem; border-radius: 999px; font: 500 0.8125rem/1.35 var(--sans); color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.chip.a { background: var(--chip-a); border: 1px solid color-mix(in srgb, var(--chip-a) 65%, var(--ink)); }
	.chip.b { background: var(--chip-b); border: 1px solid color-mix(in srgb, var(--chip-b) 65%, var(--ink)); }
	.sym { font-size: 0.9375rem; line-height: 1; }
</style>

<script lang="ts">
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS } from '$lib/astro/glyphs';
	import type { NatalTarget, TransitBody } from '$lib/astro/transits';
	import type { AspectType } from '$lib/astro/types';

	/** A transit in three glyphs: the transit planet in gold, the aspect in its colour, the natal point. */
	let { transit, type, natal }: { transit: TransitBody; type: AspectType; natal: NatalTarget } = $props();
	const n = $derived(BODY_GLYPHS[natal]);
</script>

<span class="trio" aria-hidden="true">
	<span class="sym t">{BODY_GLYPHS[transit].glyph}</span><span class="sym a {ASPECT_TONE[type]}">{ASPECT_GLYPHS[type]}</span>{#if n.isText}<span class="txt">{n.glyph}</span>{:else}<span class="sym n">{n.glyph}</span>{/if}
</span>

<style>
	.trio { white-space: nowrap; font-size: 1.25rem; line-height: 1; }
	.t { color: var(--metal); }
	.a { font-size: 0.9375rem; margin: 0 0.125rem; color: var(--dim); }
	.a.soft { color: var(--soft); }
	.a.hard { color: var(--hard); }
	.n { color: var(--ink); }
	.txt { font: 600 0.75rem var(--sans); color: var(--ink); }
</style>

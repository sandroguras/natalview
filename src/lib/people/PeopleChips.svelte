<script lang="ts">
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Person } from './people';

	/**
	 * One scrolling row of saved people, each with their Sun sign. `onpick` gets the tapped person (open their chart,
	 * or fill a place in Match). `tones` colours people already placed in a pair (first and second person).
	 */
	let { people, onpick, onedit, tones = {} }: {
		people: Person[];
		onpick: (p: Person) => void;
		onedit: () => void;
		tones?: Record<string, 'a' | 'b'>;
	} = $props();
	const m = $derived(i18n.m.people);
</script>

<div class="people">
	<div class="head">
		<span class="label">{m.title}</span>
		<button type="button" class="edit" onclick={onedit}>{m.edit}</button>
	</div>
	<ul class="chips">
		{#each people as p (p.id)}
			<li>
				<button type="button" class="chip {tones[p.id] ?? ''}" class:me={p.me} aria-pressed={tones[p.id] ? true : undefined} onclick={() => onpick(p)}>
					<span class="sym {elementOf(p.signs.sun)}" aria-hidden="true">{SIGN_GLYPHS[p.signs.sun]}</span>
					<span class="name">{p.name}</span>
					{#if p.me}<span class="star" aria-hidden="true">★</span><span class="sr">({m.meTag})</span>{/if}
				</button>
			</li>
		{/each}
	</ul>
</div>

<style>
	/* Spacing in the form's rhythm: 6px from the label to the chips (as a label to its field), 18px from the chips to
	   the "or someone new" line (as from that line to the first field). */
	.people { margin: 0 0 0.875rem; }
	.head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.0625rem; }
	.label { font: 600 0.6875rem var(--sans); letter-spacing: 0.11em; text-transform: uppercase; color: var(--dim); }
	.edit { background: none; border: 0; padding: 0; color: var(--dim); font: 400 0.8125rem var(--sans); text-decoration: underline dotted; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }
	.edit:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	/* One row that scrolls sideways. The scroller clips whatever is outside it, so it is padded for the focus ring
	   (2px + 2px offset) and the hover lift, and pulled out by the same amount at the sides: the chips' edges stay on
	   the label's and the form's edge. */
	.chips { list-style: none; margin: 0 -0.25rem; padding: 0.3125rem 0.25rem 0.25rem; scroll-padding-inline: 0.25rem; display: flex; gap: 0.375rem; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
	.chips::-webkit-scrollbar { display: none; }
	/* The pair pills' measures (PersonChip): height, padding, glyph size and gap. */
	.chip { flex: none; display: inline-flex; align-items: center; gap: 0.5rem; min-height: 2.125rem; max-width: 12rem; padding: 0 0.875rem; border: 1px solid var(--line); border-radius: 999px; background: color-mix(in srgb, var(--bg2) 70%, transparent); color: var(--ink); font: 500 0.875rem var(--sans); }
	.chip:hover { border-color: var(--metal); }
	.chip:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	.chip.me { border-color: var(--metal2); }
	.chip.a { background: var(--chip-a); border-color: var(--metal); }
	.chip.b { background: var(--chip-b); border-color: var(--metal); }
	/* Sign glyphs draw high in the symbol fonts; nudged down as in the pair pills. */
	.chip .sym { font-size: 1.0625rem; line-height: 1; position: relative; top: 0.08em; }
	.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
	.star { margin-left: -0.125rem; font-size: 0.625rem; line-height: 1; color: var(--metal); }
	@media (pointer: coarse) {
		.chip { min-height: 2.75rem; }
		/* A 44px target that doesn't push the chips down: it grows upwards, into the space over the label, so it
		   never covers a chip; the text stays on the label's baseline and, with the side margin, on the right edge. */
		.edit { display: inline-flex; align-items: flex-end; min-height: 2.75rem; margin: -1.75rem -0.25rem 0 0; padding: 0 0.25rem; }
	}
</style>

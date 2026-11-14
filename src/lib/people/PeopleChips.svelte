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
					{#if p.me}<span class="star" aria-label={m.meTag}>★</span>{/if}
				</button>
			</li>
		{/each}
	</ul>
</div>

<style>
	.people { margin: 0 0 1.25rem; }
	/* The label sits as close to its chips as the form's labels to their fields. */
	.head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.25rem; }
	.label { font: 600 0.6875rem var(--sans); letter-spacing: 0.1em; text-transform: uppercase; color: var(--dim); }
	.edit { background: none; border: 0; padding: 0; color: var(--dim); font: 400 0.8125rem var(--sans); text-decoration: underline dotted; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }
	/* One row that scrolls sideways. Room above for a chip's hover lift (the scroller clips anything outside it),
	   and under it for a thumb. */
	.chips { list-style: none; margin: 0; padding: 0.1875rem 0.0625rem 0.25rem; display: flex; gap: 0.375rem; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
	.chips::-webkit-scrollbar { display: none; }
	.chip { flex: none; display: inline-flex; align-items: center; gap: 0.375rem; min-height: 2.25rem; max-width: 12rem; padding: 0 0.875rem; border: 1px solid var(--line); border-radius: 999px; background: color-mix(in srgb, var(--bg2) 70%, transparent); color: var(--ink); font: 500 0.875rem var(--sans); }
	.chip:hover { border-color: var(--metal); }
	.chip.me { border-color: var(--metal2); }
	.chip.a { background: var(--chip-a); border-color: var(--metal); }
	.chip.b { background: var(--chip-b); border-color: var(--metal); }
	.chip .sym { font-size: 1rem; line-height: 1; position: relative; top: 0.06em; }
	.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.star { font-size: 0.625rem; color: var(--metal); }
	@media (pointer: coarse) {
		.chip { min-height: 2.75rem; }
		/* A 44px target that doesn't push the chips down: it reaches into the space around the label. */
		.edit { min-height: 2.75rem; margin: -0.875rem 0; padding: 0 0.25rem; }
	}
</style>

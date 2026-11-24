<script lang="ts">
	import { formatDegMin, formatOrb } from '$lib/astro/format';
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import type { BodyId } from '$lib/astro/types';
	import { distinctNames, pairLabels } from '$lib/content/pair';
	import { people } from '$lib/people/store.svelte';
	import { plainMarks, showNames } from '$lib/reading/marks';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { resolveBasis, type BasisContext } from '$lib/reading/basis';
	import { basisWords, vedicPointName } from '$lib/reading/plainText';
	import type { ReadingSection } from '$lib/reading/types';
	import { grahaName } from '$lib/vedic/names';

	/**
	 * One section of a reading: heading, what it rests on (from the chart itself), text and the optional lists.
	 * The chips are read out from the line's label, so a Vedic aspect is heard as "Mars aspects Moon", not an arrow.
	 */
	let { section, ctx }: { section: ReadingSection; ctx: BasisContext } = $props();

	const msg = $derived(i18n.m);
	const basis = $derived(section.basis.map((r) => resolveBasis(r, ctx)).filter((b) => b !== null));
	/** In a pair, each chip shows its person's name: their Sun sign, as on the pair page (never "A" and "B"). */
	const names = $derived(ctx.mode === 'pair' ? pairLabels(ctx.a, ctx.b, msg, people.pairNames) : null);
	/** Saved people's names in the text: on each paragraph's or item's first mention of them (see marks.ts). */
	const saved = $derived(distinctNames(people.pairNames, msg));
	const say = (t: string) => showNames(t, saved, msg);
	const spoken = $derived(basis.map((b) => basisWords(b, msg, names ?? undefined)).join(' · '));
</script>

{#snippet body(id: BodyId)}
	<span class:sym={!BODY_GLYPHS[id].isText} class:txt={BODY_GLYPHS[id].isText}>{BODY_GLYPHS[id].glyph}</span>
{/snippet}
{#snippet chip(who: 'A' | 'B' | null)}
	{#if who}<span class="chip {who === 'A' ? 'a' : 'b'}">{names ? (who === 'A' ? names.a : names.b) : who}</span>{/if}
{/snippet}

<section class="block">
	<h3>{plainMarks(section.heading)}</h3>
	{#if basis.length}
		<p class="basis" aria-label={spoken}>
			{#each basis as b, i}
				<span class="item" aria-hidden="true">
					{#if b.kind === 'placement'}
						{@render chip(b.owner)}{@render body(b.point.id)}
						<span class="sym {elementOf(b.point.sign)}">{SIGN_GLYPHS[b.point.sign]}</span>
						<span class="num">{formatDegMin(b.point.lon)}</span>
						{#if b.point.house !== null}<span class="house">{msg.reading.house(b.point.house)}</span>{/if}
					{:else if b.kind === 'graha'}
						{@const p = b.point}
						<!-- A Vedic placement: the name, then only what holds all day. No degree: the table beside it has that. -->
						<span>{vedicPointName(p, msg)}</span>
						{#if p.signs.length === 1}<span class="sym {elementOf(p.signs[0])}">{SIGN_GLYPHS[p.signs[0]]}</span>{/if}
						{#if p.house !== null}<span class="house">{msg.reading.house(p.house)}</span>{/if}
						{#if p.nakshatras.length === 1}
							<span>{msg.vedic.nakshatras[p.nakshatras[0]]}{#if p.pada !== null}{' '}{msg.vedic.table.pada(p.pada)}{/if}</span>
						{/if}
					{:else if b.kind === 'drishti'}
						<span>{grahaName(b.from, msg)}</span><span>→</span><span>{grahaName(b.to, msg)}</span>
					{:else if b.kind === 'period'}
						<span>{msg.vedic.basis.period(grahaName(b.maha, msg), grahaName(b.antar, msg))}</span>
					{:else if b.kind === 'transit'}
						<span class="skyb">{@render body(b.transit)}</span>
						<span class="sym {ASPECT_TONE[b.type]}">{ASPECT_GLYPHS[b.type]}</span>
						<span class="natal">{@render body(b.natal)}</span>
						<span class="num">{msg.reading.orb(formatOrb(b.orb))}</span>
					{:else if b.kind === 'skyPlacement'}
						<span class="skyb">{@render body(b.id)}</span>
						<span class="sym {elementOf(Math.floor(b.lon / 30) % 12)}">{SIGN_GLYPHS[Math.floor(b.lon / 30) % 12]}</span>
						<span class="num">{formatDegMin(b.lon)}</span>
						{#if b.house !== null}<span class="house">{msg.reading.house(b.house)}</span>{/if}
					{:else}
						{@render chip(b.aOwner)}{@render body(b.a)}
						<span class="sym {ASPECT_TONE[b.type]}">{ASPECT_GLYPHS[b.type]}</span>
						{@render chip(b.bOwner)}{@render body(b.b)}
						<span class="num">{msg.reading.orb(formatOrb(b.orb))}</span>
					{/if}
				</span>{#if i < basis.length - 1}<span class="dot" aria-hidden="true">·</span>{/if}
			{/each}
		</p>
	{/if}
	{#each section.paragraphs as p}<p class="para">{say(p)}</p>{/each}
	{#if section.strengths.length || section.watchOut.length}
		<div class="lists">
			{#if section.strengths.length}
				<div><h4>{msg.reading.strengths}</h4><ul>{#each section.strengths as s}<li>{say(s)}</li>{/each}</ul></div>
			{/if}
			{#if section.watchOut.length}
				<div><h4>{msg.reading.watchOut}</h4><ul>{#each section.watchOut as s}<li>{say(s)}</li>{/each}</ul></div>
			{/if}
		</div>
	{/if}
</section>

<style>
	.block + :global(.block) { margin-top: 2.25rem; }
	h3 { margin: 0 0 0.375rem; font: 500 1.5rem/1.15 var(--serif); color: var(--ink); }
	.basis { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.5rem; margin: 0 0 0.875rem; color: var(--metal); font-size: 0.8125rem; }
	.item { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem; max-width: 100%; white-space: nowrap; }
	.sym { font-size: 1rem; }
	.txt { font: 600 0.6875rem var(--sans); letter-spacing: 0.04em; }
	.num { font: 400 0.75rem var(--mono); font-variant-numeric: tabular-nums; }
	.house { color: var(--dim); font-size: 0.75rem; }
	.dot { color: var(--faint); }
	/* A planet of the chosen day is gold, as on the ring; the natal point it touches is ink. */
	.skyb { color: var(--metal); }
	.natal { color: var(--ink); }
	/* A long saved name ("Zwillinge (Alexandra Konstantinova)") wraps inside the chip rather than widening the sheet. */
	.chip { display: inline-block; min-width: 1.125rem; max-width: 100%; padding: 0 0.375rem; border-radius: 0.1875rem; color: var(--ink); font: 600 0.625rem/1.125rem var(--sans); text-align: center; white-space: normal; overflow-wrap: anywhere; }
	.chip.a { background: var(--chip-a); }
	.chip.b { background: var(--chip-b); }
	.para { margin: 0 0 0.75rem; font-size: 1rem; line-height: 1.65; color: var(--ink); }
	.lists { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 1rem 1.5rem; margin: 1rem 0 0; padding: 0.875rem 1rem; border: 1px solid var(--line); border-radius: 0.375rem; background: color-mix(in srgb, var(--bg) 40%, transparent); }
	h4 { margin: 0 0 0.375rem; color: var(--dim); font: 600 0.6875rem var(--sans); letter-spacing: 0.08em; text-transform: uppercase; }
	ul { margin: 0; padding-left: 1.125rem; font-size: 0.9375rem; line-height: 1.55; }
	li + li { margin-top: 0.25rem; }
</style>

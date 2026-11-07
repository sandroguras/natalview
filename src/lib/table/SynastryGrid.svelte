<script lang="ts">
	import { ASPECT_GLYPHS, ASPECT_TONE, BODY_GLYPHS } from '$lib/astro/glyphs';
	import { SYNASTRY_BODIES, type CrossAspect } from '$lib/astro/synastry';
	import type { BodyId, Chart } from '$lib/astro/types';
	import { contactText, type PairLabels } from '$lib/content/pair';
	import { i18n } from '$lib/i18n/locale.svelte';

	/**
	 * Every aspect between the two charts at once: rows are the first person's bodies, columns the second's, each
	 * contact a glyph in its tone. Hover, focus or tap a cell for the contact in words.
	 */
	let { a, b, cross, labels }: { a: Chart; b: Chart; cross: CrossAspect[]; labels: PairLabels } = $props();

	const m = $derived(i18n.m);
	const has = (c: Chart) => SYNASTRY_BODIES.filter((id) => c.points.some((p) => p.id === id));
	const rows = $derived(has(a));
	const cols = $derived(has(b));
	const byKey = $derived(new Map(cross.map((c) => [`${c.a}|${c.b}`, c])));

	let tip = $state<{ key: string; a: BodyId; b: BodyId; text: string; x: number; y: number } | null>(null);
	let tipWidth = $state(0);
	const tipLeft = $derived.by(() => {
		if (!tip) return 0;
		const half = tipWidth / 2;
		return Math.min(Math.max(tip.x, half + 8), window.innerWidth - half - 8);
	});

	function open(e: Event, c: CrossAspect) {
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		tip = { key: `${c.a}|${c.b}`, a: c.a, b: c.b, text: contactText(c, labels, m), x: r.left + r.width / 2, y: r.top - 8 };
	}
	const close = () => (tip = null);
	function onfocus(e: FocusEvent, c: CrossAspect) {
		// Keyboard focus shows the words; a mouse click is handled by hover and click.
		if ((e.currentTarget as HTMLElement).matches(':focus-visible')) open(e, c);
	}
	function outside(e: Event) {
		if (tip && !(e.target as HTMLElement).closest?.('.syn button')) close();
	}
	/** The tooltip lives in <body>, so no transformed ancestor can shift its fixed position. */
	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return { destroy: () => node.remove() };
	}
	const glyph = (id: BodyId) => BODY_GLYPHS[id];
</script>

<svelte:window onclick={outside} onscroll={close} onresize={close} onkeydown={(e) => e.key === 'Escape' && close()} />

<table class="syn" style="--n: {cols.length + 1}">
	<caption class="sr">{m.pair.crossTitle}</caption>
	<thead>
		<tr>
			<td class="corner"><span class="box" aria-hidden="true"></span></td>
			{#each cols as id (id)}
				<th scope="col" class="hb" class:hot={tip?.b === id}>
					<span class="box" class:sym={!glyph(id).isText} class:txt={glyph(id).isText} aria-hidden="true">{glyph(id).glyph}</span>
					<span class="sr">{labels.b}: {m.bodies[id]}</span>
				</th>
			{/each}
		</tr>
	</thead>
	<tbody>
		{#each rows as ra (ra)}
			<tr>
				<th scope="row" class="ha" class:hot={tip?.a === ra}>
					<span class="box" class:sym={!glyph(ra).isText} class:txt={glyph(ra).isText} aria-hidden="true">{glyph(ra).glyph}</span>
					<span class="sr">{labels.a}: {m.bodies[ra]}</span>
				</th>
				{#each cols as cb (cb)}
					{@const c = byKey.get(`${ra}|${cb}`)}
					<td class:cross-hot={tip && (tip.a === ra || tip.b === cb)}>
						{#if c}
							<button
								class="box {ASPECT_TONE[c.type]}" class:tight={c.orb < 1} class:on={tip?.key === `${ra}|${cb}`}
								aria-label={contactText(c, labels, m)}
								onpointerenter={(e) => e.pointerType === 'mouse' && open(e, c)}
								onpointerleave={(e) => e.pointerType === 'mouse' && close()}
								onfocus={(e) => onfocus(e, c)}
								onblur={close}
								onclick={(e) => open(e, c)}
							><span class="sym">{ASPECT_GLYPHS[c.type]}</span>{#if c.approx}<i aria-hidden="true">≈</i>{/if}</button>
						{:else}
							<span class="box"></span>
						{/if}
					</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>

{#if tip}
	<div class="tip" role="presentation" aria-hidden="true" use:portal bind:clientWidth={tipWidth} style="left: {tipLeft}px; top: {tip.y}px">{tip.text}</div>
{/if}

<style>
	/* Square cells, at most 3rem, shrinking with the width: 14 columns fit a 375px phone without scrolling. */
	.syn { table-layout: fixed; width: 100%; max-width: calc(var(--n) * 3rem); border-collapse: collapse; }
	.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
	th, td { padding: 0; border: 1px solid color-mix(in srgb, var(--line) 55%, transparent); }
	thead td.corner { border-color: transparent; }
	.box { position: relative; display: grid; place-items: center; width: 100%; aspect-ratio: 1; padding: 0; border: 0; border-radius: 0; background: none; font-size: min(1.1875rem, 3.6vw); font-weight: 400; line-height: 1; }
	/* The two people's colours: the first person's bodies down the side, the second's across the top. */
	.ha { background: var(--chip-a); color: var(--ink); border-color: color-mix(in srgb, var(--chip-a) 65%, var(--line)); }
	.hb { background: var(--chip-b); color: var(--ink); border-color: color-mix(in srgb, var(--chip-b) 65%, var(--line)); }
	.ha.hot, .hb.hot { box-shadow: inset 0 0 0 2px var(--metal); }
	.box.txt { font: 600 min(0.75rem, 2.6vw) var(--sans); }
	/* The corner says which way is whose: the first person's colour below the diagonal, the second's above. */
	.corner .box { background: linear-gradient(to top right, var(--chip-a) 0 49%, transparent 49% 51%, var(--chip-b) 51%); border-radius: 0.25rem 0 0 0; }
	td.cross-hot { background: color-mix(in srgb, var(--metal) 7%, transparent); }
	button.box { cursor: pointer; }
	button.box:hover { transform: none; background: color-mix(in srgb, currentColor 14%, transparent); }
	button.box.on { background: color-mix(in srgb, currentColor 20%, transparent); }
	button.box:focus-visible { outline: 2px solid var(--metal); outline-offset: -2px; z-index: 1; }
	/* Under 1° framed in its tone, as in the other tables. */
	button.box.tight { box-shadow: inset 0 0 0 2px currentColor; }
	/* Approximate (unknown birth time and the Moon): a small ≈ in the corner. */
	.box i { position: absolute; top: 0.0625rem; right: 0.1875rem; font: normal 500 min(0.625rem, 2.4vw) var(--mono); color: var(--dim); }
	.tip { position: fixed; z-index: 40; width: max-content; max-width: min(17rem, calc(100vw - 1rem)); transform: translate(-50%, -100%); padding: 0.5rem 0.75rem; background: var(--panel); color: var(--ink); border: 1px solid color-mix(in srgb, var(--metal) 55%, var(--line)); border-radius: 0.5rem; box-shadow: 0 0.75rem 2rem color-mix(in srgb, var(--bg) 85%, transparent); font: 500 0.8125rem/1.4 var(--sans); pointer-events: none; animation: tip-in 0.15s ease-out both; }
	@keyframes tip-in { from { opacity: 0; } to { opacity: 1; } }
</style>

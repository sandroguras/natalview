<script lang="ts">
	import { BODY_GLYPHS, SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { BigThree } from './bigThree';
	import { bandArc, lineProgress, pointAt, rotationFor, turnAt, WHEEL } from './wheelGeometry';

	/**
	 * The double zodiac beside the Big three (mockups/big-three.html): the Western band outside, the Vedic band
	 * inside, turned back by the ayanamsa, the gap between their starts marked. With a result the wheel turns the
	 * rising to the left and the three points draw in as lines through both bands, lighting their signs. `t` is ms
	 * since the result appeared, Infinity for finished (the home wheel's clock).
	 */
	let { bigThree, t }: { bigThree: BigThree | null; t: number } = $props();
	const m = $derived(i18n.m.bigThree.wheel);
	const { C, R } = WHEEL;
	/** Before a result the gap shows today's value, rounded. */
	const ay = $derived(bigThree?.ayanamsa ?? 24.2);
	const rot = $derived(bigThree ? turnAt(rotationFor(bigThree), t) : 0);
	const f = (n: number) => n.toFixed(2);
	const mid = (a: number, b: number) => (a + b) / 2;

	const points = $derived(
		(bigThree?.points ?? []).map((p, i) => {
			const prog = lineProgress(i, t);
			const inner = 96;
			const outer = R[0] + 6;
			const reach = inner + (outer - inner) * prog;
			// Labels are nudged apart a little where the rising and the Moon would meet (as in the mockup).
			const label = pointAt(p.western.lon + (p.id === 'asc' ? -7 : p.id === 'moon' ? 7 : 0), 80, rot);
			return {
				id: p.id,
				from: pointAt(p.western.lon, inner, rot),
				to: pointAt(p.western.lon, reach, rot),
				label,
				prog,
				lit: prog >= 1,
				dashed: p.shift === 'depends',
				western: p.western.signs,
				vedic: p.vedic.signs
			};
		})
	);
	const litWestern = $derived(new Set(points.filter((p) => p.lit).flatMap((p) => p.western)));
	const litVedic = $derived(new Set(points.filter((p) => p.lit).flatMap((p) => p.vedic)));
	const shown = $derived(!!bigThree);
	const signs = $derived(
		Array.from({ length: 12 }, (_, k) => {
			const a = k * 30;
			return {
				k,
				el: elementOf(k),
				west: bandArc(a, a + 30, R[0], R[1], rot),
				vedic: bandArc(a + ay, a + 30 + ay, R[2], R[3], rot),
				wg: pointAt(a + 15, mid(R[0], R[1]), rot),
				vg: pointAt(a + 15 + ay, mid(R[2], R[3]), rot),
				wHit: litWestern.has(k),
				vHit: litVedic.has(k)
			};
		})
	);
	const gapR = mid(R[1], R[2]);
	const gap = $derived({ a: pointAt(0, gapR, rot), b: pointAt(ay, gapR, rot), label: pointAt(ay / 2, R[3] - 16, rot) });
	const GLYPH: Record<string, string> = { sun: BODY_GLYPHS.sun.glyph, moon: BODY_GLYPHS.moon.glyph, asc: 'AC' };
</script>

<figure class="sky">
	<svg viewBox="0 0 440 440" role="img" aria-label={m.label}>
		<defs>
			<filter id="bt-glow"><feGaussianBlur stdDeviation="3" /></filter>
			<radialGradient id="bt-backdrop"><stop offset="0.86" class="bd" /><stop offset="1" class="bd" stop-opacity="0" /></radialGradient>
		</defs>
		<!-- An opaque disc with a soft edge, so planets drifting across the sky pass behind the wheel (as on home). -->
		<circle cx={C} cy={C} r={R[0] + 26} fill="url(#bt-backdrop)" />
		<circle cx={C} cy={C} r={R[0]} class="ring" />
		<circle cx={C} cy={C} r={R[1]} class="ring" />
		<circle cx={C} cy={C} r={R[2]} class="ring v" />
		<circle cx={C} cy={C} r={R[3]} class="ring v" />
		{#each signs as s (s.k)}
			<path d={s.west} class="band" class:hit={s.wHit} />
			<path d={s.vedic} class="band v" class:hit={s.vHit} />
			<text class="sym" x={f(s.wg[0])} y={f(s.wg[1])} fill="var(--{s.el})" opacity={s.wHit || !shown ? 1 : 0.55}>{SIGN_GLYPHS[s.k]}</text>
			<text class="sym" x={f(s.vg[0])} y={f(s.vg[1])} fill="var(--{s.el})" opacity={s.vHit || !shown ? 1 : 0.55}>{SIGN_GLYPHS[s.k]}</text>
		{/each}
		<!-- The gap between the two starts of Aries: the ayanamsa. -->
		<path d="M{f(gap.a[0])} {f(gap.a[1])} A{gapR} {gapR} 0 0 0 {f(gap.b[0])} {f(gap.b[1])}" class="gap" />
		<text class="deg" x={f(gap.label[0])} y={f(gap.label[1])}>{Math.round(ay)}°</text>
		{#each points as p (p.id)}
			{#if p.prog > 0}
				<line x1={f(p.from[0])} y1={f(p.from[1])} x2={f(p.to[0])} y2={f(p.to[1])} class="halo" filter="url(#bt-glow)" />
				<line x1={f(p.from[0])} y1={f(p.from[1])} x2={f(p.to[0])} y2={f(p.to[1])} class="beam" class:dashed={p.dashed} />
				<text
					class={p.id === 'asc' ? 'ac' : 'sym pt'} x={f(p.label[0])} y={f(p.label[1])} opacity={Math.min(1, p.prog * 2)}
				>{GLYPH[p.id]}</text>
			{/if}
		{/each}
		<circle cx={C} cy={C} r="60" class="core" />
	</svg>
	<div class="legend"><span><i></i>{m.western}</span><span class="v"><i></i>{m.vedic}</span></div>
	<figcaption>{shown ? m.captionResult : m.captionForm}</figcaption>
</figure>

<style>
	.sky { display: flex; flex-direction: column; align-items: center; gap: 1rem; margin: 0; padding-top: 0.5rem; }
	svg { width: min(100%, 38rem); height: auto; overflow: visible; }
	.bd { stop-color: var(--bg); }
	.ring { fill: none; stroke: var(--line); }
	.ring.v { stroke: var(--metal2); stroke-opacity: 0.7; }
	.band { fill: transparent; stroke: var(--line); transition: fill 0.35s; }
	.band.hit { fill: color-mix(in srgb, var(--metal) 14%, transparent); }
	.band.v { fill: color-mix(in srgb, var(--metal) 5%, transparent); stroke: var(--metal2); stroke-opacity: 0.7; }
	.band.v.hit { fill: color-mix(in srgb, var(--metal) 26%, transparent); }
	text { text-anchor: middle; dominant-baseline: central; transition: opacity 0.35s; }
	.sym { font-family: 'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', serif; font-variant-emoji: text; font-size: 17px; }
	.sym.pt { font-size: 19px; fill: var(--ink); }
	.ac { font: 500 12px var(--mono); fill: var(--ink); }
	.deg { font: 400 11px var(--mono); fill: var(--metal); }
	.gap { fill: none; stroke: var(--metal); stroke-width: 1.5; }
	.halo { stroke: var(--metal); stroke-width: 5; opacity: 0.25; }
	.beam { stroke: var(--metal); stroke-width: 1.25; }
	.beam.dashed { stroke-dasharray: 4 4; }
	.core { fill: none; stroke: var(--line); stroke-dasharray: 2 4; }
	.legend { display: flex; gap: 1.5rem; flex-wrap: wrap; justify-content: center; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); }
	.legend span { display: flex; align-items: center; gap: 0.5rem; }
	.legend i { display: inline-block; width: 1.5rem; height: 0.5rem; border: 1px solid var(--metal2); border-radius: 1px; }
	.legend .v i { background: color-mix(in srgb, var(--metal) 22%, transparent); }
	figcaption { max-width: 30rem; text-align: center; color: var(--dim); font-size: 0.8125rem; margin: 0; }
	@media (prefers-reduced-motion: reduce) { .band, text { transition: none; } }
</style>

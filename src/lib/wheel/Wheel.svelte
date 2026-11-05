<script lang="ts">
	import { onMount } from 'svelte';
	import { WHEEL_ASPECT_BODIES } from '$lib/astro/aspects';
	import { BODY_GLYPHS, SIGN_GLYPHS, ASPECT_TONE, elementOf } from '$lib/astro/glyphs';
	import { formatLon } from '$lib/astro/format';
	import type { Chart } from '$lib/astro/types';
	import { polar, spreadLabels } from './geometry';
	import {
		TIMELINE, aspectWindow, easeInOut, easeOut, easeOutBack, pointWindow, progress
	} from './timeline';

	let { chart, t, onskip }: { chart: Chart | null; t: number; onskip?: () => void } = $props();

	const f = (n: number) => n.toFixed(1);
	const rot = (a: number) => `rotate(${a.toFixed(2)} 500 500)`;
	/** Counter-rotates a glyph around its own centre so it stays upright while its ring turns by `a`. */
	const upright = (a: number, p: number[]) => `rotate(${(-a).toFixed(2)} ${f(p[0])} ${f(p[1])})`;

	// Idle spin while there is no chart; its angles become the starting point of the cast animation.
	let idle = $state({ o: 0, z: 0, t: 0, i: 0 });
	let from = $state({ o: 0, z: 0, t: 0, i: 0 });
	let raf = 0;
	let reduced = false;
	function spin(ts: number) {
		const s = ts / 1000;
		idle = { o: s * -2.2, z: s * 4.5, t: s * -7, i: s * 2.5 };
		raf = requestAnimationFrame(spin);
	}
	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!reduced && !chart) raf = requestAnimationFrame(spin);
		return () => cancelAnimationFrame(raf);
	});

	let hadChart = false;
	$effect.pre(() => {
		if (chart && !hadChart) {
			const m = (a: number) => ((a % 360) + 360) % 360;
			from = { z: m(idle.z) - 720, t: m(idle.t) + 540, i: m(idle.i) - 360, o: m(idle.o) + 180 };
			cancelAnimationFrame(raf);
		}
		if (!chart && hadChart && !reduced) raf = requestAnimationFrame(spin);
		hadChart = !!chart;
	});

	const asc = $derived(chart?.points.find((p) => p.id === 'asc')?.lon ?? 0);
	const P = (lon: number, r: number) => polar(lon, r, asc);

	const signs = $derived(
		Array.from({ length: 12 }, (_, i) => ({
			a: P(i * 30, 418), b: P(i * 30, 480), c: P(i * 30 + 15, 449),
			dots: [P(i * 30 + 7.5, 449), P(i * 30 + 22.5, 449)],
			glyph: SIGN_GLYPHS[i], el: elementOf(i)
		}))
	);
	const ticks = $derived(
		Array.from({ length: 360 }, (_, i) => {
			const len = i % 10 === 0 ? 20 : i % 5 === 0 ? 13 : 7;
			return { a: P(i, 418), b: P(i, 418 - len), major: i % 5 === 0 };
		})
	);
	const rose = $derived(Array.from({ length: 12 }, (_, i) => [P(i * 30, 206), P(i * 30 + 150, 206)]));
	const outerDots = Array.from({ length: 72 }, (_, i) => {
		const a = (i * 5 * Math.PI) / 180;
		return { x: 500 + 489.5 * Math.cos(a), y: 500 + 489.5 * Math.sin(a), big: i % 6 === 0 };
	});

	const cusps = $derived(
		chart?.cusps?.map((c, k) => {
			const next = chart!.cusps![(k + 1) % 12];
			const angle = k % 3 === 0;
			return { a: P(c, 246), b: P(c, angle ? 486 : 398), angle, num: P(c + (((next - c) % 360) + 360) % 360 / 2, 226), k };
		}) ?? []
	);
	const axes = $derived.by(() => {
		if (!chart?.cusps) return [];
		const mc = chart.points.find((p) => p.id === 'mc')!.lon;
		return [
			['ASC', asc + 4.2], ['DSC', asc + 184.2], ['MC', mc - 4.2], ['IC', mc + 175.8]
		].map(([label, lon]) => ({ label: label as string, at: P(lon as number, 262) }));
	});

	const wheelPoints = $derived(chart ? chart.points.filter((p) => p.id !== 'asc' && p.id !== 'mc') : []);
	const labels = $derived.by(() => {
		const shown = spreadLabels(wheelPoints.map((p) => p.lon));
		return wheelPoints.map((p, i) => {
			const s = shown[i];
			const pos = formatLon(p.lon);
			const glyph = BODY_GLYPHS[p.id];
			const l0 = P(p.lon, 380);
			const g = P(s, 357);
			return {
				p, index: chart!.points.indexOf(p), glyph, pos, el: elementOf(pos.sign),
				tip: P(p.lon, 398), lead: [g[0] + (l0[0] - g[0]) * 0.55, g[1] + (l0[1] - g[1]) * 0.55],
				g, deg: P(s, 322), sign: P(s, 296), min: P(s, 271)
			};
		});
	});
	const lines = $derived(
		chart
			? chart.aspects
					.filter((a) => a.type !== 'conjunction' && WHEEL_ASPECT_BODIES.includes(a.a) && WHEEL_ASPECT_BODIES.includes(a.b))
					.map((a) => {
						const lon = (id: string) => chart!.points.find((p) => p.id === id)!.lon;
						return { a: P(lon(a.a), 203), b: P(lon(a.b), 203), tone: ASPECT_TONE[a.type], width: a.orb < 1.5 ? 3 : a.orb < 3.5 ? 1.6 : 0.9 };
					})
			: []
	);

	// Frame values: a pure function of t once a chart is shown.
	const T = $derived(chart ? t : 0);
	const ringZ = $derived(chart ? from.z * (1 - easeOutBack(progress(T, { start: 0, dur: TIMELINE.RINGS }))) : idle.z);
	const ringI = $derived(chart ? from.i * (1 - easeOutBack(progress(T, { start: 120, dur: TIMELINE.RINGS - 200 }))) : idle.i);
	const ringT = $derived(chart ? from.t * (1 - easeOutBack(progress(T, { start: 120, dur: TIMELINE.RINGS - 200 }))) : idle.t);
	const ringO = $derived(chart ? from.o * (1 - easeOut(progress(T, { start: 0, dur: TIMELINE.RINGS + 300 }))) : idle.o);
	const firstAspect = $derived(chart ? aspectWindow(0, lines.length, chart.points.length).start : Infinity);
	const roseOpacity = $derived(chart ? 0.55 * (1 - progress(T, { start: firstAspect - 300, dur: 500 })) : 0.55);
	const houseNumOpacity = $derived(progress(T, { start: TIMELINE.CUSPS_START + 300, dur: 500 }));
	const axesOpacity = $derived(progress(T, { start: TIMELINE.CUSPS_START + 650, dur: 400 }));
	const cuspOffset = (k: number) =>
		1 - easeInOut(progress(T, { start: TIMELINE.CUSPS_START + (k % 3 ? 170 : 0) + k * 18, dur: TIMELINE.CUSPS_DUR }));
	const pointFrame = (index: number) => {
		const w = pointWindow(index, false);
		const pe = easeOut(progress(T, w));
		return { opacity: progress(T, { start: w.start, dur: 240 }), spin: (1 - pe) * -150 };
	};
	const lineOffset = (k: number) => 1 - easeOut(progress(T, aspectWindow(k, lines.length, chart?.points.length ?? 0)));
</script>

<svg
	viewBox="0 0 1000 1000"
	role="button"
	tabindex={chart ? 0 : -1}
	aria-label={chart ? 'Natal chart wheel. Press to skip the animation.' : 'Natal chart wheel'}
	onclick={() => chart && onskip?.()}
	onkeydown={(e) => {
		if (chart && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			onskip?.();
		}
	}}
	class:clickable={!!chart}
>
	<defs>
		<radialGradient id="wheel-backdrop">
			<stop offset="0" style="stop-color: var(--bg); stop-opacity: 1" />
			<stop offset="0.91" style="stop-color: var(--bg); stop-opacity: 1" />
			<stop offset="1" style="stop-color: var(--bg); stop-opacity: 0" />
		</radialGradient>
		<radialGradient id="wheel-glow">
			<stop offset="0" style="stop-color: var(--glow); stop-opacity: 1" />
			<stop offset="1" style="stop-color: var(--glow); stop-opacity: 0" />
		</radialGradient>
	</defs>
	<!-- An opaque disc with a soft rim: planets in the background pass behind the chart, not over it. -->
	<circle cx="500" cy="500" r="550" fill="url(#wheel-backdrop)" />
	<circle cx="500" cy="500" r="470" fill="url(#wheel-glow)" />
	<g transform={rot(ringO)} fill="none" stroke="var(--metal)">
		<circle cx="500" cy="500" r="493" stroke-width="1" />
		<circle cx="500" cy="500" r="486" stroke-width=".5" opacity=".6" />
		{#each outerDots as d}<circle cx={f(d.x)} cy={f(d.y)} r={d.big ? 1.8 : 0.8} fill="var(--metal)" stroke="none" />{/each}
	</g>

	<g transform={rot(ringZ)}>
		<circle cx="500" cy="500" r="480" fill="none" stroke="var(--metal)" stroke-width="1.4" />
		<circle cx="500" cy="500" r="418" fill="none" stroke="var(--metal)" stroke-width="1" />
		{#each signs as s}
			<line x1={f(s.a[0])} y1={f(s.a[1])} x2={f(s.b[0])} y2={f(s.b[1])} stroke="var(--metal)" stroke-width="1" />
			<text class="sym" x={f(s.c[0])} y={f(s.c[1])} transform={upright(ringZ, s.c)} font-size="40" text-anchor="middle" dominant-baseline="central" fill="var(--{s.el})">{s.glyph}</text>
			{#each s.dots as d}<circle cx={f(d[0])} cy={f(d[1])} r="1.6" fill="var(--metal)" opacity=".55" />{/each}
		{/each}
	</g>

	<g transform={rot(ringT)} stroke="var(--metal)">
		{#each ticks as k}
			<line x1={f(k.a[0])} y1={f(k.a[1])} x2={f(k.b[0])} y2={f(k.b[1])} stroke-width={k.major ? 1.1 : 0.6} opacity={k.major ? 0.95 : 0.55} />
		{/each}
	</g>

	<g transform={rot(ringI)} fill="none" stroke="var(--metal)">
		<circle cx="500" cy="500" r="246" stroke-width="1.2" />
		<circle cx="500" cy="500" r="206" stroke-width="1" />
	</g>
	<g transform={rot(-3 * ringI)} stroke="var(--metal)" stroke-width=".6" opacity={roseOpacity}>
		{#each rose as [a, b]}<line x1={f(a[0])} y1={f(a[1])} x2={f(b[0])} y2={f(b[1])} />{/each}
	</g>

	{#if chart}
		<g fill="var(--dim)" font-family="IBM Plex Mono, monospace" font-size="15" text-anchor="middle" dominant-baseline="central" opacity={houseNumOpacity}>
			{#each cusps as c}<text x={f(c.num[0])} y={f(c.num[1])}>{c.k + 1}</text>{/each}
		</g>
		<g>
			{#each cusps as c}
				<line
					pathLength="1" stroke-dasharray="1" stroke-dashoffset={cuspOffset(c.k).toFixed(3)}
					x1={f(c.a[0])} y1={f(c.a[1])} x2={f(c.b[0])} y2={f(c.b[1])}
					stroke={c.angle ? 'var(--ink)' : 'var(--metal)'} stroke-width={c.angle ? 3 : 1} opacity={c.angle ? 1 : 0.55}
				/>
			{/each}
		</g>
		<g fill="var(--ink)" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="17" text-anchor="middle" dominant-baseline="central" opacity={axesOpacity}>
			{#each axes as a}<text x={f(a.at[0])} y={f(a.at[1])}>{a.label}</text>{/each}
		</g>
		<g>
			{#each lines as l, k}
				<line
					pathLength="1" stroke-dasharray="1" stroke-dashoffset={lineOffset(k).toFixed(3)}
					x1={f(l.a[0])} y1={f(l.a[1])} x2={f(l.b[0])} y2={f(l.b[1])}
					stroke="var(--{l.tone})" stroke-width={l.width} opacity=".85"
				/>
			{/each}
		</g>
		<g>
			{#each labels as L (L.p.id)}
				{@const fr = pointFrame(L.index)}
				<g opacity={fr.opacity.toFixed(2)} transform={rot(fr.spin)}>
					<line x1={f(L.tip[0])} y1={f(L.tip[1])} x2={f(L.lead[0])} y2={f(L.lead[1])} stroke="var(--metal)" stroke-width=".9" />
					<circle cx={f(L.tip[0])} cy={f(L.tip[1])} r="3" fill="var(--metal)" />
					{#if L.glyph.isText}
						<text x={f(L.g[0])} y={f(L.g[1])} transform={upright(fr.spin, L.g)} font-size="24" font-family="Instrument Sans, sans-serif" font-weight="600" text-anchor="middle" dominant-baseline="central" fill="var(--ink)">{L.glyph.glyph}</text>
					{:else}
						<text class="sym" x={f(L.g[0])} y={f(L.g[1])} transform={upright(fr.spin, L.g)} font-size="36" text-anchor="middle" dominant-baseline="central" fill="var(--ink)">{L.glyph.glyph}</text>
					{/if}
					<text x={f(L.deg[0])} y={f(L.deg[1])} transform={upright(fr.spin, L.deg)} font-size="19" font-family="IBM Plex Mono, monospace" font-weight="500" text-anchor="middle" dominant-baseline="central" fill="var(--ink)">{L.pos.deg}°</text>
					<text class="sym" x={f(L.sign[0])} y={f(L.sign[1])} transform={upright(fr.spin, L.sign)} font-size="24" text-anchor="middle" dominant-baseline="central" fill="var(--{L.el})">{SIGN_GLYPHS[L.pos.sign]}</text>
					<text x={f(L.min[0])} y={f(L.min[1])} transform={upright(fr.spin, L.min)} font-size="14" font-family="IBM Plex Mono, monospace" text-anchor="middle" dominant-baseline="central" fill="var(--dim)">{String(L.pos.min).padStart(2, '0')}'</text>
				</g>
			{/each}
		</g>
	{/if}
</svg>

<style>
	svg { display: block; width: 100%; height: auto; overflow: visible; }
	.clickable { cursor: pointer; }
</style>

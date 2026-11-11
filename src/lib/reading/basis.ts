// What a reading's section rests on, looked up in the chart on the page: the AI names a planet or an aspect, and the
// numbers shown come from the chart itself, so no degree on screen is ever invented.
import type { CrossAspect } from '$lib/astro/synastry';
import type { AspectType, BodyId, Chart, Point } from '$lib/astro/types';
import { currentPeriod } from '$lib/vedic/dasha';
import { jdNow } from '$lib/vedic/dashaView';
import type { GrahaId, VedicChart, VedicPoint } from '$lib/vedic/types';
import type { BasisRef } from './types';

export type BasisContext =
	| { mode: 'single'; chart: Chart }
	| { mode: 'pair'; a: Chart; b: Chart; cross: CrossAspect[] }
	| { mode: 'vedic'; chart: VedicChart };

export type ResolvedBasis =
	| { kind: 'placement'; owner: 'A' | 'B' | null; point: Point }
	| { kind: 'aspect'; a: BodyId; b: BodyId; type: AspectType; orb: number; aOwner: 'A' | null; bOwner: 'B' | null }
	| { kind: 'graha'; point: VedicPoint }
	| { kind: 'drishti'; from: GrahaId; to: GrahaId }
	| { kind: 'period'; maha: GrahaId; antar: GrahaId };

/** The chart's own data for `ref`, or null when the chart has no such placement or aspect (it is then not shown). */
export function resolveBasis(ref: BasisRef, ctx: BasisContext): ResolvedBasis | null {
	if (ctx.mode === 'vedic') return resolveVedic(ref, ctx.chart);
	if (ref.aspect === 'drishti' || ref.aspect === 'period') return null;
	if (ref.aspect === 'none') {
		const chart = ctx.mode === 'single' ? ctx.chart : ref.owner === 'A' ? ctx.a : ref.owner === 'B' ? ctx.b : null;
		const point = chart?.points.find((p) => p.id === ref.body);
		return point ? { kind: 'placement', owner: ctx.mode === 'single' ? null : (ref.owner as 'A' | 'B'), point } : null;
	}
	if (ref.other === 'none') return null;
	if (ctx.mode === 'single') {
		const x = ctx.chart.aspects.find((a) => a.type === ref.aspect && ((a.a === ref.body && a.b === ref.other) || (a.a === ref.other && a.b === ref.body)));
		return x ? { kind: 'aspect', a: x.a, b: x.b, type: x.type, orb: x.orb, aOwner: null, bOwner: null } : null;
	}
	const x = ctx.cross.find((c) => c.type === ref.aspect && c.a === ref.body && c.b === ref.other);
	return x ? { kind: 'aspect', a: x.a, b: x.b, type: x.type, orb: x.orb, aOwner: 'A', bOwner: 'B' } : null;
}

/**
 * A Vedic chart's own data: a graha or the lagna, a sign aspect it has, or its current period (by the visitor's
 * clock, read now). A Western-only body or aspect is not in this chart, so it resolves to nothing.
 */
function resolveVedic(ref: BasisRef, chart: VedicChart): ResolvedBasis | null {
	if (ref.aspect === 'none') {
		const point = ref.body === 'lagna' ? chart.lagna : chart.grahas.find((g) => g.id === ref.body);
		return point ? { kind: 'graha', point } : null;
	}
	if (ref.aspect === 'drishti') {
		const d = chart.drishti.find((x) => x.from === ref.body && x.to === ref.other);
		return d ? { kind: 'drishti', from: d.from, to: d.to } : null;
	}
	if (ref.aspect === 'period') {
		const nowJd = jdNow();
		const now = chart.dasha && nowJd >= chart.birthJd ? currentPeriod(chart.dasha, nowJd) : null;
		return now && now.maha.lord === ref.body && now.antar.lord === ref.other ? { kind: 'period', maha: now.maha.lord, antar: now.antar.lord } : null;
	}
	return null;
}

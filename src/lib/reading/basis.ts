// What a reading's section rests on, looked up in the chart on the page: the AI names a planet or an aspect, and the
// numbers shown come from the chart itself, so no degree on screen is ever invented.
import type { CrossAspect } from '$lib/astro/synastry';
import type { AspectType, BodyId, Chart, Point } from '$lib/astro/types';
import type { BasisRef } from './types';

export type BasisContext = { mode: 'single'; chart: Chart } | { mode: 'pair'; a: Chart; b: Chart; cross: CrossAspect[] };

export type ResolvedBasis =
	| { kind: 'placement'; owner: 'A' | 'B' | null; point: Point }
	| { kind: 'aspect'; a: BodyId; b: BodyId; type: AspectType; orb: number; aOwner: 'A' | null; bOwner: 'B' | null };

/** The chart's own data for `ref`, or null when the chart has no such placement or aspect (it is then not shown). */
export function resolveBasis(ref: BasisRef, ctx: BasisContext): ResolvedBasis | null {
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

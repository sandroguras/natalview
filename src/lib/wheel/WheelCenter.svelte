<script module lang="ts">
	export const designs = ['compass', 'orbits', 'rosette'] as const;
	export type Design = typeof designs[number];
</script>

<script lang="ts">
	import { blend, flight, pairMarks, phase, spoke, type Destination } from './build';
	import type { BodyId } from '$lib/astro/types';

	let { design, angle, t, houses, destinations }: {
		design: Design; angle: number; t: number; houses: number[];
		destinations: (Destination & { id: BodyId })[];
	} = $props();

	const bodies: BodyId[] = ['sun', 'mercury', 'saturn', 'moon'];
	const stars = [12, 63, 147, 206, 279, 323];
	const outer = $derived(destinations.length ? pairMarks(
		[...stars, ...stars.map(a => a + 24)].map(a => a + angle),
		destinations.filter(d => design !== 'orbits' || !bodies.includes(d.id))
	) : []);
	const open = $derived(phase(t, 0, 1800));
</script>

<g aria-hidden="true" pointer-events="none" transform="translate(500 500)" fill="none" stroke="var(--metal)" stroke-width="2">
	{#if open < 1}
		<g opacity={1 - open} stroke-width="1.5">
			<circle r={blend(334, 418, open)} opacity=".26" stroke-dasharray="2 7" />
			<circle r={blend(297, 246, open)} opacity=".22" />
			<circle r="449" stroke-width="60" opacity=".055" />
		</g>
	{/if}
	{#each stars as a, i}
		{@const star = flight(t, angle + a, 334, outer[i])}
		{@const dot = flight(t, angle + a + 24, 297, outer[i + stars.length])}
		<g fill="var(--metal)" stroke="none">
			<path transform="rotate({star.angle}) translate(0 {-star.radius}) scale({1 - star.p * 0.6})" opacity={star.opacity}
				d="M0-17Q2-2 12 0Q2 2 0 17Q-2 2-12 0Q-2-2 0-17" />
			<circle transform="rotate({dot.angle})" cy={-dot.radius} r={blend(i % 2 ? 5 : 8, 4, dot.p)} opacity={dot.opacity} />
			<circle transform="rotate({angle + a - 11})" cy={-368 - open * 50} r="2.5" opacity={1 - open} />
		</g>
	{/each}

	{#if design === 'orbits'}
		{#each [0, 78, 126, 172] as radius, i}
			{@const target = destinations.find(d => d.id === bodies[i])}
			{@const body = flight(t, i ? [0, 35, 227, 112][i] + angle * (4 - i) : (target?.angle ?? 24) - 24, radius, target)}
			{#if open < 1}
				<circle r={blend(radius || 41, [206, 246, 398, 418][i], open)} opacity={(i ? .55 : .35) * (1 - open)} />
			{/if}
			<g transform="rotate({body.angle}) translate(0 {-body.radius})" opacity={body.opacity}>
				<circle r={blend([31, 7, 14, 10][i], 4, body.p)} fill={i === 2 ? 'var(--bg)' : 'var(--metal)'} stroke-width={i ? 3 : 2} />
				{#if i === 2}<ellipse rx="25" ry="5" transform="rotate(-30) scale({1 - body.p})" />{/if}
			</g>
		{/each}
	{:else if t < 2600}
		{@const compass = design === 'compass'}
		{@const count = compass ? 8 : 12}
		{#if compass}<circle r={blend(119, 206, open)} opacity={.32 * (1 - open)} />{/if}
		{#each Array(count) as _, i}
			{@const arm = spoke(t, compass ? 0 : -angle, i, count, houses)}
			{@const q = 1 - arm.p}
			<g transform="rotate({arm.angle})" opacity={arm.opacity}>
				{#if compass}
					{@const scale = i % 2 ? .65 : 1}
					{@const tip = blend(172 * scale, 246, arm.p)}
					{@const base = blend(23 * scale, 246, arm.p)}
					{@const shoulder = blend(41 * scale, 246, arm.p)}
					<path d="M0 {-tip} L{17*q} {-shoulder} L0 {-base} L{-17*q} {-shoulder}Z" />
					<path d="M0 {-tip} L{17*q} {-shoulder} L0 {-base}Z" fill="var(--metal)" />
					<circle cy={-119 - arm.p * 87} r={3*q} transform="rotate(22.5)" fill="var(--metal)" />
				{:else}
					{@const tip = blend(177, 246, arm.p)}
					{@const base = blend(21, 246, arm.p)}
					{@const a = blend(78, 246, arm.p)}
					{@const b = blend(145, 246, arm.p)}
					<path d="M0 {-base} C{-96*q} {-a} {-54*q} {-b} 0 {-tip} C{54*q} {-b} {96*q} {-a} 0 {-base}Z" opacity=".8" />
					<circle cy={-tip} r="4" fill="var(--metal)" />
				{/if}
			</g>
		{/each}
		<circle r={(compass ? 9 : 10) * (1 - open)} fill="var(--metal)" opacity={1-open} />
	{/if}
</g>

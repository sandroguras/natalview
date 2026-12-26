<script lang="ts">
	import { blend, phase } from './build';
	import { drive, driveDegrees } from './orbitFlight';
	let { t }: { t: number } = $props();
	const turn = $derived(driveDegrees * drive(t) + 75 * phase(t, 520, 2400));
	const open = $derived(phase(t, 500, 2350));
	const engage = $derived(phase(t, 0, 350));
	const release = $derived(phase(t, 2000, 950));
	// Two openwork wheels expand to the exact radii of the house and aspect circles.
	const inner = $derived(blend(72, 206, open));
	const outer = $derived(blend(96, 246, open));
</script>

<g transform="translate(500 500)" fill="none" stroke="var(--metal)" opacity={engage} aria-hidden="true">
	{#each [inner, outer] as r, i (i)}
		{@const count = i ? 60 : 48}
		{@const pitch = (2 * Math.PI * r) / count}
		<g transform="rotate({i ? -turn * 0.8 : turn})">
			<circle {r} stroke-width={blend(3, 1, release)} />
			<g opacity={1 - release}>
				<circle r={r - 6} stroke-width="1.3" />
				<circle
					r={r + 4}
					stroke-width="8"
					stroke-dasharray="{(pitch * 0.46 * (r + 4)) / r} {(pitch * 0.54 * (r + 4)) / r}"
				/>
				{#each Array(12) as _, k (k)}
					<g transform="rotate({k * 30})">
						<circle cy={-r + 3} r="2.6" fill="var(--bg)" stroke-width="1.4" />
						{#if i === 0 && k % 2 === 0}
							<path d="M-3 -57 L-1 {-r + 6} H1 L3 -57Z" fill="var(--metal)" opacity=".56" />
						{/if}
					</g>
				{/each}
			</g>
		</g>
	{/each}
</g>

<script module lang="ts">
	export const designs = ['compass', 'orbits', 'rosette'] as const;
	export type Design = typeof designs[number];
</script>

<script lang="ts">
	let { design, angle }: { design: Design; angle: number } = $props();
</script>

<g aria-hidden="true" transform="translate(500 500)" fill="none" stroke="var(--metal)" stroke-width="2">
	{#if design === 'compass'}
		<circle r="119" opacity=".32" />
		{#each Array(8) as _, i}
			<g transform="rotate({i * 45})">
				<path d="M0-172 L17-41 L0-23 L-17-41Z" transform="scale(1 {i % 2 ? 0.65 : 1})" />
				<path d="M0-172 L17-41 L0-23Z" transform="scale(1 {i % 2 ? 0.65 : 1})" fill="var(--metal)" />
				<circle cy="-119" r="3" transform="rotate(22.5)" fill="var(--metal)" />
			</g>
		{/each}
		<circle r="9" fill="var(--metal)" />
	{:else if design === 'orbits'}
		<circle r="31" fill="var(--metal)" />
		<circle r="41" opacity=".35" />
		{#each [78, 126, 172] as radius, i}
			<g transform="rotate({[35, 227, 112][i] + angle * (3 - i)})">
				<circle r={radius} opacity=".55" />
				<circle cy={-radius} r={[7, 14, 10][i]} fill={i === 1 ? 'var(--bg)' : 'var(--metal)'} stroke-width="3" />
				{#if i === 1}<ellipse cy={-radius} rx="25" ry="5" transform="rotate(-30 0 -126)" />{/if}
			</g>
		{/each}
	{:else}
		<g transform="rotate({-angle})">
			{#each Array(12) as _, i}
				<g transform="rotate({i * 30})">
					<path d="M0-21 C-96-78 -54-145 0-177 C54-145 96-78 0-21Z" opacity=".8" />
					<circle cy="-177" r="4" fill="var(--metal)" />
				</g>
			{/each}
		</g>
		<circle r="10" fill="var(--metal)" />
	{/if}
</g>

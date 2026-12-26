<script lang="ts">
	const uid = $props.id();
	const brass = uid + '-brass';
	const sun = uid + '-sun';
	const halo = uid + '-halo';
	const enamel = uid + '-enamel';
	const bands = [
		{ angle: -32, height: 94, width: 11 },
		{ angle: 15, height: 61, width: 6 }
	];
	const stars = Array.from({ length: 175 }, (_, i) => {
		const a = i * 2.39996;
		const r = Math.sqrt((i + 1) / 175) * 392;
		return { x: Math.cos(a) * r, y: Math.sin(a) * r };
	});
</script>

<g aria-hidden="true" pointer-events="none" transform="translate(500 500)">
	<defs>
		<linearGradient id={brass} x2="85%" y2="55%">
			{#each ['#75451f', '#f2c279', '#fff1ba', '#c18542', '#805328', '#e6ae60', '#fff3c4', '#a56e33', '#633915', '#f7c67b'] as color, i (i)}
				<stop offset={i / 9} stop-color={color} />
			{/each}
		</linearGradient>
		<radialGradient id={sun} cx=".3" cy=".24" r=".8">
			<stop stop-color="#fffde2" /><stop offset=".26" stop-color="#ffe6a2" /><stop
				offset=".62"
				stop-color="#efad43"
			/><stop offset=".91" stop-color="#a35518" /><stop offset="1" stop-color="#ffcc70" />
		</radialGradient>
		<radialGradient id={enamel} cx=".36" cy=".27" r=".75">
			<stop stop-color="#445979" /><stop offset=".6" stop-color="#182841" /><stop
				offset=".94"
				stop-color="#080f20"
			/><stop offset="1" stop-color="#374059" />
		</radialGradient>
		<radialGradient id={halo}>
			<stop stop-color="#ffb632" stop-opacity=".72" /><stop offset="1" stop-color="#ffad3e" stop-opacity="0" />
		</radialGradient>
	</defs>
	<circle r="495" fill="var(--bg)" stroke="url(#{brass})" stroke-width="8" />
	<circle r="483" fill="none" stroke="url(#{brass})" stroke-width="4" />
	<circle r="416" fill="none" stroke="url(#{brass})" stroke-width="6" />
	<circle r="393" fill="url(#{enamel})" stroke="url(#{brass})" stroke-width="6" />
	{#each stars as star, i (i)}
		<circle cx={star.x} cy={star.y} r={i % 6 === 0 ? 2.2 : 1.1} fill="#fff4d2" opacity={0.25 + (i % 5) * 0.15} />
	{/each}
	<g fill="none" stroke="url(#{brass})">
		<circle r="356" stroke-dasharray="1 9" stroke-width="6" />
		<circle r="366" stroke-width="1.5" />
		<circle r="307" stroke-width="2" />
		<circle r="298" stroke-width="5" />
		<circle r="285" stroke-dasharray="2 6" stroke-width="7" />
	</g>
	<g class="orbit">
		<path transform="translate(0 -330)" d="M 8 -24 A 25 25 0 1 0 24 8 A 22 22 0 0 1 8 -24Z" fill="url(#{brass})" />
		<circle cy="330" r="13" fill="url(#{sun})" />
	</g>
	{#snippet band(angle: number, height: number, width: number, front: boolean)}
		{@const arc = 'M-299 0A299 ' + height + ' 0 0 ' + (front ? 0 : 1) + ' 299 0'}
		<g transform="rotate({angle})" fill="none">
			<path d={arc} stroke="#100f18" stroke-opacity=".65" stroke-width={width + 4} />
			<path d={arc} stroke="url(#{brass})" stroke-width={width} />
			<path d={arc} stroke="#fff1c8" stroke-opacity=".7" stroke-width="1.6" />
		</g>
	{/snippet}
	<g class="gimbal">
		{#each bands as b (b.angle)}
			{@render band(b.angle, b.height, b.width, false)}
		{/each}
		<circle r="202" fill="url(#{halo})" />
		<g stroke="#ffdc94">
			{#each Array(72) as _, i (i)}
				<path
					transform="rotate({i * 5})"
					d="M0 -77V-{i % 6 === 0 ? 135 : i % 2 === 0 ? 107 : 89}"
					stroke-width={i % 6 === 0 ? 2 : 1}
					opacity=".74"
				/>
			{/each}
		</g>
		<circle r="69" fill="url(#{sun})" stroke="#ffedac" stroke-width="2" />
		{#each bands as b (b.angle)}
			{@render band(b.angle, b.height, b.width, true)}
		{/each}
	</g>
</g>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.gimbal {
			animation: revolve 155s linear infinite reverse;
		}
		.orbit {
			animation: revolve 66s linear infinite;
			animation-delay: -10s;
		}
	}
	@keyframes revolve {
		to {
			transform: rotate(360deg);
		}
	}
</style>

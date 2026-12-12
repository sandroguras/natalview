<script lang="ts">
	import Wheel from '$lib/wheel/Wheel.svelte';
	import { designs } from '$lib/wheel/WheelCenter.svelte';
	import ThemeToggle from '$lib/ui/ThemeToggle.svelte';
</script>

<main>
	<header>
		<h1>Wheel designs</h1>
		<ThemeToggle />
	</header>
	<section>
		{#each designs as design, i}
			<a href="/?wheel={design}" data-sveltekit-reload>
				<Wheel chart={null} t={0} {design} />
				<h2><span>0{i + 1}</span> {design} ↗</h2>
			</a>
		{/each}
	</section>
</main>

<style>
	main { position: relative; width: min(96%, 100rem); margin: auto; padding: 2rem 1rem; }
	header, h2 { display: flex; align-items: center; gap: 1rem; }
	header { justify-content: space-between; margin-bottom: 2rem; }
	h1 { margin: 0; font-size: clamp(1.5rem, 3vw, 3rem); letter-spacing: -0.04em; }
	section { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 1.5rem; }
	a { color: inherit; text-decoration: none; }
	h2 { font: 500 1.25rem var(--sans); text-transform: capitalize; justify-content: center; }
	span { color: var(--metal); font: 400 0.875rem var(--mono); }
	a:hover h2 { color: var(--metal); }
	@media (max-width: 48em) { section { grid-template-columns: minmax(0, 28rem); justify-content: center; } }
</style>

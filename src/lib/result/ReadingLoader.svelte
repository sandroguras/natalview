<script lang="ts">
	import { fade } from 'svelte/transition';
	import Wheel from '$lib/wheel/Wheel.svelte';

	/**
	 * What the reading view shows while the model writes: the home screen's empty wheel, its rings turning like a clock
	 * with the signs kept upright (the wheel's own idle motion; still under reduced motion). The big one comes with
	 * progress lines that change every few seconds and start over after the last, so something keeps moving on a slow connection; the small one sits beside "Writing…".
	 */
	let { size, steps = [] }: { size: 'big' | 'small'; steps?: readonly string[] } = $props();

	let step = $state(0);
	$effect(() => {
		if (size !== 'big' || steps.length < 2) return;
		step = 0;
		const id = setInterval(() => (step = (step + 1) % steps.length), 2600);
		return () => clearInterval(id);
	});
</script>

{#if size === 'big'}
	<div class="loader">
		<div class="wheel big" aria-hidden="true" inert><Wheel chart={null} t={0} /></div>
		{#if steps.length}
			{#key step}<p class="step" in:fade={{ duration: 400 }}>{steps[step]}</p>{/key}
		{/if}
	</div>
{:else}
	<span class="wheel small" aria-hidden="true" inert><Wheel chart={null} t={0} /></span>
{/if}

<style>
	.loader {
		display: grid;
		justify-items: center;
		gap: 1.5rem;
		padding: 2.5rem 0 1rem;
		text-align: center;
	}
	.wheel {
		display: block;
	}
	.wheel.big {
		width: min(15rem, 62vw);
	}
	.wheel.small {
		flex: none;
		width: 1.75rem;
	}
	.step {
		margin: 0;
		min-height: 1.5em;
		color: var(--dim);
		font-size: 0.9375rem;
	}
</style>

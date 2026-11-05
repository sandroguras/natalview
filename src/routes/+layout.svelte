<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { inject } from '@vercel/analytics';
	import { dev } from '$app/environment';
	import { beforeSend } from '$lib/analytics';
	import SkyBackground from '$lib/sky/SkyBackground.svelte';

	let { children } = $props();
	// Background under test: ?bg=stars (stars only), ?bg=off (none); default is the astrolabe sky with planets.
	let sky = $state<'astrolabe' | 'stars' | 'off' | null>(null);

	onMount(() => {
		const bg = new URLSearchParams(location.search).get('bg');
		sky = bg === 'stars' || bg === 'off' ? bg : 'astrolabe';
		if (!dev) inject({ mode: 'production', beforeSend });
	});
</script>

<svelte:head><title>Natal chart</title></svelte:head>

{#if sky && sky !== 'off'}<SkyBackground mode={sky} />{/if}

{@render children()}

<script lang="ts">
	import { onMount } from 'svelte';
	import type { Chart, BodyId } from '$lib/astro/types';
	import { blockStart, blockEnd, upcomingPasses } from './dayWindow';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { skyPasses, type SkyPass } from './skyPasses';
	import DayDashboard from './DayDashboard.svelte';
	let {
		chart,
		moment,
		zone,
		last,
		planet,
		choose,
		select
	}: {
		chart: Chart;
		moment: number;
		zone: string;
		last: number;
		planet: BodyId | null;
		choose: (pass: SkyPass) => void;
		select: (id: BodyId, key?: string) => void;
	} = $props();
	let host: HTMLDivElement;
	let visible = $state(false);
	onMount(() => {
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					visible = true;
					observer.disconnect();
				}
			},
			{ rootMargin: '300px' }
		);
		observer.observe(host);
		return () => observer.disconnect();
	});
	// Cache a rolling year plus one 32-day block. Moving the clock within that block only filters the results.
	const start = $derived(blockStart(moment));
	const end = $derived(blockEnd(start, last));
	const events = $derived.by(() => {
		if (!visible) return [];
		try {
			return skyPasses(chart, start, end);
		} catch {
			return null;
		}
	});
	const passes = $derived(events && upcomingPasses(events, moment, last));
</script>

<div bind:this={host} style="min-height:1px">
	{#if visible && !passes}
		<p role="alert">{i18n.m.errors.calculation}</p>
	{:else if visible && passes}
		<DayDashboard {chart} {moment} {zone} {planet} {passes} {choose} {select} />
	{/if}
</div>

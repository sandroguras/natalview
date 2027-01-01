<script lang="ts">
	import { onMount } from 'svelte';
	import type { Chart, BodyId } from '$lib/astro/types';
	import { skyEclipses } from './skyEclipses';
	import { skyChanges, type SkyChange } from './skyChanges';
	import { type DayTarget, upcomingChanges, blockStart, blockEnd, upcomingPasses } from './dayWindow';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { skyPasses } from './skyPasses';
	import DayDashboard from './DayDashboard.svelte';
	let {
		chart,
		birthDate,
		moment,
		zone,
		first,
		placeZone,
		setMinute,
		focusPlanet,
		last,
		planet,
		choose,
		visit,
		select
	}: {
		chart: Chart;
		birthDate?: string;
		moment: number;
		zone: string;
		first: number;
		placeZone: string;
		focusPlanet: (id: BodyId | null) => void;
		setMinute: (jd: number) => void;
		last: number;
		planet: BodyId | null;
		visit: (change: SkyChange) => void;
		choose: (pass: DayTarget) => void;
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
	function loadEvents<T>(calculate: (chart: Chart, from: number, until: number) => T[]): T[] | null {
		if (!visible) return [];
		try {
			return calculate(chart, start, end);
		} catch {
			return null;
		}
	}
	const events = $derived(loadEvents(skyPasses));
	const transitions = $derived(loadEvents(skyChanges));
	const maxima = $derived(loadEvents(skyEclipses));
	const eclipses = $derived(maxima && upcomingPasses(maxima, moment, last));
	const changes = $derived(transitions && upcomingChanges(transitions, moment, last));
	const passes = $derived(events && upcomingPasses(events, moment, last));
</script>

<div bind:this={host} style="min-height:1px">
	{#if visible && !passes}
		<p role="alert">{i18n.m.errors.calculation}</p>
	{:else if visible && passes}
		<DayDashboard
			{focusPlanet}
			{birthDate}
			{first}
			{last}
			{placeZone}
			{setMinute}
			{chart}
			{moment}
			{zone}
			{planet}
			{passes}
			{changes}
			{eclipses}
			{visit}
			{choose}
			{select}
		/>
	{/if}
</div>

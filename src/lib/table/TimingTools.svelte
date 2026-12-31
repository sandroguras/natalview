<script lang="ts">
	import { TOOL_KEYS } from './timingShortcuts';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { togglePin, TIMING_TOOLS, type TimingTool } from './timingPins';
	let {
		bands,
		tunnel,
		hasFirdaria,
		pins = $bindable(),
		choose,
		current,
		compact = false
	}: {
		bands: boolean;
		tunnel: boolean;
		hasFirdaria: boolean;
		pins: TimingTool[];
		choose: (tool: TimingTool) => void;
		/** One column of icons for the collapsed rail. */
		compact?: boolean;
		current?: TimingTool;
	} = $props();
	const m = $derived(i18n.m);
	const labels = $derived({
		search: m.election.title,
		dashboard: m.dayDashboard.title,
		bands: m.profections.overview,
		tunnel: m.tunnel.title,
		wheel: m.timingFocus.wheel,
		angles: m.angleTracks.title,
		cycle: m.profections.cycle,
		months: m.profections.months,
		firdaria: m.firdaria.title,
		releasing: m.releasing.title
	});
	const icons: Record<TimingTool, string> = {
		dashboard: 'M3 3h8v10H3zM15 3h6v6h-6zM3 17h8v4H3zM15 13h6v8h-6z',
		search: 'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6',
		bands: 'M3 5h12M5 12h16M3 19h10M11 2v20',
		tunnel: 'M2 4h20v16H2zM8 9h8v6H8zM2 4l6 5m8 0 6-5M2 20l6-5m8 0 6 5',
		wheel: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 3v4m0 10v4M3 12h4m10 0h4',
		angles: 'M3 5h18v14H3zM3 12h18M8 5v7m7 0v7',
		cycle: 'M5 5a9 9 0 1 1-2 10M5 2v5h5m2 0v5l3 2',
		months: 'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2',
		firdaria: 'M5 3h14M5 21h14M7 3C7 10 17 14 17 21M17 3C17 10 7 14 7 21',
		releasing: 'M3 5h18v4H3zM6 12h12v3H6zM9 18h6v3H9z'
	};
	const available = $derived(
		TIMING_TOOLS.filter((id) => {
			if (id === 'wheel' || id === 'search') return true;
			if (id === 'tunnel' || id === 'dashboard') return tunnel;
			if (id === 'angles') return bands && tunnel;
			if (id === 'firdaria') return bands && hasFirdaria;
			return bands;
		})
	);
	const shortcuts = $derived(pins.filter((id) => available.includes(id)));
	/** Pinned tools lead and every tool appears once. */
	const ordered = $derived([...shortcuts, ...available.filter((id) => !shortcuts.includes(id))]);
</script>

{#snippet launch(id: TimingTool)}
	<button
		class="launch"
		type="button"
		data-tool={id}
		aria-keyshortcuts={TOOL_KEYS[id]}
		aria-current={current === id ? 'true' : undefined}
		aria-label={compact ? labels[id] : undefined}
		title={labels[id] + ' · ' + TOOL_KEYS[id]}
		onclick={() => choose(id)}
	>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[id]} /></svg>
		{#if !compact}
			<span>{labels[id]}</span>
			<kbd aria-hidden="true">{TOOL_KEYS[id]}</kbd>
		{/if}
	</button>
{/snippet}
{#snippet group(title: string, items: TimingTool[])}
	{#if items.length}
		<h3>{title}</h3>
		{#each items as tool (tool)}
			{@const pinned = pins.includes(tool)}
			<div class="row">
				{@render launch(tool)}
				<button
					type="button"
					class="pin"
					aria-pressed={pinned}
					aria-label="{m.timingTools.pin} · {labels[tool]}"
					title={m.timingTools.pin}
					onclick={() => (pins = togglePin(pins, tool))}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M8 3h8v2l-1 1v5l3 3v1H6v-1l3-3V6L8 5zM12 15v6" />
					</svg>
				</button>
			</div>
		{/each}
	{/if}
{/snippet}

<nav class:compact aria-label={m.timingTools.tools}>
	{#if compact}
		{#each ordered as tool (tool)}{@render launch(tool)}{/each}
	{:else}
		{#if shortcuts.length}
			<h3>{m.timingTools.pinned}</h3>
			{#each shortcuts as tool (tool)}{@render launch(tool)}{/each}
		{/if}
		{@render group(
			m.timingTools.explore,
			available.filter((id) => ['search', 'dashboard', 'bands', 'tunnel', 'wheel', 'angles'].includes(id))
		)}
		{@render group(
			m.timingTools.periods,
			available.filter((id) => ['cycle', 'months', 'firdaria', 'releasing'].includes(id))
		)}
	{/if}
</nav>

<style>
	h3 {
		font: 600 0.875rem var(--sans);
		color: var(--dim);
		margin: 1rem 0.5rem 0.375rem;
	}
	.row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 2.75rem;
		align-items: center;
	}
	button {
		display: flex;
		align-items: center;
		min-height: 2.75rem;
		min-width: 0;
		gap: 0.75rem;
		text-align: start;
		background: transparent;
		border: 1px solid transparent;
		color: var(--ink);
		padding: 0.5rem;
		overflow-wrap: anywhere;
		border-radius: var(--control-radius);
	}
	.launch {
		width: 100%;
		gap: 0.5rem;
	}
	.launch span {
		min-width: 0;
	}
	kbd {
		margin-inline-start: auto;
		color: var(--dim);
		font: 500 0.8125rem var(--mono);
	}
	.launch:is(:hover, :focus-visible, [aria-current='true']) kbd {
		color: var(--metal);
	}
	.pin {
		justify-content: center;
		color: var(--dim);
	}
	svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		stroke: currentColor;
		fill: none;
		stroke-width: 1.6;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.pin svg {
		width: 1rem;
		height: 1rem;
	}
	button[aria-current='true'],
	button:hover,
	button[aria-pressed='true'] {
		background: var(--glow);
		color: var(--metal);
		transform: none;
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: -2px;
	}
	.compact {
		display: grid;
		justify-items: center;
		gap: 0.25rem;
	}
	.compact .launch {
		box-sizing: border-box;
		justify-content: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
	}
</style>

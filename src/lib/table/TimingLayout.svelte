<script lang="ts">
	import { onMount, tick, type Snippet } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import TimingTray from './TimingTray.svelte';
	import TimingRail from './TimingRail.svelte';
	import { changeRails, readRails, type Side } from './timingRails';

	interface Props {
		tools: Snippet;
		settings: Snippet;
		switcher: Snippet;
		children: Snippet;
		switchHeight: number;
	}
	let { tools, settings, switcher, children, switchHeight = $bindable() }: Props = $props();
	const copy = $derived(i18n.m.timingTools);
	let left = $state<TimingTray>();
	let right = $state<TimingTray>();
	let leftRail = $state<TimingRail>();
	let rightRail = $state<TimingRail>();
	let grid = $state<HTMLDivElement>();
	let capacity = $state(0);
	let priority = $state<Side[]>([]);
	onMount(() => {
		priority = readRails();
	});
	const sides = $derived(priority.slice(0, capacity));
	const showLeft = $derived(sides.includes('left'));
	const showRight = $derived(sides.includes('right'));
	export function close() {
		left?.close();
		right?.close();
	}
	async function toggle(side: Side) {
		const pin = !sides.includes(side);
		close();
		priority = changeRails(priority, side, pin);
		await tick();
		if (pin) {
			grid?.scrollIntoView({ block: 'start', behavior: 'instant' });
			(side === 'left' ? leftRail : rightRail)?.focus();
		} else (side === 'left' ? left : right)?.focus();
	}

	// A resize can replace the panel that currently owns keyboard focus.
	$effect.pre(() => {
		const active = document.activeElement;
		for (const side of ['left', 'right'] as const) {
			const shown = sides.includes(side);
			const tray = side === 'left' ? left : right;
			if (shown) tray?.close();
			if (!shown && active?.closest('.rail[data-side="' + side + '"]')) {
				void tick().then(() => tray?.focus());
			}
		}
	});
</script>

<div class="instruments" bind:offsetHeight={switchHeight}>
	<span class="capacity" aria-hidden="true" bind:offsetWidth={capacity}></span>
	<TimingTray
		bind:this={left}
		side="left"
		title={copy.tools}
		docked={showLeft}
		canPin={capacity > 0}
		toggle={() => toggle('left')}
		children={tools}
	/>
	<div class="switcher">{@render switcher()}</div>
	<TimingTray
		bind:this={right}
		side="right"
		title={copy.settings}
		docked={showRight}
		canPin={capacity > 0}
		toggle={() => toggle('right')}
		children={settings}
	/>
</div>
<div class="layout" class:left={showLeft} class:right={showRight} bind:this={grid}>
	{#if showLeft}
		<TimingRail bind:this={leftRail} side="left" title={copy.tools} unpin={() => toggle('left')} children={tools} />
	{/if}
	<div class="center">{@render children()}</div>
	{#if showRight}
		<TimingRail
			bind:this={rightRail}
			side="right"
			title={copy.settings}
			unpin={() => toggle('right')}
			children={settings}
		/>
	{/if}
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: var(--left, 0px) minmax(0, 1fr) var(--right, 0px);
		scroll-margin-top: calc(var(--bar) + var(--switch));
	}
	.left {
		--left: 18rem;
	}
	.right {
		--right: 18rem;
	}
	.center {
		grid-column: 2;
		grid-row: 1;
		min-width: 0;
		container-type: inline-size;
	}
	.left .center {
		margin-left: 0.75rem;
	}
	.right .center {
		margin-right: 0.75rem;
	}
	.instruments {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.375rem;
		position: relative;
		z-index: 2;
		padding-block: 0.25rem;
		background: var(--panel);
		scroll-margin-top: var(--bar);
	}
	/* Measure the actual workspace in rem, including browser zoom and user font size.
    Reserve 52rem for the plots and 18.75rem per panel including its gutter. */
	.capacity {
		position: absolute;
		width: 0;
		height: 0;
		visibility: hidden;
	}
	@media (min-height: 40em) {
		.instruments {
			position: sticky;
			top: var(--bar);
		}
		@container (min-width:70.75rem) {
			.capacity {
				width: 1px;
			}
		}
		@container (min-width:89.5rem) {
			.capacity {
				width: 2px;
			}
		}
	}
	@container (max-width:19rem) {
		.instruments {
			margin-inline: -1rem;
			gap: 0;
		}
	}
</style>

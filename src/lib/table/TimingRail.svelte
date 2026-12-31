<script lang="ts">
	import { toolKeydown } from './timingShortcuts';
	import type { Snippet } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';

	/** A panel pinned beside the timing workspace. The parent grid gives it an 18rem column, or 4.5rem when compact, and the
	    measured --bar, --switch and --dock. The children draw their own icon-only content when compact. */
	interface Props {
		side: 'left' | 'right';
		title: string;
		compact: boolean;
		onCompact: () => void;
		unpin: () => void;
		children: Snippet;
	}
	let { side, title, compact, onCompact, unpin, children }: Props = $props();

	const id = $props.id();
	const compactLabel = $derived(compact ? i18n.m.timingTools.showLabels : i18n.m.timingTools.iconsOnly);
	/** Collapsing points to the rail's own edge of the screen, expanding points to the charts. */
	const pointsLeft = $derived((side === 'left') !== compact);
	let button = $state<HTMLButtonElement>();

	/** Moves focus to the unpin button without scrolling the page. */
	export function focus(): void {
		button?.focus({ preventScroll: true });
	}

	function onkeydown(e: KeyboardEvent) {
		if (side === 'left') toolKeydown(e);
		if (e.key !== 'Escape' || e.defaultPrevented) return;
		e.preventDefault();
		unpin();
	}
</script>

<!-- The rail only catches Escape from the controls inside it. The unpin button does the same for a pointer. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<aside class="rail" data-side={side} data-compact={compact} aria-labelledby="{id}-title" {onkeydown}>
	<header class="head">
		<!-- Hidden from view when compact, but still names the panel. -->
		<h2 class="title" id="{id}-title">{title}</h2>
		<div class="actions">
			<!-- One button for both states, so it keeps the keyboard focus when the rail changes. -->
			<button
				type="button"
				class="compact-toggle"
				aria-label={compactLabel}
				title={compactLabel}
				onclick={onCompact}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d={pointsLeft ? 'M12 6l-6 6 6 6M18 6l-6 6 6 6' : 'M6 6l6 6-6 6M12 6l6 6-6 6'} />
				</svg>
			</button>
			<button
				type="button"
				class="unpin"
				bind:this={button}
				aria-label={i18n.m.timingTools.unpinPanel}
				title={i18n.m.timingTools.unpinPanel}
				onclick={unpin}
			>
				<!-- The pin from TimingTools, crossed out. -->
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M8 3h8v2l-1 1v5l3 3v1H6v-1l3-3V6L8 5zM12 15v6M4 4l16 16" />
				</svg>
			</button>
		</div>
	</header>
	<div class="body">{@render children()}</div>
</aside>

<style>
	.rail {
		display: flex;
		flex-direction: column;
		grid-row: 1;
		grid-column: 1;
		align-self: start;
		box-sizing: border-box;
		min-width: 0;
		overflow: hidden;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		font: 400 0.9375rem/1.5 var(--sans);
		text-align: start;
	}
	.rail[data-side='right'] {
		grid-column: 3;
	}
	.head {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.5rem 0.5rem 0.5rem 0.75rem;
		border-bottom: 1px solid var(--line);
	}
	.title {
		min-width: 0;
		margin: 0;
		font: 500 1.25rem/1.2 var(--serif);
		overflow-wrap: anywhere;
	}
	.actions {
		display: flex;
		flex: none;
		gap: 0.25rem;
	}
	.compact-toggle,
	.unpin {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		color: var(--dim);
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
	}
	.compact-toggle:hover,
	.unpin:hover {
		color: var(--metal);
		border-color: var(--metal);
		transform: none;
	}
	.compact-toggle:focus-visible,
	.unpin:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.compact-toggle svg,
	.unpin svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	/* Its own container, as in TimingTray. Of 288px, borders take 2px and padding 24px. That leaves 262px, so the settings'
	   244px planet row still fits beside a scrollbar of up to 18px. */
	.body {
		container-type: inline-size;
		flex: 1 1 auto;
		min-height: 0;
		overflow-y: auto;
		scrollbar-width: thin;
		padding: 0.75rem;
	}
	.rail[data-compact='true'] .head {
		position: relative;
		justify-content: center;
		padding: 0.5rem 0;
	}
	.rail[data-compact='true'] .title {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.rail[data-compact='true'] .actions {
		flex-direction: column;
	}
	/* Of 72px, borders take 2px and padding 8px. That leaves 62px, or 50px beside a thin scrollbar of up to 12px. */
	.rail[data-compact='true'] .body {
		padding: 0.5rem 0.25rem;
	}
	/* Sticks on the same screens as the toolbar and the switcher above it. */
	@media (min-height: 40em) {
		.rail {
			position: sticky;
			top: calc(var(--bar) + var(--switch));
			max-height: calc(100svh - var(--bar) - var(--switch) - var(--dock) - 0.75rem);
		}
	}
</style>

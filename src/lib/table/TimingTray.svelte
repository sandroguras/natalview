<script lang="ts">
	import { toolKeydown } from './timingShortcuts';
	import type { Snippet } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';

	/** A button that opens its contents in a modal panel on one edge of the screen. The contents stay mounted while closed. */
	interface Props {
		side: 'left' | 'right';
		title: string;
		children: Snippet;
		docked: boolean;
		canPin: boolean;
		toggle: () => void;
	}
	let { side, title, children, docked, canPin, toggle }: Props = $props();

	const id = $props.id();
	let trigger = $state<HTMLButtonElement>();
	let dialog = $state<HTMLDialogElement>();
	/** The press began on the backdrop. A slider dragged out of the panel and released there must not close it. */
	let pressedOutside = false;

	export function focus() {
		trigger?.focus({ preventScroll: true });
	}
	function show() {
		if (docked) {
			toggle();
			return;
		}
		if (!dialog || dialog.open) return;
		// Safari does not focus a clicked button, and the dialog returns focus to whatever had it before opening.
		trigger?.focus({ preventScroll: true });
		pressedOutside = false;
		dialog.showModal();
	}

	/** Closes the panel and returns focus to its button. Does nothing when already closed. */
	export function close(): void {
		if (dialog?.open) dialog.close();
	}
</script>

<button
	type="button"
	class="trigger"
	bind:this={trigger}
	aria-label={docked ? title + ' · ' + i18n.m.timingTools.unpinPanel : title}
	aria-haspopup={docked ? undefined : 'dialog'}
	class:docked
	aria-pressed={docked ? true : undefined}
	{title}
	onclick={show}
>
	<svg viewBox="0 0 20 20" aria-hidden="true">
		{#if side === 'left'}
			<path d="M7 5h10.5M7 10h10.5M7 15h10.5M2.5 5h1M2.5 10h1M2.5 15h1" />
		{:else}
			<path d="M2.5 5h8M14.5 5h3M2.5 10h2M8.5 10h9M2.5 15h7M13.5 15h4" />
			<circle cx="12.5" cy="5" r="2" />
			<circle cx="6.5" cy="10" r="2" />
			<circle cx="11.5" cy="15" r="2" />
		{/if}
	</svg>
	<span class="label">{title}</span>
</button>

<!-- The panel fills the dialog, so an event on the dialog itself comes from the backdrop. -->
<dialog
	bind:this={dialog}
	class="tray"
	onkeydown={side === 'left' ? toolKeydown : undefined}
	class:right={side === 'right'}
	aria-labelledby="{id}-title"
	onpointerdown={(e) => (pressedOutside = e.target === e.currentTarget)}
	onclick={(e) => {
		if (pressedOutside && e.target === e.currentTarget) close();
	}}
>
	<div class="panel">
		<header class="head">
			<h2 class="title" id="{id}-title">{title}</h2>
			{#if canPin}
				<button
					type="button"
					class="dismiss pin-panel"
					aria-label={i18n.m.timingTools.pinPanel}
					title={i18n.m.timingTools.pinPanel}
					onclick={toggle}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M8 3h8v2l-1 1v5l3 3v1H6v-1l3-3V6L8 5zM12 15v6" />
					</svg>
				</button>
			{/if}
			<button type="button" class="dismiss" aria-label={i18n.m.reading.close} onclick={close}>
				<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
			</button>
		</header>
		<div class="body">
			{#if !docked}{@render children()}{/if}
		</div>
	</div>
</dialog>

<style>
	.trigger,
	.dismiss {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		min-width: 2.75rem;
		min-height: 2.75rem;
		box-sizing: border-box;
		padding: 0;
		color: var(--dim);
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
	}
	.trigger {
		gap: 0.5rem;
		padding-inline: 0.75rem;
		font: 500 0.875rem/1.2 var(--sans);
	}
	.trigger.docked,
	.trigger:hover,
	.dismiss:hover {
		color: var(--metal);
		border-color: var(--metal);
		transform: none;
	}
	.trigger:focus-visible,
	.dismiss:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.trigger svg,
	.dismiss svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.label {
		max-width: 12rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	/* No display here: it would override the browser's rule that hides a closed dialog. */
	.tray {
		--slide-from: -100%;
		position: fixed;
		inset: 0 auto 0 0;
		width: min(20rem, calc(100% - 3rem));
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		overflow: hidden;
		color: var(--ink);
		background: transparent;
		border: 0;
		font: 400 0.9375rem/1.5 var(--sans);
		text-align: start;
	}
	.tray.right {
		--slide-from: 100%;
		inset: 0 0 0 auto;
	}
	.tray::backdrop {
		background: color-mix(in srgb, var(--bg) 72%, transparent);
	}
	.panel {
		display: flex;
		flex-direction: column;
		height: 100%;
		box-sizing: border-box;
		padding-top: env(safe-area-inset-top, 0);
		padding-left: env(safe-area-inset-left, 0);
		background: var(--panel);
		border-right: 1px solid var(--line);
	}
	.right .panel {
		padding-right: env(safe-area-inset-right, 0);
		padding-left: 0;
		border-right: 0;
		border-left: 1px solid var(--line);
	}
	.head {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.5rem 0.5rem 0.5rem 1rem;
		border-bottom: 1px solid var(--line);
	}
	.title {
		flex: 1;
		min-width: 0;
		margin: 0;
		font: 500 1.25rem/1.2 var(--serif);
		overflow-wrap: anywhere;
	}
	/* Its own container: what is inside follows the panel's width, not the workspace's. */
	.body {
		container-type: inline-size;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 1rem 1rem calc(1rem + env(safe-area-inset-bottom, 0px));
	}
	@media (max-width: 59.99em) {
		.trigger {
			padding: 0;
		}
		.label {
			display: none;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.panel {
			animation: slide-in 0.24s cubic-bezier(0.2, 0.7, 0.2, 1);
		}
	}
	@keyframes slide-in {
		from {
			transform: translateX(var(--slide-from));
		}
	}
</style>

<script lang="ts">
	import { LAYERS, type Layer } from './wheelLayers';

	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';

	/** Switches for the optional rings around the aspect wheel. The parent owns both values. */
	interface Props {
		/** The chosen rings. They stay chosen while the aspect wheel is off, so turning it on brings them back. */
		layers: Layer[];
		/** Whether the aspect wheel is on. Without it no ring is drawn, so every switch shows as off. */
		connections: boolean;
		/** Runs after a ring is switched on. */
		onActivate?: () => void;
		/** Behind a button that opens the switches. */
		collapsible?: boolean;
	}
	let { layers = $bindable(), connections = $bindable(), onActivate, collapsible = false }: Props = $props();

	const ACCENTS: Record<Layer, string> = {
		gates: 'var(--metal)',
		numerology: 'var(--air)',
		chinese: 'var(--fire)',
		hebrew: 'var(--water)',
		vedic: 'var(--earth)',
		tarot: 'var(--metal2)'
	};

	const id = $props.id();
	const m = $derived(i18n.m);
	const number = $derived(new Intl.NumberFormat(LOCALE_INFO[i18n.locale].intl));
	let open = $state(false);
	/** Rings are chosen, but the aspect wheel that carries them is off. */
	const paused = $derived(!connections && layers.length > 0);
	const status = $derived(
		paused ? m.patterns.off : layers.length ? `${number.format(layers.length)}/${number.format(LAYERS.length)}` : ''
	);

	function toggle(layer: Layer, on: boolean) {
		layers = LAYERS.filter((value) => (value === layer ? on : layers.includes(value)));
		if (!on) return;
		connections = true;
		onActivate?.();
	}
</script>

{#snippet switches()}
	<div class="switches">
		{#each LAYERS as layer (layer)}
			<label style:--accent={ACCENTS[layer]} class:chosen={layers.includes(layer)}>
				<span class="ring" aria-hidden="true"></span>
				<span class="name">{m.wheelLayers[layer]}</span>
				<input
					type="checkbox"
					role="switch"
					bind:checked={() => connections && layers.includes(layer), (on) => toggle(layer, on)}
				/>
			</label>
		{/each}
	</div>
	<!-- aria-disabled, not disabled: clearing the last ring must not drop the keyboard focus. -->
	<button
		type="button"
		class="reset"
		aria-disabled={layers.length === 0}
		onclick={() => {
			if (layers.length) layers = [];
		}}
	>
		{m.wheelLayers.reset}
	</button>
{/snippet}

<div class="layers" class:paused role="group" aria-labelledby="{id}-title">
	{#if collapsible}
		<!-- Not a details element: the workspace moves its panes when a closed one is inside the wheel pane. -->
		<button
			type="button"
			class="disclosure"
			aria-expanded={open}
			aria-controls={open ? `${id}-switches` : undefined}
			onclick={() => (open = !open)}
		>
			<span id="{id}-title" class="name">{m.wheelLayers.title}</span>
			{#if status}<span class="status">{status}</span>{/if}
			<span class="chevron" class:open aria-hidden="true"><TimelineChevron to="later" /></span>
		</button>
		{#if open}
			<div id="{id}-switches" class="region">{@render switches()}</div>
		{/if}
	{:else}
		<div class="heading">
			<h4 id="{id}-title">{m.wheelLayers.title}</h4>
			{#if status}<span class="status">{status}</span>{/if}
		</div>
		{@render switches()}
	{/if}
</div>

<style>
	.layers {
		min-width: 0;
		margin-top: 0.5rem;
		overflow-wrap: anywhere;
	}
	.heading {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.125rem 0.5rem;
		margin: 0.875rem 0 0.375rem;
	}
	h4 {
		margin: 0;
		color: var(--dim);
		font: 500 0.875rem/1.3 var(--sans);
	}
	.status {
		color: var(--metal);
		font: 500 0.8125rem/1.3 var(--sans);
		font-variant-numeric: tabular-nums;
	}
	.paused .status {
		color: var(--dim);
	}
	/* One column in the settings tray, two or three beside a wide wheel. */
	.switches {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
		gap: 0.375rem;
	}
	label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
		min-height: 2.75rem;
		box-sizing: border-box;
		padding: 0.25rem 0.625rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		font: 500 0.875rem/1.25 var(--sans);
		cursor: pointer;
	}
	label:hover,
	label:has(input:checked) {
		border-color: var(--accent);
	}
	label:has(input:checked) {
		background: var(--glow);
	}
	label:has(input:focus-visible) {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.name {
		flex: 1;
		min-width: 0;
		text-align: start;
	}
	/* A small wheel ring in the layer's color. It is heavier once the layer is chosen, also while the wheel is off. */
	.ring {
		flex: none;
		width: 0.875rem;
		height: 0.875rem;
		box-sizing: border-box;
		border: 1.5px solid var(--accent);
		border-radius: 50%;
	}
	.chosen .ring {
		border-width: 0.25rem;
	}
	.paused .ring {
		opacity: 0.6;
	}
	input {
		appearance: none;
		display: grid;
		flex: none;
		align-items: center;
		justify-content: start;
		width: 2.25rem;
		height: 1.25rem;
		box-sizing: border-box;
		margin: 0;
		padding: 0.125rem;
		background: transparent;
		border: 1px solid var(--faint);
		border-radius: var(--chip-radius);
		cursor: pointer;
	}
	input::before {
		content: '';
		width: 0.875rem;
		height: 0.875rem;
		background: var(--faint);
		border-radius: 50%;
	}
	input:checked {
		justify-content: end;
		background: var(--accent);
		border-color: var(--accent);
	}
	input:checked::before {
		background: var(--bg);
	}
	/* The label carries the focus ring. */
	input:focus-visible {
		outline: none;
	}
	@media (forced-colors: active) {
		input {
			appearance: auto;
		}
		input::before {
			content: none;
		}
	}
	button {
		min-width: 2.75rem;
		max-width: 100%;
		min-height: 2.75rem;
		padding: 0.25rem 0.625rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
		font: 500 0.875rem/1.25 var(--sans);
	}
	button:hover {
		color: var(--metal);
		border-color: var(--metal);
		transform: none;
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.reset {
		width: 100%;
		margin-top: 0.375rem;
	}
	.reset[aria-disabled='true'] {
		color: var(--faint);
		background: transparent;
		border-color: var(--line);
		cursor: default;
	}
	.disclosure {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
	}
	.chevron {
		flex: none;
		color: var(--metal);
		transform: rotate(90deg);
	}
	.chevron.open {
		transform: rotate(-90deg);
	}
	.region {
		margin-top: 0.375rem;
	}
</style>

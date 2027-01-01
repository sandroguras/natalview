<script lang="ts">
	import { tick } from 'svelte';
	import { LAYERS, type Layer } from './wheelLayers';
	import { moveLayer, toggleLayer } from './wheelPreferences';

	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import TimelineChevron from '$lib/transits/TimelineChevron.svelte';

	/** Switches for the optional rings around the aspect wheel. The parent owns both values. */
	interface Props {
		/**
		 * The chosen rings, innermost first. They stay chosen while the aspect wheel is off, so turning it on brings them
		 * back.
		 */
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

	/** Spoken after a move: the ring's name and its new place, counted from the centre. */
	let moved = $state('');

	function toggle(layer: Layer, on: boolean) {
		layers = toggleLayer(layers, layer, on);
		moved = '';
		if (!on) return;
		connections = true;
		onActivate?.();
	}

	async function move(layer: Layer, step: -1 | 1, button: HTMLButtonElement) {
		const next = moveLayer(layers, layer, step);
		const place = next.indexOf(layer);
		if (place === layers.indexOf(layer)) return;
		layers = next;
		moved = `${m.wheelLayers[layer]}: ${number.format(place + 1)}/${number.format(next.length)}`;
		// The row moves in the page, which can drop the focus from the button inside it.
		await tick();
		button.focus();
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
	{#if connections && layers.length > 1}
		<div class="order">
			<p id="{id}-order">{m.wheelView.order}</p>
			<!-- The role keeps the list a list in Safari, which drops it with the markers. -->
			<ol role="list" aria-labelledby="{id}-order">
				{#each layers as layer, i (layer)}
					<li style:--accent={ACCENTS[layer]}>
						<span class="place" aria-hidden="true">{number.format(i + 1)}</span>
						<span class="name">{m.wheelLayers[layer]}</span>
						<!-- aria-disabled at the ends, so that a ring arriving there keeps the focus. -->
						<span class="moves">
							<button
								type="button"
								class="move"
								aria-label="{m.wheelLayers[layer]}: {m.wheelView.inward}"
								title={m.wheelView.inward}
								aria-disabled={i === 0}
								onclick={(event) => move(layer, -1, event.currentTarget)}
							>
								<span class="up"><TimelineChevron to="later" /></span>
							</button>
							<button
								type="button"
								class="move"
								aria-label="{m.wheelLayers[layer]}: {m.wheelView.outward}"
								title={m.wheelView.outward}
								aria-disabled={i === layers.length - 1}
								onclick={(event) => move(layer, 1, event.currentTarget)}
							>
								<span class="down"><TimelineChevron to="later" /></span>
							</button>
						</span>
					</li>
				{/each}
			</ol>
			<p class="spoken" role="status">{moved}</p>
		</div>
	{/if}
	<!-- aria-disabled, not disabled: clearing the last ring must not drop the keyboard focus. -->
	<button
		type="button"
		class="reset"
		aria-disabled={layers.length === 0}
		onclick={() => {
			if (layers.length) layers = [];
			moved = '';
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
	.order {
		position: relative;
		margin-top: 0.75rem;
	}
	.order p {
		margin: 0 0 0.375rem;
		color: var(--dim);
		font: 500 0.8125rem/1.3 var(--sans);
	}
	ol {
		display: grid;
		gap: 0.375rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* The buttons go under a long name when the row has no room for both. */
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
		min-width: 0;
		box-sizing: border-box;
		margin: 0;
		padding: 0.25rem 0.25rem 0.25rem 0.625rem;
		color: var(--ink);
		border: 1px solid var(--line);
		border-inline-start: 3px solid var(--accent);
		border-radius: var(--control-radius);
		font: 500 0.875rem/1.25 var(--sans);
	}
	li .name {
		flex: 1 1 7rem;
		hyphens: auto;
	}
	.place {
		flex: none;
		min-width: 1ch;
		color: var(--dim);
		font-variant-numeric: tabular-nums;
	}
	.moves {
		display: flex;
		flex: none;
		gap: 0.25rem;
		margin-inline-start: auto;
	}
	.move {
		display: grid;
		place-items: center;
		width: 2.75rem;
		padding: 0;
	}
	.up {
		transform: rotate(-90deg);
	}
	.down {
		transform: rotate(90deg);
	}
	.order .spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.reset {
		width: 100%;
		margin-top: 0.375rem;
	}
	.move[aria-disabled='true'],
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

<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { APPEARANCES, type WheelAppearance } from './wheelAppearance';

	/** The look of the timing wheels. The parent owns the value and saves it. */
	let { appearance = $bindable() }: { appearance: WheelAppearance } = $props();

	const id = $props.id();
	const m = $derived(i18n.m);
</script>

<div class="appearance" role="group" aria-labelledby="{id}-title">
	<span id="{id}-title" class="title">{m.wheelView.appearance}</span>
	<div class="options">
		{#each APPEARANCES as value (value)}
			<button type="button" aria-pressed={appearance === value} onclick={() => (appearance = value)}>
				{m.wheelView[value]}
			</button>
		{/each}
	</div>
</div>

<style>
	.appearance {
		min-width: 0;
		margin-top: 0.875rem;
		overflow-wrap: anywhere;
	}
	.title {
		display: block;
		margin-bottom: 0.375rem;
		color: var(--dim);
		font: 500 0.875rem/1.3 var(--sans);
	}
	/* Buttons share a row while their names fit and wrap when a translation is longer. */
	.options {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}
	button {
		flex: 1 1 auto;
		box-sizing: border-box;
		min-width: 2.75rem;
		max-width: 100%;
		min-height: 2.75rem;
		padding: 0.25rem 0.625rem;
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--line);
		font: 500 0.875rem/1.25 var(--sans);
	}
	button[aria-pressed='true'],
	button:hover {
		color: var(--metal);
		background: var(--glow);
		border-color: var(--metal);
	}
	button:hover {
		transform: none;
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
</style>

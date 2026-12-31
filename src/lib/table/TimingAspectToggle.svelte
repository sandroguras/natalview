<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { AdvancedSettings } from '$lib/astro/types';
	import { timingLimits } from './timingContacts';
	import { formatOrb } from '$lib/astro/format';
	import { ASPECT_GLYPHS } from '$lib/astro/glyphs';
	let {
		connections = $bindable(),
		advanced,
		compact = false
	}: { compact?: boolean; connections: boolean; advanced?: AdvancedSettings } = $props();
	const limits = $derived(timingLimits(advanced));
	const m = $derived(i18n.m);
</script>

<button
	type="button"
	class="aspect-toggle"
	class:compact
	aria-label={compact ? m.pair.crossTitle : undefined}
	title={compact ? m.pair.crossTitle : undefined}
	aria-pressed={connections}
	onclick={() => (connections = !connections)}
>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<circle cx="12" cy="12" r="10" />
		<path d="M5 5 9 21 21 9Z" />
	</svg>
	{#if !compact}{m.pair.crossTitle}{/if}
</button>

{#if connections && !compact}
	<div class="limits">
		{m.pair.orb}
		{#each limits as { type, limit } (type)}
			<span title={m.aspects[type]}>
				<span class="sr">{m.aspects[type]}</span><span class="sym" aria-hidden="true">
					{ASPECT_GLYPHS[type]}
				</span>
				{limit < 0 ? m.patterns.off : '≤ ' + formatOrb(limit)}
			</span>
		{/each}
	</div>
{/if}

<style>
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.limits {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.25rem 0.625rem;
		margin-top: 0.375rem;
		color: var(--dim);
		font: 500 0.8125rem/1.4 var(--sans);
	}
	.limits > span {
		white-space: nowrap;
	}

	button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		min-height: 2.75rem;
		margin-block-start: 0.5rem;
		padding: 0.375rem 0.625rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		color: var(--ink);
		background: var(--panel);
		font: 500 0.875rem/1.25 var(--sans);
		overflow-wrap: anywhere;
	}
	button[aria-pressed='true'],
	button:hover {
		transform: none;
		color: var(--metal);
		border-color: var(--metal);
		background: var(--glow);
	}
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		stroke: currentColor;
		fill: none;
		stroke-width: 1.5;
	}
	button.compact {
		width: 2.75rem;
		margin: 0;
		padding: 0;
	}
	button.compact:focus-visible {
		outline-offset: -3px;
	}
</style>

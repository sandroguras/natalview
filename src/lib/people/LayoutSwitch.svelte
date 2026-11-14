<script lang="ts">
	import { peopleLayout, type PeopleLayout } from './layout.svelte';

	/** Previews only: flips between the three My people layouts while the owner compares them. */
	const OPTIONS: { v: PeopleLayout; label: string }[] = [
		{ v: 'a', label: 'A · chips' },
		{ v: 'b', label: 'B · header' },
		{ v: 'c', label: 'C · list' }
	];
</script>

{#if peopleLayout.preview}
	<div class="switch" role="group" aria-label="My people layout (preview only)">
		<span>My people</span>
		{#each OPTIONS as o}
			<button type="button" class:on={peopleLayout.value === o.v} aria-pressed={peopleLayout.value === o.v} onclick={() => peopleLayout.set(o.v)}>{o.label}</button>
		{/each}
	</div>
{/if}

<style>
	.switch { position: fixed; z-index: 70; left: max(0.75rem, env(safe-area-inset-left, 0px)); bottom: max(0.75rem, env(safe-area-inset-bottom, 0px)); display: flex; align-items: center; gap: 0.25rem; padding: 0.25rem 0.25rem 0.25rem 0.625rem; border: 1px dashed var(--metal); border-radius: 999px; background: var(--panel); box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.25); font: 500 0.6875rem var(--mono); color: var(--dim); }
	button { padding: 0.375rem 0.625rem; border: 1px solid transparent; border-radius: 999px; background: none; color: var(--dim); font: 500 0.6875rem var(--mono); }
	button.on { border-color: var(--metal); background: color-mix(in srgb, var(--metal) 16%, transparent); color: var(--ink); }
	button:hover { transform: none; color: var(--ink); }
</style>

<script lang="ts">
	import { readingAccess } from '$lib/reading/access.svelte';
	import type { ReadingProvider } from '$lib/reading/types';
	import { i18n } from '$lib/i18n/locale.svelte';

	let { text, id }: { text: Record<ReadingProvider, string>; id?: string } = $props();
</script>

{#if readingAccess.provider}
	<details class="reading-privacy">
		<summary>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3" /></svg>
			{i18n.m.actions.privacy[readingAccess.provider]}<span class="caret" aria-hidden="true"></span>
		</summary>
		<p {id}>{text[readingAccess.provider]}</p>
	</details>
{/if}

<style>
	.caret {
		flex: none;
		width: 0.4375rem;
		height: 0.4375rem;
		margin-top: -0.15rem;
		border-right: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		transform: rotate(45deg);
		opacity: 0.7;
		transition: transform 0.2s ease;
	}
	details[open] .caret {
		transform: translateY(0.18rem) rotate(225deg);
	}
	svg {
		width: 1.125rem;
		height: 1.125rem;
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	details {
		margin-top: 0.375rem;
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary svg {
		width: 0.9375rem;
	}
	details p {
		margin: 0;
	}
</style>

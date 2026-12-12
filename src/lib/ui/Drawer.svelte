<script lang="ts">
	import type { Snippet } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicInOut } from 'svelte/easing';

	/**
	 * The frame of a menu that opens inside the card and pushes the rest down, rather than floating over it:
	 * the Download options and the Share drawer. It slides open and shut; the caller shows it in an {#if}.
	 * The buttons inside share one look; the caller styles the rest of its content.
	 */
	let { id, onclosed, children }: {
		id: string;
		/** Once the closing animation has ended. */
		onclosed?: () => void;
		children: Snippet;
	} = $props();

	// Out and back at an even pace: an ease-out (fast start, long soft stop) read as a little spring.
	const drop = { duration: 240, easing: cubicInOut };
</script>

<div class="drawer" {id} transition:slide={drop} onoutroend={onclosed}>
	{@render children()}
</div>

<style>
	.drawer { margin-top: 0.5rem; padding: 0.3125rem; border: 1px solid var(--line); border-radius: var(--menu-radius); background: color-mix(in srgb, var(--bg) 45%, transparent); }
	.drawer :global(button) { display: grid; text-align: left; gap: 0.125rem; padding: 0.625rem 0.75rem; background: none; border: 0; border-radius: var(--control-radius); color: var(--ink); font: 400 0.875rem var(--sans); }
	.drawer :global(button:hover), .drawer :global(button:focus-visible) { background: color-mix(in srgb, var(--metal) 14%, transparent); transform: none; }
</style>

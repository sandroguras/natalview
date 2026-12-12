<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';

	let { text, id }: { text: string; id?: string } = $props();
</script>

<details class="reading-privacy">
	<summary>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3"/></svg>
		{i18n.m.actions.privacy}<span class="caret" aria-hidden="true"></span>
	</summary>
	<p {id}>{text}</p>
</details>

<style>
	.caret { flex: none; width: .4375rem; height: .4375rem; margin-top: -.15rem; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(45deg); opacity: .7; transition: transform .2s ease; }
	details[open] .caret { transform: translateY(.18rem) rotate(225deg); }
	svg { width: 1.125rem; height: 1.125rem; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
	details { margin-top: .375rem; }
	summary { display: flex; align-items: center; justify-content: center; gap: .5rem; min-height: 2.75rem; cursor: pointer; list-style: none; }
	summary::-webkit-details-marker { display: none; }
	summary svg { width: .9375rem; }
	details p { margin: 0; }
</style>

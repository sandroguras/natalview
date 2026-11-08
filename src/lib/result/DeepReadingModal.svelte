<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import TipLink from '$lib/ui/TipLink.svelte';
	let { open = $bindable() }: { open: boolean } = $props();
	let dialog: HTMLDialogElement;
	$effect(() => {
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});
	const m = $derived(i18n.m);
</script>

<dialog bind:this={dialog} onclose={() => (open = false)} aria-labelledby="deep-title">
	<h2 id="deep-title">{m.deep.title}</h2>
	<p>{m.deep.body}</p>
	<p class="dim">{m.deep.hint}</p>
	<div class="tip"><TipLink place="deep" button /></div>
	<button onclick={() => (open = false)}>{m.buttons.gotIt}</button>
</dialog>

<style>
	dialog { max-width: 23.75rem; border: 1px solid var(--line); border-radius: 0.5rem; background: var(--panel); color: var(--ink); padding: 1.5rem; }
	dialog::backdrop { background: #0008; }
	h2 { font: 400 1.75rem/1.1 var(--serif); margin: 0 0 0.75rem; }
	p { margin: 0 0 0.625rem; }
	.dim { color: var(--dim); font-size: 0.8125rem; }
	.tip { margin-top: 1rem; display: flex; }
	button { margin-top: 0.5rem; width: 100%; padding: 0.75rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
</style>

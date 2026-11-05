<script lang="ts">
	let { open = $bindable() }: { open: boolean } = $props();
	let dialog: HTMLDialogElement;
	$effect(() => {
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});
</script>

<dialog bind:this={dialog} onclose={() => (open = false)} aria-labelledby="deep-title">
	<h2 id="deep-title">Deep reading</h2>
	<p>Coming soon. We're checking if people want this. Nothing was charged.</p>
	<p class="dim">Meanwhile, “Copy for ChatGPT” gives your own AI everything it needs for a full reading.</p>
	<button onclick={() => (open = false)}>Got it</button>
</dialog>

<style>
	dialog { max-width: 23.75rem; border: 1px solid var(--line); border-radius: 0.5rem; background: var(--panel); color: var(--ink); padding: 1.5rem; }
	dialog::backdrop { background: #0008; }
	h2 { font: 400 1.75rem/1.1 'Cormorant Garamond', serif; margin: 0 0 0.75rem; }
	p { margin: 0 0 0.625rem; }
	.dim { color: var(--dim); font-size: 0.8125rem; }
	button { margin-top: 0.5rem; width: 100%; padding: 0.75rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
</style>

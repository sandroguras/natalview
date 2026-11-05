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
	dialog { max-width: 380px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel); color: var(--ink); padding: 24px; }
	dialog::backdrop { background: #0008; }
	h2 { font: 400 28px/1.1 'Cormorant Garamond', serif; margin: 0 0 12px; }
	p { margin: 0 0 10px; }
	.dim { color: var(--dim); font-size: 13px; }
	button { margin-top: 8px; width: 100%; padding: 12px; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
</style>

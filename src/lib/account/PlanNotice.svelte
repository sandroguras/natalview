<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { account } from './store.svelte';

	/**
	 * "Your monthly plan is on.", once, after the return from Checkout. The region is always there so it is announced.
	 * The store takes it away after a few seconds. It sits under the sheets (z-index 60 and up), so it never covers
	 * a sheet's controls.
	 */
	const m = $derived(i18n.m.account.plan);
</script>

<div class="live" role="status" aria-live="polite">
	{#if account.notice === 'plan_on'}
		<p class="notice">
			<span>{m.on}</span>
			<button type="button" onclick={() => (account.notice = null)} aria-label={m.dismiss}>×</button>
		</p>
	{/if}
</div>

<style>
	.live { position: fixed; z-index: 50; left: 0; right: 0; bottom: max(1rem, env(safe-area-inset-bottom, 0px)); display: flex; justify-content: center; padding: 0 1rem; pointer-events: none; }
	.notice { pointer-events: auto; display: flex; align-items: center; gap: 0.5rem; margin: 0; max-width: 24rem; padding: 0.25rem 0.25rem 0.25rem 1rem; background: var(--panel); border: 1px solid var(--metal); border-radius: 0.375rem; box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.3); font-size: 0.875rem; }
	button { flex: none; min-width: 2.75rem; min-height: 2.75rem; background: none; border: 0; color: var(--dim); font: 300 1.5rem/1 var(--sans); }
	button:hover { color: var(--ink); transform: none; }
</style>

<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { incognito } from './incognito.svelte';

	/**
	 * The incognito tick, in the Share and the Download menus alike (one choice, remembered): pictures without the
	 * birth date, time and place, and no chart link handed over. The text for AI is not affected.
	 */
	const msg = $derived(i18n.m);
</script>

<label class="incognito">
	<input type="checkbox" bind:checked={incognito.on} />
	<span class="txt"><b>{msg.share.incognito}</b><span class="hint">{msg.share.incognitoHint}</span></span>
</label>

<style>
	.incognito { display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 0.75rem; cursor: pointer; font: 400 0.8125rem var(--sans); color: var(--ink); text-transform: none; letter-spacing: 0; }
	.incognito input { width: auto; margin: 0; flex: none; accent-color: var(--metal); }
	.txt { display: grid; gap: 0.0625rem; min-width: 0; }
	.txt b { font-weight: 600; }
	.hint { font-size: 0.75rem; line-height: 1.35; color: var(--dim); }
	/* Touch: a 44px target, the box as large as the form's. */
	@media (pointer: coarse) {
		.incognito { min-height: 2.75rem; font-size: 0.875rem; }
		.incognito input { width: 1.25rem; height: 1.25rem; }
	}
</style>

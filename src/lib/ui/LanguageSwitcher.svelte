<script lang="ts">
	// A native select: keyboard, screen readers and phone pickers all work out of the box.
	import { LOCALES, LOCALE_INFO, STORAGE_KEY, type Locale } from '$lib/i18n/locales';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { switchHref } from '$lib/i18n/switch';

	function choose(e: Event & { currentTarget: HTMLSelectElement }) {
		const target = e.currentTarget.value as Locale;
		// Remembered, so the root sends the visitor here next time; a blocked storage just means no memory.
		try {
			localStorage.setItem(STORAGE_KEY, target);
		} catch {}
		location.assign(switchHref(target, location.hash, location.search));
	}
</script>

<label class="lang">
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z" /></svg>
	<select aria-label={i18n.m.header.language} value={i18n.locale} onchange={choose}>
		{#each LOCALES as l}<option value={l} lang={l}>{LOCALE_INFO[l].native}</option>{/each}
	</select>
</label>

<style>
	.lang { position: relative; display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: 62.4375rem; color: var(--ink); }
	.lang:hover, .lang:focus-within { border-color: var(--metal); }
	svg { position: absolute; left: 0.5rem; width: 1rem; height: 1rem; color: var(--metal); pointer-events: none; }
	select { appearance: none; background: transparent; border: 0; color: inherit; font: 500 0.75rem 'Instrument Sans', sans-serif; padding: 0.375rem 0.75rem 0.375rem 1.875rem; border-radius: 62.4375rem; cursor: pointer; outline: 0; max-width: 11rem; }
	select option { color: var(--ink); background: var(--bg); }
	@media (pointer: coarse) {
		select { min-height: 2.75rem; padding: 0 0.875rem 0 2rem; }
	}
</style>

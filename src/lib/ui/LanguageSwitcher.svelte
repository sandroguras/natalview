<script lang="ts">
	// A native select: keyboard, screen readers and phone pickers all work out of the box.
	import { LOCALES, LOCALE_INFO, STORAGE_KEY, type Locale } from '$lib/i18n/locales';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { carryHash, switchHref } from '$lib/i18n/switch';
	import { saveDraft } from '$lib/form/draft';
	import { onScreen } from '$lib/share/current.svelte';

	function choose(e: Event & { currentTarget: HTMLSelectElement }) {
		const target = e.currentTarget.value as Locale;
		// Remembered, so the root sends the visitor here next time; a blocked storage just means no memory.
		try {
			localStorage.setItem(STORAGE_KEY, target);
		} catch {}
		// Take along what is on screen: a chart (its "#…", also for one cast from the form), or the form being
		// filled in (handed over through sessionStorage; an old "#…" would otherwise reopen the shared chart).
		let hash = carryHash(location.hash, onScreen.fragment);
		if (onScreen.mode === 'form') {
			if (onScreen.form) saveDraft($state.snapshot(onScreen.form), sessionStorage);
			hash = '';
		}
		location.assign(switchHref(target, hash, location.search));
	}
</script>

<!-- Closed, it shows a short code (EN, RU, 日本語); the list itself names every language in full. The real
     select lies invisibly over the whole pill, so a tap anywhere on it opens the native picker. -->
<label class="lang">
	<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z" /></svg>
	<span class="code" aria-hidden="true">{LOCALE_INFO[i18n.locale].short}</span>
	<span class="caret" aria-hidden="true"></span>
	<select aria-label={i18n.m.header.language} value={i18n.locale} onchange={choose}>
		{#each LOCALES as l}<option value={l} lang={l}>{LOCALE_INFO[l].native}</option>{/each}
	</select>
</label>

<style>
	.lang { position: relative; display: inline-flex; align-items: center; gap: 0.375rem; border: 1px solid var(--line); border-radius: 62.4375rem; color: var(--ink); padding: 0.375rem 0.625rem 0.375rem 0.5rem; font: 500 0.75rem var(--sans); cursor: pointer; }
	.lang:hover, .lang:focus-within { border-color: var(--metal); }
	svg { width: 1rem; height: 1rem; color: var(--metal); flex: none; }
	.code { letter-spacing: 0.04em; white-space: nowrap; }
	.caret { width: 0.375rem; height: 0.375rem; margin: -0.125rem 0 0 0.0625rem; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(45deg); opacity: 0.7; }
	select { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; font-size: 1rem; border: 0; }
	select option { color: var(--ink); background: var(--bg); }
	@media (pointer: coarse) {
		.lang { min-height: 2.75rem; padding: 0 0.75rem 0 0.625rem; }
	}
</style>

<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { formatDateText } from '$lib/time/dates';
	import PersonChip, { type Chip } from './PersonChip.svelte';
	import type { BirthFormValue } from './types';

	/** Step 2 of the Compatibility tab: the first person folded into one line, with Edit to go back to their form. */
	let { chip, form, onedit }: { chip: Chip; form: BirthFormValue; onedit: () => void } = $props();
	const m = $derived(i18n.m);
	const summary = $derived(
		[
			formatDateText(form.date, LOCALE_INFO[i18n.locale].dateOrder),
			form.time ?? m.pair.timeUnknownCell,
			form.place?.label.split(',')[0]
		].filter(Boolean).join(' · ')
	);
</script>

<div class="line">
	<PersonChip {chip} />
	<span class="what">{summary}</span>
	<button type="button" class="edit" onclick={onedit}>{m.pair.edit}</button>
</div>

<style>
	.line { display: flex; align-items: center; gap: 0.75rem; min-width: 0; margin: 0 0 1.75rem; padding: 0.625rem 0.75rem; border: 1px solid var(--line); border-radius: 0.75rem; }
	.line :global(.chip) { flex: none; max-width: 45%; }
	.what { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 400 0.8125rem var(--mono); color: var(--dim); }
	.edit { flex: none; background: none; border: 0; padding: 0; color: var(--metal); font: 400 0.8125rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.edit:hover { transform: none; }
	@media (pointer: coarse) { .edit { min-height: 2.75rem; padding: 0 0.25rem; } }
</style>

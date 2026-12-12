<script lang="ts">
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { formatDateText } from '$lib/time/dates';
	import type { Person } from './people';

	/**
	 * A saved person in a list: name, birth details, Sun, Moon and Rising. Tapping it opens their chart. `signs`
	 * replaces the stored (Western) ones, as the Vedic page does with the Vedic signs; null leaves the three out.
	 */
	let { person, onopen, signs: shownSigns }: { person: Person; onopen: () => void; signs?: Person['signs'] | null } = $props();
	const m = $derived(i18n.m.people);
	const line = $derived(
		[formatDateText(person.form.date, LOCALE_INFO[i18n.locale].dateOrder), person.form.time ?? m.timeUnknown, person.form.place?.label.split(',')[0]]
			.filter(Boolean)
			.join(' · ')
	);
	const big3 = $derived(shownSigns === undefined ? person.signs : shownSigns);
	const signs = $derived(big3 ? [big3.sun, big3.moon, big3.asc] : []);
</script>

<button type="button" class="row" onclick={onopen}>
	<span class="name">{person.name}{#if person.me}<span class="me">★ {m.meTag}</span>{/if}</span>
	<span class="big3" aria-hidden="true">
		{#each signs as s}{#if s === null}<span class="none">–</span>{:else}<span class="sym {elementOf(s)}">{SIGN_GLYPHS[s]}</span>{/if}{/each}
	</span>
	<span class="line">{line}</span>
</button>

<style>
	.row { width: 100%; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.125rem 0.75rem; align-items: center; padding: 0.625rem 0.25rem; background: none; border: 0; border-radius: var(--control-radius); color: var(--ink); text-align: left; }
	.row:hover { background: color-mix(in srgb, var(--metal) 8%, transparent); transform: none; }
	.name { font: 500 0.9375rem var(--sans); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.me { margin-left: 0.375rem; font: 500 0.6875rem var(--sans); color: var(--metal); }
	.big3 { display: flex; gap: 0.3125rem; font-size: 1.0625rem; }
	.none { font: 400 0.75rem var(--mono); color: var(--faint); }
	.line { grid-column: 1 / -1; font: 400 0.75rem var(--mono); color: var(--faint); overflow-wrap: anywhere; }
</style>

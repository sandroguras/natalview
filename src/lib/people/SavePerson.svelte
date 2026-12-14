<script lang="ts">
	import { flushSync } from 'svelte';
	import { track } from '$lib/analytics';
	import type { Chart } from '$lib/astro/types';
	import type { BirthFormValue } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { people } from './store.svelte';
	import { focusField } from './focusField';

	/**
	 * Save alongside Download and Share. It opens in place for a name and "This is me", then reads
	 * "Rename". Only in this browser: the list is in localStorage and never sent anywhere.
	 */
	let { chart, form }: { chart: Chart; form: BirthFormValue } = $props();
	const m = $derived(i18n.m.people);
	const saved = $derived(people.find(form));
	let open = $state(false);
	let name = $state('');
	let me = $state(false);
	let input = $state<HTMLInputElement | null>(null);
	let box = $state<HTMLElement | null>(null);
	/** The browser refused this save (blocked storage, a private window). */
	let failed = $state(false);
	const id = $props.id();

	function start() {
		name = saved?.name ?? (people.list.length === 0 ? m.defaultMe : '');
		me = saved?.me ?? people.list.length === 0;
		failed = false;
		// Drawn and focused inside the tap itself: iOS opens the keyboard only for a focus the tap made.
		flushSync(() => (open = true));
		focusField(input);
	}
	/** Closed again: focus goes to what took the field's place (Rename, or the Save button), not to the page. */
	function close() {
		flushSync(() => (open = false));
		box?.querySelector<HTMLElement>('button')?.focus();
	}
	function save() {
		const n = name.trim();
		if (!n) return input?.focus();
		const sign = (pid: 'sun' | 'moon' | 'asc') => chart.points.find((p) => p.id === pid)?.sign ?? 0;
		const signs = { sun: sign('sun'), moon: sign('moon'), asc: chart.input.timeKnown ? sign('asc') : null };
		const wasSaved = !!saved;
		if (!people.add({ name: n, me, form: JSON.parse(JSON.stringify(form)), signs })) {
			failed = true;
			return;
		}
		if (!wasSaved) track('person_save', { me: String(me), count: String(people.list.length) });
		close();
	}
	function key(e: KeyboardEvent) {
		// Enter that confirms a Japanese or Chinese conversion (IME) is not "save".
		if (e.isComposing || e.keyCode === 229) return;
		if (e.key === 'Enter') {
			e.preventDefault();
			save();
		} else if (e.key === 'Escape') close();
	}
</script>

<div bind:this={box} class="compact">
	<button
		type="button"
		class="save"
		class:saved
		onclick={() => (open ? close() : start())}
		aria-expanded={open}
		aria-label={saved ? m.savedAs(saved.name) + ' · ' + m.rename : m.save}
	>
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M6 3h12v18l-6-4-6 4z" fill={saved ? 'currentColor' : 'none'} />
		</svg>
		{saved ? m.rename : m.saveButton}
	</button>
	{#if open}
		<!-- No <form>, and no "name" in the field's id or name: iOS reads both as a contact form and offers the visitor's
	     own contact card (it ignores autocomplete="off"). The data- attributes keep password managers out. -->
		<div class="ask" role="group" aria-labelledby="{id}-title">
			<label class="label" id="{id}-title" for="{id}-label">{m.saveAs}</label>
			<input
				id="{id}-label"
				type="text"
				bind:this={input}
				bind:value={name}
				onkeydown={key}
				maxlength="40"
				autocomplete="off"
				autocapitalize="words"
				spellcheck="false"
				data-1p-ignore
				data-lpignore="true"
				data-form-type="other"
				enterkeyhint="done"
			/>
			<label class="check"><input type="checkbox" bind:checked={me} /> {m.thisIsMe}</label>
			<p class="local">{m.local}</p>
			{#if failed}<p class="failed" role="alert">{m.failed}</p>{/if}
			<div class="two">
				<button type="button" class="ghost" onclick={close}>{m.cancel}</button>
				<button type="button" class="solid" onclick={save}>{m.saveButton}</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.compact {
		display: contents;
	}
	.save {
		display: flex;
		flex-direction: var(--tool-flow, column);
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: var(--tool-height, 3.5rem);
		padding: 0.25rem var(--tool-pad, 0.25rem);
		border: 0;
		background: transparent;
		color: var(--ink);
		font: 600 var(--tool-size, 0.8125rem) var(--sans);
		word-break: keep-all;
	}
	.save:hover,
	.save[aria-expanded='true'] {
		color: var(--metal);
	}
	.save svg {
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: var(--metal);
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	.ask {
		grid-column: 1 / -1;
		grid-row: 2;
		margin: 0.75rem 0 var(--tool-after, 0);
		padding: 0.875rem;
		border: 1px solid var(--metal);
		border-radius: var(--menu-radius);
		background: color-mix(in srgb, var(--bg) 50%, transparent);
	}
	.label {
		display: block;
		font: 600 0.6875rem var(--sans);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--dim);
		margin-bottom: 0.25rem;
	}
	.ask input:not([type='checkbox']) {
		width: 100%;
		padding: 0.5rem 0;
		border: 0;
		border-bottom: 1px solid var(--metal2);
		caret-color: var(--metal);
		background: none;
		color: var(--ink);
		font: 400 1rem var(--sans);
		outline: none;
	}
	/* Focused: a clear gold line (2px, the same height, so nothing moves). */
	.ask input:not([type='checkbox']):focus {
		border-bottom-color: var(--metal);
		box-shadow: 0 1px 0 var(--metal);
	}
	.check {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.75rem;
		font-size: 0.875rem;
	}
	.check input {
		accent-color: var(--metal);
		width: 1rem;
		height: 1rem;
	}
	.local {
		margin: 0.5rem 0 0;
		font-size: 0.75rem;
		color: var(--faint);
	}
	.two {
		display: grid;
		grid-template-columns: var(--tool-two, 1fr 1.4fr);
		gap: 0.5rem;
		margin-top: 0.75rem;
		word-break: keep-all;
	}
	.ghost {
		padding: 0.625rem;
		background: transparent;
		border: 1px solid var(--line);
		color: var(--ink);
	}
	.solid {
		padding: 0.625rem;
		background: var(--metal);
		border: 1px solid var(--metal);
		color: var(--btn-ink);
	}
	.failed {
		margin: 0.5rem 0 0;
		font-size: 0.75rem;
		color: var(--hard);
	}
	@media (pointer: coarse) {
		.ghost,
		.solid {
			min-height: 3rem;
		}
	}
</style>

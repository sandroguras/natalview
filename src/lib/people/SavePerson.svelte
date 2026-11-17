<script lang="ts">
	import { flushSync, tick, untrack } from 'svelte';
	import { account } from '$lib/account/store.svelte';
	import { track } from '$lib/analytics';
	import type { Chart } from '$lib/astro/types';
	import type { BirthFormValue } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { people } from './store.svelte';
	import { focusField } from './focusField';

	/**
	 * "Save to My people" under Download and Share. It opens in place for a name and "This is me", then reads
	 * "Saved as Anna · Rename". Saving needs the free account: signed out, the sign-in sheet comes first and the name
	 * form opens after it, for this same chart.
	 */
	let { chart, form }: { chart: Chart; form: BirthFormValue } = $props();
	const m = $derived(i18n.m.people);
	const a = $derived(i18n.m.account);
	const saved = $derived(people.find(form));
	let open = $state(false);
	let name = $state('');
	let me = $state(false);
	let input = $state<HTMLInputElement | null>(null);
	let box = $state<HTMLElement | null>(null);
	/** This save was refused: by the browser (blocked storage, a private window), or for an account list never read. */
	let failed = $state(false);
	/** Save was tapped before the session or the account's list was read: the form opens once they are. */
	let waiting = $state(false);
	/** Signed in, the account's list couldn't be read: nothing can be saved, and the line under Save says why. */
	let refused = $state(false);
	const id = $props.id();

	/** The form's first values, from the list as it is now (the account's, once signed in). */
	function fill() {
		name = saved?.name ?? (people.list.length === 0 ? m.defaultMe : '');
		me = saved?.me ?? people.list.length === 0;
		failed = false;
	}
	function start() {
		fill();
		// Drawn and focused inside the tap itself: iOS opens the keyboard only for a focus the tap made.
		flushSync(() => (open = true));
		focusField(input);
	}
	/**
	 * Signed in: the form, once the account's list is here. Its names decide the suggested name and "This is me",
	 * and whether this chart is saved already; opened before it, the form suggested "Me" for anyone.
	 */
	function openForm() {
		refused = false;
		if (people.loaded) start();
		else if (people.listFailed) refused = true;
		else waiting = true;
	}
	/** "Save to My people": signed in, the form; signed out, sign in first (the form follows a good code). */
	function onSave() {
		refused = false;
		if (account.status === 'out') account.openSignIn('save', openForm);
		else if (account.status === 'in') openForm();
		// Tapped before the session was read (the page's first moment): decided once it is.
		else waiting = true;
	}
	// A save waiting: tapped before the session or the list was read, or back from Google with one. The form opens
	// for the chart on screen once the account's list is here. No tap made this, so on a phone the field waits for one
	// to bring up the keyboard; and flushSync can't run inside an effect, so the focus waits for the form to be drawn.
	$effect(() => {
		if (!waiting && !account.resumeSave) return;
		if (waiting && account.status === 'out') {
			waiting = false;
			untrack(() => account.openSignIn('save', openForm));
		} else if (people.listFailed) {
			// The store has dropped a save from Google already; a tap gets the reason.
			refused = waiting;
			waiting = false;
		} else if (people.loaded) {
			waiting = false;
			account.resumeSave = false;
			untrack(() => {
				fill();
				open = true;
			});
			void tick().then(() => focusField(input));
		}
	});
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

<div bind:this={box}>
{#if open}
	<!-- No <form>, and no "name" in the field's id or name: iOS reads both as a contact form and offers the visitor's
	     own contact card (it ignores autocomplete="off"). The data- attributes keep password managers out. -->
	<div class="ask" role="group" aria-labelledby="{id}-title">
		<label class="label" id="{id}-title" for="{id}-label">{m.saveAs}</label>
		<input id="{id}-label" type="text" bind:this={input} bind:value={name} onkeydown={key} maxlength="40" autocomplete="off" autocapitalize="words" spellcheck="false" data-1p-ignore data-lpignore="true" data-form-type="other" enterkeyhint="done" />
		<label class="check"><input type="checkbox" bind:checked={me} /> {m.thisIsMe}</label>
		<p class="local">{m.local}</p>
		{#if failed}<p class="failed" role="alert">{people.listFailed ? a.listFailed : m.failed}</p>{/if}
		<div class="two">
			<button type="button" class="ghost" onclick={close}>{m.cancel}</button>
			<button type="button" class="solid" onclick={save}>{m.saveButton}</button>
		</div>
	</div>
{:else if saved}
	<p class="done">
		<span>✓ {m.savedAs(saved.name)}</span>
		<button type="button" onclick={start}>{m.rename}</button>
	</p>
{:else}
	<button type="button" class="save" aria-busy={waiting} onclick={onSave}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10v15l-5-3.6-5 3.6z" /></svg>
		{m.save}
	</button>
	{#if refused}<p class="failed" role="alert">{a.listFailed}</p>{/if}
{/if}
</div>

<style>
	.save { width: 100%; margin-top: 0.75rem; padding: 0.75rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.save:hover { border-color: var(--metal); }
	.save[aria-busy='true'] { opacity: 0.65; cursor: progress; }
	.save svg { width: 1.125rem; height: 1.125rem; fill: none; stroke: var(--metal); stroke-width: 1.5; stroke-linejoin: round; }
	.ask { margin-top: 0.75rem; padding: 0.875rem; border: 1px solid var(--metal); border-radius: 0.375rem; background: color-mix(in srgb, var(--bg) 50%, transparent); }
	.label { display: block; font: 600 0.6875rem var(--sans); letter-spacing: 0.1em; text-transform: uppercase; color: var(--dim); margin-bottom: 0.25rem; }
	.ask input:not([type='checkbox']) { width: 100%; padding: 0.5rem 0; border: 0; border-bottom: 1px solid var(--metal2); caret-color: var(--metal); background: none; color: var(--ink); font: 400 1rem var(--sans); outline: none; }
	/* Focused: a clear gold line (2px, the same height, so nothing moves). */
	.ask input:not([type='checkbox']):focus { border-bottom-color: var(--metal); box-shadow: 0 1px 0 var(--metal); }
	.check { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.75rem; font-size: 0.875rem; }
	.check input { accent-color: var(--metal); width: 1rem; height: 1rem; }
	.local { margin: 0.5rem 0 0; font-size: 0.75rem; color: var(--faint); }
	.two { display: grid; grid-template-columns: 1fr 1.4fr; gap: 0.5rem; margin-top: 0.75rem; }
	.ghost { padding: 0.625rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.solid { padding: 0.625rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
	.done { margin: 0.75rem 0 0; padding: 0.625rem 0.75rem; display: flex; justify-content: center; align-items: center; gap: 0.5rem; border: 1px solid color-mix(in srgb, var(--metal2) 60%, transparent); border-radius: 0.1875rem; font-size: 0.875rem; color: var(--dim); flex-wrap: wrap; }
	.done span { color: var(--ink); }
	.done button { background: none; border: 0; padding: 0; color: var(--dim); font: 400 0.875rem var(--sans); text-decoration: underline dotted; text-underline-offset: 0.1875rem; }
	.done button:hover { color: var(--metal); transform: none; }
	.failed { margin: 0.5rem 0 0; font-size: 0.75rem; color: var(--hard); }
	@media (pointer: coarse) {
		.save, .ghost, .solid { min-height: 3rem; }
		.done { min-height: 3rem; }
		.done button { min-height: 2.75rem; }
	}
</style>

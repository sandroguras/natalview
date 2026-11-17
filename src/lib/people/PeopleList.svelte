<script lang="ts">
	import { flushSync } from 'svelte';
	import { account } from '$lib/account/store.svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Person } from './people';
	import PersonRow from './PersonRow.svelte';
	import { people } from './store.svelte';
	import { focusField } from './focusField';

	/**
	 * Everyone saved, as rows; in edit mode each row gets Rename, This is me and Forget, and the list ends with
	 * "Forget everyone". Used by the People sheet (layout B, and Edit everywhere) and the Welcome back list (C).
	 */
	let { edit, onopen, signsOf }: {
		edit: boolean;
		onopen: (p: Person) => void;
		/** The three signs to show for a person instead of the stored Western ones (the Vedic page's). */
		signsOf?: (p: Person) => Person['signs'] | null;
	} = $props();
	const m = $derived(i18n.m.people);
	let renaming = $state<string | null>(null);
	let draft = $state('');
	let asking = $state<string | null>(null);
	let renameInput = $state<HTMLInputElement | null>(null);
	let listEl = $state<HTMLElement | null>(null);

	function startRename(p: Person) {
		draft = p.name;
		asking = null;
		// Drawn and focused inside the tap itself: iOS opens the keyboard only for a focus the tap made.
		flushSync(() => (renaming = p.id));
		focusField(renameInput);
	}
	/** The rename closes; focus goes back to that row's Rename button, not to the page behind the sheet. */
	function endRename(keep: boolean) {
		const id = renaming;
		const n = draft.trim();
		if (keep && id && n) people.rename(id, n);
		flushSync(() => (renaming = null));
		listEl?.querySelector<HTMLElement>(`[data-id="${id}"] .acts button`)?.focus();
	}
	const finishRename = () => endRename(true);
	/** Enter keeps the new name; Escape drops it, and only it (the sheet stays open). */
	function renameKey(e: KeyboardEvent) {
		// Enter that confirms a Japanese or Chinese conversion (IME) is not "keep".
		if (e.isComposing || e.keyCode === 229) return;
		if (e.key === 'Enter') {
			e.preventDefault();
			finishRename();
		} else if (e.key === 'Escape') {
			e.stopPropagation();
			endRename(false);
		}
	}
	$effect(() => {
		if (!edit) {
			renaming = null;
			asking = null;
		}
	});
</script>

<ul class="rows" bind:this={listEl}>
	{#each people.people as p (p.id)}
		<li data-id={p.id}>
			{#if renaming === p.id}
				<!-- Not a <form>, and no field name: see SavePerson (iOS contact AutoFill). -->
				<div class="rename">
					<input type="text" bind:this={renameInput} bind:value={draft} onkeydown={renameKey} maxlength="40" aria-label={m.rename} autocomplete="off" autocapitalize="words" spellcheck="false" data-1p-ignore data-lpignore="true" data-form-type="other" enterkeyhint="done" />
					<button type="button" onclick={finishRename}>{m.saveButton}</button>
				</div>
			{:else}
				<PersonRow person={p} onopen={() => onopen(p)} signs={signsOf ? signsOf(p) : undefined} />
			{/if}
			{#if edit && renaming !== p.id}
				<div class="acts">
					{#if asking === p.id}
						<span class="ask">{m.forgetAsk(p.name)}</span>
						<button type="button" onclick={() => (asking = null)}>{m.cancel}</button>
						<button type="button" class="del" onclick={() => { people.forget(p.id); asking = null; }}>{m.forget}</button>
					{:else}
						<button type="button" onclick={() => startRename(p)}>{m.rename}</button>
						<button type="button" onclick={() => people.setMe(p.id, !p.me)}>{p.me ? m.notMe : m.thisIsMe}</button>
						<button type="button" class="del" onclick={() => (asking = p.id)}>{m.forget}</button>
					{/if}
				</div>
			{/if}
		</li>
	{/each}
</ul>
{#if edit}
	<!-- A change the browser refused (blocked storage): nothing changed, and this says why. -->
	{#if people.failed}<p class="failed" role="alert">{m.failed}</p>{/if}
	<!-- Where the list is kept: in the account. Signed out (people an earlier version kept in this browser), the
	     banner over the list says to sign in instead, so this line, which would be untrue there, stays out. -->
	{#if account.status === 'in'}<p class="storage">{m.storage}</p>{/if}
	{#if asking === '*'}
		<div class="all">
			<span>{m.forgetAllAsk}</span>
			<div class="two">
				<button type="button" onclick={() => (asking = null)}>{m.cancel}</button>
				<button type="button" class="del" onclick={() => { people.forgetAll(); asking = null; }}>{m.forgetAll}</button>
			</div>
		</div>
	{:else}
		<button type="button" class="forget-all" onclick={() => (asking = '*')}>{m.forgetAll}</button>
	{/if}
{/if}

<style>
	.rows { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
	.rows li { border-bottom: 1px solid var(--line); padding: 0.125rem 0; }
	.acts { display: flex; align-items: center; gap: 1rem; padding: 0 0.25rem 0.5rem; flex-wrap: wrap; }
	.acts button, .two button { background: none; border: 0; padding: 0; color: var(--dim); font: 500 0.8125rem var(--sans); text-decoration: underline dotted; text-underline-offset: 0.1875rem; }
	.acts button:hover, .two button:hover { color: var(--metal); transform: none; }
	.acts .del { margin-left: auto; }
	.del { color: var(--hard) !important; }
	.ask { font-size: 0.8125rem; color: var(--ink); }
	.rename { display: flex; gap: 0.5rem; padding: 0.5rem 0.25rem; }
	.rename input { flex: 1; min-width: 0; padding: 0.375rem 0; border: 0; border-bottom: 1px solid var(--metal); background: none; color: var(--ink); font: 400 1rem var(--sans); outline: none; caret-color: var(--metal); }
	.rename input:focus { box-shadow: 0 1px 0 var(--metal); }
	.rename button { padding: 0.375rem 0.875rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
	.storage { margin: 0.75rem 0 0; font-size: 0.75rem; color: var(--faint); }
	.failed { margin: 0.75rem 0 0; font-size: 0.8125rem; color: var(--hard); }
	.forget-all { width: 100%; margin-top: 0.75rem; padding: 0.625rem; background: none; border: 1px solid var(--line); color: var(--hard); }
	.forget-all:hover { border-color: var(--hard); }
	.all { margin-top: 0.75rem; padding: 0.75rem; border: 1px solid var(--hard); border-radius: 0.25rem; font-size: 0.875rem; }
	.two { display: flex; justify-content: flex-end; gap: 1.25rem; margin-top: 0.5rem; }
	@media (pointer: coarse) {
		/* 44 px both ways: "Forget" alone was 40 px wide. */
		.acts button, .two button { min-height: 2.75rem; min-width: 2.75rem; }
		.forget-all { min-height: 3rem; }
	}
</style>

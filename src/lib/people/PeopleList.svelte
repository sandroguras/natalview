<script lang="ts">
	import { tick } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Person } from './people';
	import PersonRow from './PersonRow.svelte';
	import { people } from './store.svelte';

	/**
	 * Everyone saved, as rows; in edit mode each row gets Rename, This is me and Forget, and the list ends with
	 * "Forget everyone". Used by the People sheet (layout B, and Edit everywhere) and the Welcome back list (C).
	 */
	let { edit, onopen }: { edit: boolean; onopen: (p: Person) => void } = $props();
	const m = $derived(i18n.m.people);
	let renaming = $state<string | null>(null);
	let draft = $state('');
	let asking = $state<string | null>(null);
	let renameInput = $state<HTMLInputElement | null>(null);

	async function startRename(p: Person) {
		renaming = p.id;
		draft = p.name;
		asking = null;
		await tick();
		renameInput?.focus();
		renameInput?.select();
	}
	function finishRename(e: SubmitEvent) {
		e.preventDefault();
		const n = draft.trim();
		if (renaming && n) people.rename(renaming, n);
		renaming = null;
	}
	$effect(() => {
		if (!edit) {
			renaming = null;
			asking = null;
		}
	});
</script>

<ul class="rows">
	{#each people.people as p (p.id)}
		<li>
			{#if renaming === p.id}
				<form class="rename" onsubmit={finishRename}>
					<input name="chart-label" type="text" bind:this={renameInput} bind:value={draft} maxlength="40" aria-label={m.rename} autocomplete="off" autocapitalize="words" spellcheck="false" data-1p-ignore data-lpignore="true" data-form-type="other" enterkeyhint="done" />
					<button type="submit">{m.saveButton}</button>
				</form>
			{:else}
				<PersonRow person={p} onopen={() => onopen(p)} />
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
	<p class="storage">{m.storage}</p>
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
	.rename input { flex: 1; min-width: 0; padding: 0.375rem 0; border: 0; border-bottom: 1px solid var(--metal); background: none; color: var(--ink); font: 400 1rem var(--sans); outline: none; }
	.rename button { padding: 0.375rem 0.875rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
	.storage { margin: 0.75rem 0 0; font-size: 0.75rem; color: var(--faint); }
	.forget-all { width: 100%; margin-top: 0.75rem; padding: 0.625rem; background: none; border: 1px solid var(--line); color: var(--hard); }
	.forget-all:hover { border-color: var(--hard); }
	.all { margin-top: 0.75rem; padding: 0.75rem; border: 1px solid var(--hard); border-radius: 0.25rem; font-size: 0.875rem; }
	.two { display: flex; justify-content: flex-end; gap: 1.25rem; margin-top: 0.5rem; }
	@media (pointer: coarse) {
		.acts button, .two button { min-height: 2.75rem; }
		.forget-all { min-height: 3rem; }
	}
</style>

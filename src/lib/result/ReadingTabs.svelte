<script lang="ts">
	import ReadingPrivacy from './ReadingPrivacy.svelte';
	import type { Snippet } from 'svelte';
	import type { Chart } from '$lib/astro/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { QUESTION_MAX_CHARS } from '$lib/reading/types';
	import TipLink from '$lib/ui/TipLink.svelte';
	import { track } from '$lib/analytics';
	import { people } from '$lib/people/store.svelte';
	import { QuestionSession } from '$lib/question/session.svelte';
	import { QUESTIONS_KEY } from '$lib/question/limit';
	import QuestionView from './QuestionView.svelte';

	let { chart, children }: { chart: Chart; children: Snippet } = $props();
	const msg = $derived(i18n.m);
	/** A saved person's chart (not the visitor's own): questions are about them, by name, as its readings are. */
	const who = $derived(people.current && !people.current.me ? people.current.name : null);
	/** The questions asked about this chart; another chart, language or person starts afresh. */
	const questions = new QuestionSession();
	$effect(() => questions.setSource(chart, i18n.locale, !!who));
	// A question answered in another tab counts here too.
	$effect(() => {
		const sync = (e: StorageEvent) => {
			if (e.key === null || e.key === QUESTIONS_KEY) questions.refresh();
		};
		addEventListener('storage', sync);
		return () => removeEventListener('storage', sync);
	});
	let questionView = $state<ReturnType<typeof QuestionView>>();

	const id = $props.id();
	let active = $state(0);
	let draft = $state('');
	const tabs = $derived([msg.actions.reading, msg.question.ask, msg.actions.year + ' · $3']);

	function pick(index: number) {
		if (active === index) return;
		active = index;
		if (index === 1) questions.refresh();
		if (index === 2) track('click_deep_reading');
	}

	function navigate(event: KeyboardEvent) {
		const next = { ArrowRight: (active + 1) % 3, ArrowLeft: (active + 2) % 3, Home: 0, End: 2 };
		if (!Object.hasOwn(next, event.key)) return;
		event.preventDefault();
		pick(next[event.key as keyof typeof next]);
		document.getElementById(id + '-tab-' + active)?.focus();
	}

	function ask(event: MouseEvent) {
		questionView?.show(event.currentTarget as HTMLElement);
		if (draft.trim() && questions.ask(draft)) draft = '';
	}
</script>

<div class="modes" role="tablist" aria-label={msg.actions.reading} tabindex="-1" onkeydown={navigate}>
	{#each tabs as label, index}
		<button role="tab" id="{id}-tab-{index}" aria-selected={active === index}
			aria-controls="{id}-pane-{index}" tabindex={active === index ? 0 : -1} onclick={() => pick(index)}>{label}</button>
	{/each}
</div>
<div role="tabpanel" id="{id}-pane-0" aria-labelledby="{id}-tab-0" hidden={active !== 0}>
	{@render children()}
</div>
<div role="tabpanel" id="{id}-pane-1" aria-labelledby="{id}-tab-1" hidden={active !== 1}>
	{#if questions.left > 0}
		<textarea rows="2" bind:value={draft} maxlength={QUESTION_MAX_CHARS} disabled={questions.writing}
			aria-label={who ? msg.question.buttonOf(who) : msg.question.button}
			placeholder={who ? msg.question.placeholderOther : msg.question.placeholder} aria-describedby="{id}-privacy"></textarea>
	{/if}
	<p>{questions.left > 0 ? msg.question.left(questions.left) : msg.question.noneLeft}</p>
	<button class="ask" onclick={ask}>{draft.trim() && !questions.writing && questions.left ? msg.question.ask : who ? msg.question.titleOf(who) : msg.question.title}</button>
	<ReadingPrivacy id="{id}-privacy" text={msg.question.privacy} />
</div>
<div role="tabpanel" id="{id}-pane-2" aria-labelledby="{id}-tab-2" hidden={active !== 2}>
	<strong>{msg.buttons.deep}</strong>
	<p>{msg.deep.body}</p>
	<TipLink place="deep" button />
</div>
<QuestionView bind:this={questionView} session={questions} {who} bind:text={draft} />

<style>
	.modes { display: flex; padding: .25rem; gap: .2rem; border-radius: var(--menu-radius); background: var(--bg); margin: 1.25rem 0; }
	.modes button { flex: 1 1 auto; border: 0; min-height: 2.75rem; padding: .375rem; border-radius: var(--control-radius); color: var(--dim); background: transparent; font: 600 .875rem var(--sans); overflow-wrap: anywhere; }
	.modes button:hover { transform: none; color: var(--ink); }
	.modes [aria-selected=true] { background: var(--bg2); color: var(--metal); }
	button:focus-visible, textarea:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	textarea { display: block; resize: vertical; width: 100%; padding: .75rem; border: 1px solid var(--line); color: var(--ink); background: var(--bg); font: 400 1rem/1.4 var(--sans); border-radius: var(--control-radius); }
	.ask { width: 100%; min-height: 3.125rem; border: 0; padding: .75rem; border-radius: var(--control-radius); color: var(--btn-ink); background: var(--metal); font: 600 1rem var(--sans); overflow-wrap: anywhere; }
	p { margin: .5rem 0 .875rem; color: var(--dim); font-size: .875rem; }
	@container (max-width: 20rem) { .modes button { font-size: .8125rem; padding-inline: .125rem; } }
</style>

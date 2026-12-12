<script lang="ts">
	import { tick } from 'svelte';
	import { pushState } from '$app/navigation';
	import { page } from '$app/state';
	import { track } from '$lib/analytics';
	import { distinctNames } from '$lib/content/pair';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { people } from '$lib/people/store.svelte';
	import { showNames } from '$lib/reading/marks';
	import { QUESTION_MAX_CHARS } from '$lib/reading/types';
	import type { Answer, QuestionSession } from '$lib/question/session.svelte';
	import { copyText } from '$lib/ui/clipboard';
	import ReadingPrivacy from './ReadingPrivacy.svelte';
	import BotLink from './BotLink.svelte';
	import ReadingBlock from './ReadingBlock.svelte';
	import ReadingLoader from './ReadingLoader.svelte';

	/**
	 * "Ask your chart": a field for one question and the answers below it, newest first, over the page like the
	 * reading view (a full-screen sheet on phones). Its open state lives in the page's history, so Back closes it.
	 * `who`: a saved person's name when the chart is theirs, not the visitor's.
	 */
	let { session, who, text = $bindable('') }: { text?: string; session: QuestionSession; who: string | null } = $props();

	const msg = $derived(i18n.m);
	/**
	 * Open while this view's own history entry is the current one. The entry carries a number new to each opening:
	 * one left in the history from before a reload (SvelteKit keeps it but doesn't apply it) is never mistaken for it.
	 */
	let entry = $state(0);
	const open = $derived(entry !== 0 && page.state.question === entry);
	const left = $derived(session.left);
	const title = $derived(who ? msg.question.titleOf(who) : msg.question.title);
	const names = $derived(distinctNames(people.pairNames, msg));
	const say = (t: string) => showNames(t, names, msg);

	let dialog = $state<HTMLDialogElement>();
	let field = $state<HTMLTextAreaElement>();
	let copied = $state<number | null>(null);
	/** Counted as the field's maxlength counts (UTF-16 units), so the field is full exactly at the limit shown. */
	const chars = $derived(text.length);
	const canAsk = $derived(text.trim().length > 0 && !session.writing && left > 0);
	/** The example questions under the field, by their place in the list, without those already asked here. */
	const examples = $derived(
		(who ? msg.question.examplesOther : msg.question.examples)
			.map((q, i) => ({ q, n: String(i + 1) }))
			.filter((e) => !session.answers.some((a) => a.question === e.q))
	);
	/** The visitor's own words are in the field: the examples step back rather than replace them. */
	const ownText = $derived(text.trim() !== '' && !(who ? msg.question.examplesOther : msg.question.examples).includes(text));
	let askButton = $state<HTMLButtonElement>();
	/** An example fills the field (it doesn't ask): the visitor can still change it, then ask. */
	function useExample(e: { q: string; n: string }) {
		if (ownText) return;
		text = e.q;
		track('question_example', { n: e.n, mode: who ? 'other' : 'own' });
		// On a computer the cursor waits at its end; on a phone the keyboard would cover the Ask button, which is
		// brought into view instead (a phone on its side has little room).
		void tick().then(() => {
			if (matchMedia('(pointer: fine)').matches) {
				field?.focus();
				field?.setSelectionRange(e.q.length, e.q.length);
			} else askButton?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
		});
	}

	let opener: HTMLElement | null = null;

	/** Opens the view from `from` (focus goes back there on close). */
	export function show(from?: HTMLElement | null): void {
		if (open) return;
		opener = from ?? null;
		session.refresh();
		track('question_open', { mode: who ? 'other' : 'own' });
		entry = Date.now();
		// The current "#…" goes along: a shared chart lives there.
		pushState(location.hash, { question: entry });
	}

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
			document.documentElement.style.overflow = 'hidden';
			// Straight to typing on a computer; on a phone the keyboard would cover the sheet before it is seen.
			if (matchMedia('(pointer: fine)').matches) void tick().then(() => field?.focus());
		} else if (!open && dialog.open) dialog.close();
	});

	/**
	 * However the dialog closed (×, Escape, the dimmed area or Back), tidy up, and step back off its history entry if
	 * that is still the current one (after Back it no longer is). Safe to call twice.
	 */
	function onClose() {
		document.documentElement.style.overflow = '';
		opener?.focus({ preventScroll: true });
		opener = null;
		const own = entry !== 0 && page.state.question === entry;
		entry = 0;
		if (own) history.back();
	}
	function requestClose() {
		if (dialog?.open) dialog.close();
		onClose();
	}
	function onCancel(e: Event) {
		e.preventDefault();
		requestClose();
	}
	function onBackdrop(e: MouseEvent) {
		if (e.target === dialog) requestClose();
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!canAsk) return;
		if (session.ask(text)) text = '';
	}
	/** Enter asks; Shift+Enter makes a new line. */
	function onKey(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
			e.preventDefault();
			if (canAsk && session.ask(text)) text = '';
		}
	}

	/** The question and its answer as plain text, names in place. */
	const plain = (a: Answer) =>
		[`${msg.question.asked}: ${a.question}`, ...a.sections.flatMap((s) => ['', say(s.heading), ...s.paragraphs.map(say)]), '', `${msg.question.short}: ${say(a.summary ?? '')}`].join('\n');
	async function copy(a: Answer) {
		if (await copyText(plain(a))) {
			copied = a.id;
			setTimeout(() => (copied = copied === a.id ? null : copied), 2200);
		}
	}
</script>

<dialog bind:this={dialog} class="question" aria-labelledby="question-title" oncancel={onCancel} onclose={onClose} onclick={onBackdrop}>
	<div class="sheet">
		<header class="bar">
			<h2 id="question-title">{title}</h2>
			<button type="button" class="x" aria-label={msg.reading.close} onclick={requestClose}>×</button>
		</header>
		<div class="body">
			<form onsubmit={submit}>
				<label for="question-field">{msg.question.label}</label>
				<textarea
					id="question-field" bind:this={field} bind:value={text} maxlength={QUESTION_MAX_CHARS} rows="3"
					placeholder={who ? msg.question.placeholderOther : msg.question.placeholder}
					disabled={left === 0} aria-describedby="question-left question-privacy" onkeydown={onKey}
				></textarea>
				<div class="meta">
					<span id="question-left">{left > 0 ? msg.question.left(left) : msg.question.noneLeft}</span>
					<span class="chars" class:full={chars >= QUESTION_MAX_CHARS} aria-hidden="true">{chars}/{QUESTION_MAX_CHARS}</span>
				</div>
				{#if left > 0 && !session.writing && examples.length}
					<div class="examples" role="group" aria-labelledby="question-examples">
						<span id="question-examples">{msg.question.examplesLabel}</span>
						{#each examples as e (e.n)}
							<button type="button" class="ex" disabled={ownText} onclick={() => useExample(e)}>{e.q}</button>
						{/each}
					</div>
				{/if}
				<button type="submit" class="primary" bind:this={askButton} disabled={!canAsk}>{msg.question.ask}</button>
				<ReadingPrivacy id="question-privacy" text={msg.question.privacy} />
			</form>

			{#if left === 0 && !session.writing}
				<div class="limit" role="status">
					<p>{msg.question.limit}</p>
					<BotLink place="question" label={msg.question.limitBot} />
				</div>
			{/if}

			{#if session.answers.length}
				<p class="notice">{msg.question.notice}</p>
			{/if}
			{#each session.answers as a (a.id)}
				<article class="answer">
					<p class="asked"><span>{msg.question.asked}</span>{a.question}</p>
					{#if a.status === 'failed' && a.reason === 'busy'}
						<p class="message" role="status">{msg.reading.busy}</p>
					{:else if a.status === 'failed' && a.reason === 'unavailable'}
						<p class="message" role="status">{msg.reading.unavailable}</p>
					{:else}
						{#each a.sections as section}<ReadingBlock {section} ctx={{ mode: 'single', chart: a.chart }} />{/each}
						{#if a.status === 'writing'}
							<p class="writing" role="status"><ReadingLoader size="small" />{msg.question.writing}</p>
						{:else if a.status === 'failed'}
							<div class="stopped" role="status">
								<p>{msg.reading.stopped}</p>
								<button type="button" class="ghost" disabled={session.writing} onclick={() => session.retry(a.id)}>{msg.reading.retry}</button>
							</div>
						{:else}
							<section class="short">
								<h3>{msg.question.short}</h3>
								<p>{say(a.summary ?? '')}</p>
							</section>
							<button type="button" class="ghost" onclick={() => copy(a)}>{copied === a.id ? msg.reading.copied : msg.reading.copy}</button>
						{/if}
					{/if}
				</article>
			{/each}
			{#if session.answers.some((a) => a.status === 'done')}<p class="disclaimer">{msg.reading.disclaimer}</p>{/if}
		</div>
	</div>
</dialog>

<style>
	/* The same sheet as the reading view: the dialog covers the window, the sheet inside it is what you see. */
	.question { box-sizing: border-box; width: 100%; max-width: none; height: 100%; max-height: none; margin: 0; padding: 0; border: 0; background: transparent; color: var(--ink); }
	.question::backdrop { background: color-mix(in srgb, var(--bg) 72%, transparent); backdrop-filter: blur(2px); }
	.sheet { box-sizing: border-box; display: flex; flex-direction: column; width: min(40rem, calc(100% - 2rem)); height: calc(100svh - 2rem); margin: 1rem auto 0; overflow: hidden; background: var(--panel); border: 1px solid var(--line); border-radius: 0.5rem; box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.35); animation: rise 0.28s cubic-bezier(0.2, 0.7, 0.2, 1); }
	@keyframes rise { from { opacity: 0; transform: translateY(0.75rem); } }
	.bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.625rem 0.75rem 0.625rem 1.5rem; border-bottom: 1px solid var(--line); }
	h2 { margin: 0; min-width: 0; font: 500 1.125rem/1.2 var(--serif); color: var(--ink); overflow-wrap: anywhere; }
	.x { flex: none; display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; background: none; border: 1px solid var(--line); border-radius: 50%; color: var(--ink); font: 400 1.25rem/1 var(--sans); }
	.x:hover { border-color: var(--metal); color: var(--metal); transform: none; }
	.body { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 1.5rem 1.5rem 2.5rem; }

	form { display: flex; flex-direction: column; gap: 0.5rem; }
	label { font-size: 0.75rem; color: var(--dim); }
	textarea { box-sizing: border-box; width: 100%; min-height: 5.5rem; resize: vertical; padding: 0.625rem 0.75rem; background: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: var(--control-radius); font: 400 1rem/1.5 var(--sans); }
	textarea:focus { outline: none; border-color: var(--metal); }
	textarea:disabled { opacity: 0.5; }
	textarea::placeholder { color: var(--faint); }
	.meta { display: flex; justify-content: space-between; gap: 1rem; font-size: 0.75rem; color: var(--dim); }
	.chars { font: 400 0.75rem var(--mono); font-variant-numeric: tabular-nums; color: var(--faint); }
	.chars.full { color: var(--metal); }
	/* The examples: quiet chips that wrap, under their own small line. */
	.examples { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.25rem 0 0.5rem; }
	.examples span { width: 100%; font-size: 0.75rem; color: var(--dim); }
	.ex { padding: 0.4375rem 0.875rem; background: none; border: 1px solid var(--line); border-radius: var(--chip-radius); color: var(--ink); font: 400 0.8125rem/1.35 var(--sans); text-align: left; }
	@media (hover: hover) { .ex:hover:not(:disabled) { border-color: var(--metal); color: var(--metal); } }
	.ex:disabled { opacity: 0.45; cursor: default; }
	.ex:hover { transform: none; }
	.ex:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	.primary { border-radius: var(--control-radius); width: 100%; padding: 0.875rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); font: 600 0.875rem var(--sans); }
	.primary:disabled { opacity: 0.4; cursor: default; transform: none; }

	.limit { margin-top: 1.5rem; padding: 0.875rem 1rem; border: 1px solid var(--line); border-radius: 0.375rem; }
	.limit p { margin: 0 0 0.75rem; color: var(--dim); font-size: 0.875rem; line-height: 1.5; }
	.notice { margin: 2rem 0 0; padding: 0.5rem 0.75rem; border-left: 2px solid var(--metal); background: color-mix(in srgb, var(--metal) 8%, transparent); color: var(--dim); font-size: 0.8125rem; line-height: 1.45; }
	.answer { margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
	.notice + .answer { border-top: 0; padding-top: 0; margin-top: 1.5rem; }
	.asked { margin: 0 0 1.25rem; font: italic 400 1.125rem/1.4 var(--serif); color: var(--ink); overflow-wrap: anywhere; white-space: pre-line; }
	.asked span { display: block; margin-bottom: 0.25rem; font: 600 0.625rem var(--sans); font-style: normal; letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	.writing, .message { margin: 1rem 0 0; color: var(--dim); font-size: 0.9375rem; }
	.writing { display: flex; align-items: center; gap: 0.625rem; }
	.stopped p { margin: 1rem 0 0.75rem; color: var(--dim); }
	.short { margin: 1.5rem 0 1rem; }
	.short h3 { margin: 0 0 0.375rem; font: 500 1.125rem var(--serif); }
	.short p { margin: 0; font-size: 1rem; line-height: 1.65; }
	.ghost { border-radius: var(--control-radius); padding: 0.625rem 1rem; background: none; border: 1px solid var(--line); color: var(--ink); font: 500 0.875rem var(--sans); }
	.ghost:hover:not(:disabled) { border-color: var(--metal); color: var(--metal); }
	.disclaimer { margin: 2rem 0 0; color: var(--faint); font-size: 0.8125rem; font-style: italic; }

	/* Phones (the page's own breakpoint): the sheet fills the screen. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.sheet { width: 100%; height: 100dvh; margin: 0; border: 0; border-radius: 0; box-shadow: none; padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left); }
		.bar { padding-left: 1rem; }
		h2 { font-size: 1rem; }
		.body { padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom)); }
	}
	@media (pointer: coarse) {
		.x { width: 2.75rem; height: 2.75rem; }
		.ghost, .primary, .ex { min-height: 2.75rem; }
	}
</style>

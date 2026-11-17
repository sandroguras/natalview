<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { readingFilename, readingText } from '$lib/reading/plainText';
	import { distinctNames } from '$lib/content/pair';
	import { people } from '$lib/people/store.svelte';
	import { showNames } from '$lib/reading/marks';
	import type { AnyTopic } from '$lib/reading/session.svelte';
	import { closeReadingView, getReadingSession, openReadingView, REOPEN_EVENT, takeOpener } from '$lib/reading/view';
	import { copyText } from '$lib/ui/clipboard';
	import { downloadText } from '$lib/ui/download';
	import ReadingBlock from './ReadingBlock.svelte';
	import ReadingLoader from './ReadingLoader.svelte';
	import TipLink from '$lib/ui/TipLink.svelte';
	import PlanOffer from '$lib/account/PlanOffer.svelte';
	import { account } from '$lib/account/store.svelte';

	/**
	 * The reading, over the page: a full-screen sheet on phones, a book-width column over the dimmed chart on
	 * larger screens. Closed by ×, Escape, the dimmed area, or Back (it lives in the page's history).
	 */
	let { topics, topicName, onpick }: {
		/** The topics of the current mode (single or pair), for the "another side" buttons. */
		topics: readonly AnyTopic[];
		topicName: (t: AnyTopic) => string;
		/** Another topic picked inside the view: the page sets its select and starts that reading. */
		onpick: (t: AnyTopic) => void;
	} = $props();

	const msg = $derived(i18n.m);
	const reading = getReadingSession();
	const entry = $derived(reading.shown);
	/** The chart (and sky) the shown reading was written from. */
	const ctx = $derived(entry?.ctx ?? null);
	const open = $derived(!!page.state.reading && !!entry && !!ctx);
	/** A saved person's chart (not the visitor's): the title names them. */
	const about = $derived(reading.mode === 'single' && people.pairNames && !people.pairNames.b ? people.pairNames.a : null);
	/** The account turned the reading away (not a failure): sign in, the plan, or the day's limit. */
	const gate = $derived(entry?.status === 'failed' && (entry.reason === 'sign_in' || entry.reason === 'plan' || entry.reason === 'limit') ? entry.reason : null);
	// A gate has no reading to name: the plain title, whatever the mode or topic asked for.
	const title = $derived(
		entry
			? gate
				? msg.reading.titlePlain
				: entry.dateLabel
					? msg.sky.viewTitle(entry.dateLabel)
					: reading.mode === 'single' && about
						? msg.people.readingTitle(about, topicName(entry.topic))
						: (reading.mode === 'pair' ? msg.reading.titlePair : msg.reading.title)(topicName(entry.topic))
			: ''
	);
	/** The day's limit was the plan's: the server says so, else what this page knows of the account. */
	const onPlan = $derived(entry?.plan ?? account.plan?.active === true);
	const others = $derived(entry ? topics.filter((t) => t !== entry.topic) : []);

	let dialog = $state<HTMLDialogElement>();

	// The server turned the reading away for a missing sign-in: the sign-in sheet can't show over this dialog, so the
	// view closes, and the session opens it again once the reading goes on after the sign-in.
	$effect(() => {
		if (open && gate === 'sign_in') requestClose();
	});
	$effect(() => {
		reading.reopen = () => openReadingView();
		return () => (reading.reopen = null);
	});
	let scroller = $state<HTMLElement>();

	let copied = $state(false);

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
			document.documentElement.style.overflow = 'hidden';
		} else if (!open && dialog.open) dialog.close();
	});

	/**
	 * However the dialog closed (Back, ×, or the browser closing it itself, as Chrome does on a second Escape),
	 * tidy up here and drop the history entry if it is still there, so the page scrolls and the button works again.
	 */
	function onClose() {
		document.documentElement.style.overflow = '';
		copied = false;
		takeOpener()?.focus({ preventScroll: true });
		closeReadingView();
	}

	// A new topic starts at its top.
	$effect(() => {
		void entry?.topic;
		void tick().then(() => scroller?.scrollTo({ top: 0 }));
	});

	/**
	 * ×, Escape and the dimmed area close the dialog themselves; onClose then drops the history entry. Closing
	 * never waits on the browser's Back handling, which some browsers deliver late or not at all.
	 */
	function requestClose() {
		if (dialog?.open) dialog.close();
		// Tidy up now too, not only when the close event arrives (some browsers deliver it late); both are idempotent.
		onClose();
	}
	function onCancel(e: Event) {
		e.preventDefault();
		requestClose();
	}
	function onBackdrop(e: MouseEvent) {
		if (e.target === dialog) requestClose();
	}

	// The button asks again while the history entry is still there (its Back never arrived): show the dialog anyway.
	$effect(() => {
		const reopen = () => {
			if (open && dialog && !dialog.open) {
				dialog.showModal();
				document.documentElement.style.overflow = 'hidden';
			}
		};
		window.addEventListener(REOPEN_EVENT, reopen);
		return () => window.removeEventListener(REOPEN_EVENT, reopen);
	});

	const plain = () => (entry && ctx && entry.summary !== null ? readingText({ sections: entry.sections, summary: entry.summary }, ctx, title, msg, people.pairNames) : '');
	async function copy() {
		if (!entry) return;
		if (await copyText(plain())) {
			copied = true;
			setTimeout(() => (copied = false), 2200);
		}
		track('reading_save', { how: 'copy', topic: entry.topic, mode: reading.mode });
	}
	function save() {
		if (!entry) return;
		downloadText(readingFilename(reading.mode, entry.topic), plain());
		track('reading_save', { how: 'txt', topic: entry.topic, mode: reading.mode });
	}
</script>

<dialog bind:this={dialog} class="reading" aria-labelledby="reading-title" oncancel={onCancel} onclose={onClose} onclick={onBackdrop}>
	<div class="sheet">
		<header class="bar">
			<h2 id="reading-title" title={title}>{title}</h2>
			<div class="tools">
				<!-- Copy and Save up here too, like the header's pill buttons; faded until the reading is finished. -->
				<button
					type="button" class="tool" disabled={entry?.status !== 'done'} onclick={copy}
					aria-label={copied ? msg.reading.copied : msg.reading.copy} title={msg.reading.copy}
				>
					{#if copied}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
					{:else}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></svg>
					{/if}
					<span>{copied ? msg.reading.copied : msg.reading.copyShort}</span>
				</button>
				<button
					type="button" class="tool" disabled={entry?.status !== 'done'} onclick={save}
					aria-label={msg.reading.save} title={msg.reading.save}
				>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" /></svg>
					<span>{msg.reading.saveShort}</span>
				</button>
				<button type="button" class="x" aria-label={msg.reading.close} onclick={requestClose}>×</button>
			</div>
		</header>
		<div class="body" bind:this={scroller}>
			{#if entry && ctx}
				{#if gate !== 'plan' && gate !== 'limit'}<p class="notice">{msg.reading.notice}</p>{/if}

				{#if gate === 'plan'}
					<PlanOffer where="reading" reason="plan" />
				{:else if gate === 'limit'}
					<p class="message" role="status">{onPlan ? msg.reading.limitPlan : msg.reading.limitFree}</p>
					{#if !onPlan}<PlanOffer where="reading" />{/if}
				{:else if gate === 'sign_in'}
					<!-- Waiting for a sign-in (the view normally closes for it): never the "stopped early" line. -->
					<div class="stopped" role="status">
						<p>{msg.account.readNeedsAccount}</p>
						<button type="button" class="ghost" onclick={() => reading.retry()}>{msg.account.signIn}</button>
					</div>
				{:else if entry.status === 'failed' && entry.reason === 'busy'}
					<p class="message" role="status">{msg.reading.busy}</p>
				{:else if entry.status === 'failed' && entry.reason === 'unavailable'}
					<p class="message" role="status">{msg.reading.unavailable}</p>
				{:else}
					{#each entry.sections as section}<ReadingBlock {section} {ctx} />{/each}

					{#if entry.status === 'writing' && entry.sections.length === 0}
						<!-- Before the first section: the home screen's wheel turning like a clock, and what is happening, step by step. -->
						<div role="status"><ReadingLoader size="big" steps={msg.reading.steps} /></div>
					{:else if entry.status === 'writing'}
						<p class="writing" role="status">
							<ReadingLoader size="small" />
							{msg.reading.writing}
						</p>
					{:else if entry.status === 'failed'}
						<div class="stopped" role="status">
							<p>{msg.reading.stopped}</p>
							<button type="button" class="ghost" onclick={() => reading.retry()}>{msg.reading.retry}</button>
						</div>
					{:else}
						<section class="summary">
							<h3>{msg.reading.summary}</h3>
							<p>{showNames(entry.summary ?? "", distinctNames(people.pairNames, msg), msg)}</p>
						</section>
						{#if entry.short}
							<p class="short">{msg.reading.shortNote}</p>
							<PlanOffer where="short_end" />
						{/if}
						<p class="disclaimer">{msg.reading.disclaimer}</p>

						<div class="keep">
							<p>{msg.reading.keep}</p>
							<div class="row">
								<button type="button" class="ghost" onclick={copy}>{copied ? msg.reading.copied : msg.reading.copy}</button>
								<button type="button" class="ghost" onclick={save}>{msg.reading.save}</button>
							</div>
						</div>

						{#if others.length}
							<div class="more">
								<p>{reading.mode === 'pair' ? msg.reading.morePair : msg.reading.more}</p>
								<div class="row">
									{#each others as t}<button type="button" class="ghost" onclick={() => onpick(t)}>{topicName(t)}</button>{/each}
								</div>
							</div>
						{/if}

						<!-- Last, once the visitor has had the whole reading: a quiet thank-you, never before it. -->
						<div class="thanks">
							<p>{msg.reading.tipLead}</p>
							<TipLink place="reading" button />
						</div>
					{/if}
				{/if}
			{/if}
		</div>
	</div>
</dialog>

<style>
	/* The dialog covers the window; the sheet inside it is what you see. A click on the dialog itself is the backdrop. */
	.reading { box-sizing: border-box; width: 100%; max-width: none; height: 100%; max-height: none; margin: 0; padding: 0; border: 0; background: transparent; color: var(--ink); }
	.reading::backdrop { background: color-mix(in srgb, var(--bg) 72%, transparent); backdrop-filter: blur(2px); }
	.sheet { box-sizing: border-box; display: flex; flex-direction: column; width: min(40rem, calc(100% - 2rem)); height: calc(100svh - 2rem); margin: 1rem auto 0; overflow: hidden; background: var(--panel); border: 1px solid var(--line); border-radius: 0.5rem; box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.35); animation: rise 0.28s cubic-bezier(0.2, 0.7, 0.2, 1); }
	@keyframes rise { from { opacity: 0; transform: translateY(0.75rem); } }

	.bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.625rem 0.75rem 0.625rem 1.5rem; border-bottom: 1px solid var(--line); }
	/* keep-all: a CJK heading breaks at its spaces and marks, not inside a word. */
	h2 { margin: 0; font: 500 1.125rem/1.2 var(--serif); color: var(--ink); word-break: keep-all; line-break: strict; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.x { flex: none; display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; background: none; border: 1px solid var(--line); border-radius: 50%; color: var(--ink); font: 400 1.25rem/1 var(--sans); }
	.x:hover { border-color: var(--metal); color: var(--metal); transform: none; }
	.tools { flex: none; display: flex; align-items: center; gap: 0.5rem; }
	/* The same pill as the header's Light / language buttons. */
	.tool { display: inline-flex; align-items: center; gap: 0.375rem; height: 2.25rem; padding: 0 0.75rem 0 0.625rem; background: transparent; border: 1px solid var(--line); border-radius: 62.4375rem; color: var(--ink); font: 500 0.75rem var(--sans); }
	.tool svg { width: 1rem; height: 1rem; color: var(--metal); }
	.tool:hover:not(:disabled) { border-color: var(--metal); transform: none; }
	.tool:disabled { opacity: 0.35; cursor: default; transform: none; }
	/* A little more air before the close button than between the two tools. */
	.tools .x { margin-left: 0.25rem; }

	.body { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 1.5rem 1.5rem 2.5rem; }
	.notice { margin: 0 0 2rem; padding: 0.5rem 0.75rem; border-left: 2px solid var(--metal); background: color-mix(in srgb, var(--metal) 8%, transparent); color: var(--dim); font-size: 0.8125rem; line-height: 1.45; }
	.writing, .message { margin: 2rem 0 0; color: var(--dim); font-size: 0.9375rem; }
	.writing { display: flex; align-items: center; gap: 0.625rem; }
	@keyframes breathe { 50% { opacity: 0.45; } }
	.stopped { margin-top: 2rem; }
	.stopped p { margin: 0 0 0.75rem; color: var(--dim); }

	.summary { margin-top: 2.5rem; padding-top: 1.75rem; border-top: 1px solid var(--line); }
	.summary h3 { margin: 0 0 0.5rem; font: 500 1.25rem var(--serif); }
	.summary p { margin: 0; font-size: 1rem; line-height: 1.65; }
	.short { margin: 1.5rem 0 0; color: var(--dim); font-size: 0.9375rem; line-height: 1.5; }
	.disclaimer { margin: 1.25rem 0 0; color: var(--faint); font-size: 0.8125rem; font-style: italic; }

	.keep, .more { margin-top: 2.25rem; }
	/* The thank-you: set apart by a rule and more air, so it reads as an aside after the reading, not part of it. */
	.thanks { margin-top: 2.75rem; padding-top: 1.75rem; border-top: 1px solid var(--line); }
	.thanks p { margin: 0 0 0.75rem; color: var(--dim); font-size: 0.8125rem; }
	.keep p, .more p { margin: 0 0 0.625rem; color: var(--dim); font-size: 0.8125rem; }
	.row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
	.ghost { padding: 0.625rem 1rem; background: none; border: 1px solid var(--line); color: var(--ink); font: 500 0.875rem var(--sans); }
	.ghost:hover { border-color: var(--metal); color: var(--metal); }

	/* Phones (the page's own breakpoint): the sheet fills the screen. */
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.sheet { width: 100%; height: 100dvh; margin: 0; border: 0; border-radius: 0; box-shadow: none; padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left); }
		.bar { padding-left: 1rem; }
		/* Phones: the tools become round icons the size of the close button; their names stay for screen readers. */
		.tool { justify-content: center; width: 2.25rem; padding: 0; }
		.tool span { display: none; }
		/* With three round buttons beside it, the title may take two lines rather than being cut off. */
		h2 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; white-space: normal; font-size: 1rem; line-height: 1.2; }
		.body { padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom)); }
	}
	@media (pointer: coarse) {
		.x { width: 2.75rem; height: 2.75rem; }
		.tool { height: 2.75rem; min-width: 2.75rem; }
		.ghost { min-height: 2.75rem; }
		.row .ghost { flex: 1 1 auto; }
	}
</style>

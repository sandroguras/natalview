<script lang="ts">
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { dateEcho } from '$lib/time/dates';
	import type { Chart } from '$lib/astro/types';
	import { track } from '$lib/analytics';
	import { chartSummary } from '$lib/content/placements';
	import type { ExportMeta } from '$lib/export/aiText';
	import type { ReadingTopic } from '$lib/reading/types';
	import type { ShareState } from '$lib/share/link';
	import ResultActions from './ResultActions.svelte';
	import AddPairButton from './AddPairButton.svelte';
	import SavePerson from '$lib/people/SavePerson.svelte';
	import type { BirthFormValue } from '$lib/form/types';
	import YourSky from '$lib/transits/YourSky.svelte';
	import { useSky } from '$lib/transits/context';
	import { people } from '$lib/people/store.svelte';
	import { QuestionSession } from '$lib/question/session.svelte';
	import { QUESTIONS_KEY } from '$lib/question/limit';
	import BotLink from './BotLink.svelte';
	import QuestionView from './QuestionView.svelte';
	import { shareFragment } from '$lib/share/short';
	import { YearSession } from '$lib/year/session.svelte';
	import { yearRequest } from '$lib/year/purchase.svelte';
	import YearView from '$lib/year/YearView.svelte';

	let {
		chart, meta, share, mismatch, onedit, onexpand, onnew, onsettle, onpair, form, still = false, shared = false, topic = $bindable()
	}: {
		/** The birth details on screen, for "Save to My people". */
		form?: BirthFormValue;
		chart: Chart; meta: ExportMeta; share: ShareState; mismatch: boolean; onedit: () => void;
		/** The reading focus, shared with the action block under the chart data. */
		topic: ReadingTopic;
		/** Opened from a share link: appear as is, without the fade-in. */
		still?: boolean;
		/** Someone else's chart from a share link: say so, and offer a way to cast your own. */
		shared?: boolean;
		onnew?: () => void;
		/** true just before a drawer opens, false once the last one has finished closing. */
		onexpand?: (open: boolean) => void;
		/** Ends the wheel's build animation, so a picture taken from it shows the finished chart. */
		onsettle?: () => void;
		/** "Compatibility: add a second person": opens the second form. */
		onpair?: () => void;
	} = $props();

	const msg = $derived(i18n.m);
	const skyOf = useSky();
	/** With the day's sky on, the Your sky block takes the summary's place; everything else stays. */
	const skyOn = $derived(!!skyOf()?.on);

	const big3 = $derived(
		(chart.input.timeKnown ? (['sun', 'moon', 'asc'] as const) : (['sun', 'moon'] as const)).map((id) => {
			const p = chart.points.find((x) => x.id === id)!;
			return { label: id === 'asc' ? msg.result.rising : id === 'sun' ? msg.result.sun : msg.result.moon, sign: p.sign };
		})
	);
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

	/** "Your 2027": the months for this chart, in this language. */
	const year = new YearSession();
	$effect(() => year.setSource(chart, i18n.locale));
	let yearView = $state<ReturnType<typeof YearView>>();
	let yearButton = $state<HTMLButtonElement>();
	// Back from Stripe's payment page: the year opens over the chart it was bought for.
	$effect(() => {
		if (yearRequest.open && yearView) {
			yearRequest.open = false;
			yearView.show(yearButton);
		}
	});

	/** "10 March 1990, 09:15 · Kyiv, Ukraine" for the shared-chart caption. */
	const sharedLine = $derived.by(() => {
		return `${dateEcho(meta.date, LOCALE_INFO[i18n.locale].intl)}${meta.time ? `, ${meta.time}` : ''} · ${meta.placeLabel}`;
	});
</script>

<div class="result" class:still>
	{#if shared}<p class="shared"><span>{msg.result.sharedChart}</span>{sharedLine}</p>{/if}
	<ul class="big3">
		{#each big3 as b}
			<li><small>{b.label}</small><span><span class="sym {elementOf(b.sign)}">{SIGN_GLYPHS[b.sign]}</span> {msg.signs[b.sign]}</span></li>
		{/each}
	</ul>
	{#if skyOn}<YourSky />{:else}<p class="blurb">{chartSummary(i18n.texts, chart)}</p>{/if}

	{#if mismatch}<p class="warn">{msg.result.mismatch}</p>{/if}
	{#if chart.houseSystemUsed && chart.houseSystemUsed !== chart.input.settings.houseSystem}
		<p class="note">{msg.result.polarHouses}</p>
	{/if}
	{#if chart.moonUncertain}
		<p class="note">{msg.result.unknownTime}</p>
	{/if}

	<ResultActions {chart} {meta} {share} bind:topic place="top" {onexpand} {onsettle}>
		{#snippet more()}
			<!-- With "Get my reading": the other texts written for the visitor. -->
			<button class="ask" onclick={(e) => questionView?.show(e.currentTarget)}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.75 3.75h18.5v13h-9.75l-5.25 4v-4h-3.5z" /><path d="M9.6 8.4a2.4 2.4 0 1 1 3.2 2.27c-.48.18-.8.64-.8 1.15v.6" /><path d="M12 14.6v.01" /></svg>
				<span class="t"><strong>{who ? msg.question.buttonOf(who) : msg.question.button}</strong><small>{questions.left > 0 ? msg.question.left(questions.left) : msg.question.noneLeft}</small></span>
			</button>
			<button class="deep" bind:this={yearButton} onclick={(e) => { track('click_deep_reading', { offer: 'year' }); yearView?.show(e.currentTarget); }}>
				<span>{msg.year.button}</span>{#if !year.paid}<em>{msg.year.price}</em>{/if}
			</button>
		{/snippet}
	</ResultActions>
	{#if form}<SavePerson {chart} {form} />{/if}
	{#if onpair}<AddPairButton onclick={onpair} />{/if}
	<BotLink place="result" />
	{#if shared && onnew}
		<button class="own" onclick={onnew}>{msg.buttons.makeOwn}</button>
	{/if}
	<button class="edit" onclick={onedit}>{msg.buttons.editDetails}</button>
</div>

<YearView bind:this={yearView} session={year} {chart} fragment={shareFragment(share)} {shared} {who} />
<QuestionView bind:this={questionView} session={questions} {who} />

<style>
	/* A slow fade-in that never blocks: the buttons work from the first frame. */
	.result { animation: rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) both; }
	@keyframes rise { from { opacity: 0; transform: translateY(0.625rem); } to { opacity: 1; transform: none; } }
	/* Sun, Moon, Rising flare up one after another, top to bottom: each row out of a soft blur, its sign's
	   glyph in a brief burst of its element's colour that fades to rest. */
	.big3 li { animation: sign-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: var(--d); }
	.big3 li .sym { display: inline-block; animation: sign-flare 1.8s ease-out both; animation-delay: var(--d); }
	.big3 li:nth-child(1) { --d: 0.25s; }
	.big3 li:nth-child(2) { --d: 0.65s; }
	.big3 li:nth-child(3) { --d: 1.05s; }
	@keyframes sign-in {
		from { opacity: 0; filter: blur(0.375rem); transform: translateY(0.375rem); }
		to { opacity: 1; filter: none; transform: none; }
	}
	@keyframes sign-flare {
		/* Tuned by the owner on the live page: starts at 5x, a glow 4rem wide. */
		0% { opacity: 0; transform: scale(5); text-shadow: 0 0 4rem currentColor, 0 0 1.75rem currentColor, 0 0 0.675rem currentColor; }
		30% { opacity: 1; transform: scale(1.52); text-shadow: 0 0 3.5rem currentColor, 0 0 1.55rem currentColor, 0 0 0.45rem currentColor; }
		55% { transform: scale(1); text-shadow: 0 0 2.25rem currentColor, 0 0 0.875rem currentColor; }
		100% { text-shadow: 0 0 0 transparent; }
	}
	.still, .still .big3 li, .still .big3 li .sym { animation: none; }
	/* The label column is as wide as the longest label in this language (ASCENDANT, ASZENDENT, 上升…), shared
	   by all three rows through subgrid, so a sign never runs into its label. */
	.big3 { list-style: none; padding: 0; margin: 0 0 0.875rem; display: grid; grid-template-columns: max-content minmax(0, 1fr); column-gap: 0.875rem; }
	.big3 li { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: baseline; font: 400 clamp(1.6875rem, 2.8vw, 2.25rem)/1.22 var(--serif); }
	.big3 small { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); min-width: 3.25rem; }
	.blurb { color: var(--dim); margin: 0 0 0.875rem; max-width: 42ch; font-size: 0.875rem; }
	/* "Ask your chart a question": outlined like the compatibility button, its free questions left under its name.
	   It and the deep reading sit in the reading's zone (ResultActions spaces them). */
	.ask { width: 100%; padding: 0.625rem 0.75rem; display: flex; align-items: center; gap: 0.625rem; background: transparent; border: 1px solid var(--line); color: var(--ink); text-align: left; }
	.ask:hover { border-color: var(--metal); }
	.ask svg { width: 1.25rem; height: 1.25rem; flex: none; fill: none; stroke: var(--metal); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
	.ask .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.0625rem; }
	.ask strong { font: 500 0.875rem var(--sans); }
	.ask small { color: var(--dim); font-size: 0.75rem; font-weight: 400; }
	.deep { width: 100%; padding: 0.75rem; background: transparent; border: 1px solid var(--metal); color: var(--metal); display: flex; justify-content: space-between; align-items: center; gap: 0.625rem; text-align: left; }
	.deep em { font: 500 0.8125rem var(--mono); font-style: normal; }
	.shared { margin: 0 0 0.875rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--line); font-size: 0.8125rem; color: var(--dim); }
	.shared span { display: block; margin-bottom: 0.25rem; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); }
	.own { width: 100%; margin-top: 0.75rem; padding: 0.75rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.own:hover { border-color: var(--metal); }
	.edit { display: block; margin: 1.25rem auto 0; background: none; border: 0; color: var(--dim); font: 400 0.75rem var(--sans); text-decoration: underline; text-underline-offset: 0.1875rem; }
	.edit:hover { color: var(--metal); transform: none; }
	.warn { color: var(--hard); font-size: 0.8125rem; margin: 0 0 0.625rem; }
	.note { color: var(--metal); font-size: 0.75rem; margin: 0 0 0.625rem; }
	/* Touch: 44px targets and 16px text in the select. */
	@media (pointer: coarse) {
		.own { min-height: 2.75rem; }
		.edit { display: flex; align-items: center; min-height: 2.75rem; padding: 0 1rem; margin-top: 0.75rem; }
		.deep, .ask { min-height: 3rem; }
	}
</style>

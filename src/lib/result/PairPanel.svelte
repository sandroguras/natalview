<script lang="ts">
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import { dateEcho } from '$lib/time/dates';
	import type { Chart } from '$lib/astro/types';
	import type { CrossAspect } from '$lib/astro/synastry';
	import { closestContacts, contactText, pairCounts, type PairLabels, type PairTopic } from '$lib/content/pair';
	import { contactMeaning, loadedSynastry, loadSynastry, type SynastryTexts } from '$lib/content/synastry';
	import type { ExportMeta } from '$lib/export/aiText';
	import type { ShareState } from '$lib/share/link';
	import BotLink from './BotLink.svelte';
	import PairActions from './PairActions.svelte';
	import PairChip from './PairChip.svelte';

	/**
	 * The panel in pair view: both Big Threes, the summary, the AI hand-off, Download and Share, the bot's
	 * compatibility reading, and the ways out.
	 */
	let {
		chartA,
		chartB,
		metaA,
		metaB,
		shareA,
		shareB,
		cross,
		labels,
		topic = $bindable(),
		shared = false,
		still = false,
		onchange,
		onback,
		onnew,
		onexpand
	}: {
		chartA: Chart;
		chartB: Chart;
		metaA: ExportMeta;
		metaB: ExportMeta;
		shareA: ShareState;
		shareB: ShareState;
		cross: CrossAspect[];
		labels: PairLabels;
		/** The pair's topic, shared with the actions under the chart data. */
		topic: PairTopic;
		/** Both people came from a pair link someone shared: say so, show both, offer a chart of one's own. */
		shared?: boolean;
		/** Appear at once, without the entrance: a pair opened from its link, the visitor's own one included. */
		still?: boolean;
		/** "Change second person": the second form again, filled in. */
		onchange: () => void;
		/** "Back to one chart": drops the second person. */
		onback: () => void;
		onnew?: () => void;
		onexpand?: (open: boolean) => void;
	} = $props();

	const msg = $derived(i18n.m);
	/** The lines under the closest contacts, in the page's language; until they load, the contacts stand alone. */
	let lines = $state<SynastryTexts | null>(loadedSynastry(i18n.locale));
	$effect(() => {
		let live = true;
		// Already asked for when the second person's form opened (the page), so usually there from the start. If it fails
		// (an old tab after a deploy), the contacts stand alone.
		loadSynastry(i18n.locale)
			.then((t) => {
				if (live) lines = t;
			})
			.catch(() => {});
		return () => {
			live = false;
		};
	});
	/** "your Mars sextile Tanya's Midheaven" opens its own line: the word for "your" gets a capital, a name stays as typed. */
	const capital = (s: string) => (labels.whoA === null ? s.charAt(0).toLocaleUpperCase(i18n.locale) + s.slice(1) : s);
	const closest = $derived(
		closestContacts(cross, topic).map((c) => ({
			key: `${c.a}-${c.b}-${c.type}`,
			text: capital(contactText(c, labels, msg, true)),
			line: contactMeaning(lines, c)
		}))
	);
	const sunOf = (c: Chart) => c.points.find((p) => p.id === 'sun')!.sign;
	const people = $derived([
		{ who: 'a' as const, chart: chartA, meta: metaA, label: labels.a, sun: sunOf(chartA) },
		{ who: 'b' as const, chart: chartB, meta: metaB, label: labels.b, sun: sunOf(chartB) }
	]);
	const rows = $derived([
		{ id: 'sun' as const, label: msg.result.sun },
		{ id: 'moon' as const, label: msg.result.moon },
		{ id: 'asc' as const, label: msg.result.rising }
	]);
	/** A person's sign for a Big Three row; null for a Rising without a birth time. */
	const signOf = (c: Chart, id: 'sun' | 'moon' | 'asc') =>
		id === 'asc' && !c.input.timeKnown ? null : (c.points.find((p) => p.id === id)?.sign ?? null);
	/** "23 August 1979, 14:30 · Kyiv, Ukraine" for the shared caption. */
	const line = (m: ExportMeta) =>
		`${dateEcho(m.date, LOCALE_INFO[i18n.locale].intl)}${m.time ? `, ${m.time}` : ''} · ${m.placeLabel}`;
</script>

<div class="result" class:still>
	{#if shared}
		<div class="shared">
			<span class="cap">{msg.pair.shared}</span>
			{#each people as p (p.who)}
				<p><PairChip who={p.who} sign={p.sun} label={p.label} /> <span class="when">{line(p.meta)}</span></p>
			{/each}
		</div>
	{/if}

	<div class="big3" role="table" aria-label={labels.pair}>
		<div class="row head" role="row">
			<span role="columnheader"></span>
			{#each people as p (p.who)}
				<span class="head-cell" role="columnheader"><PairChip who={p.who} sign={p.sun} label={p.label} /></span>
			{/each}
		</div>
		{#each rows as r (r.id)}
			<div class="row sign" role="row">
				<small role="rowheader">{r.label}</small>
				{#each people as p (p.who)}
					{@const sign = signOf(p.chart, r.id)}
					<span role="cell">
						{#if sign === null}
							<em class="unknown">{msg.pair.timeUnknownCell}</em>
						{:else}
							<span class="sym {elementOf(sign)}">{SIGN_GLYPHS[sign]}</span> {msg.signs[sign]}
						{/if}
					</span>
				{/each}
			</div>
		{/each}
	</div>

	<p class="blurb">{pairCounts(cross, msg)}</p>
	{#if closest.length}
		<h3 class="cap" id="pair-closest">{msg.pair.closestHead}</h3>
		<ul class="closest" aria-labelledby="pair-closest">
			{#each closest as c (c.key)}
				<li>
					<strong>{c.text}</strong>{#if c.line}<span>{c.line}</span>{/if}
				</li>
			{/each}
		</ul>
	{/if}
	{#each people as p (p.who)}
		{#if !p.chart.input.timeKnown}<p class="note">{msg.pair.unknownTime(p.label)}</p>{/if}
	{/each}

	<div class="actions">
		<PairActions
			{chartA}
			{chartB}
			{metaA}
			{metaB}
			{shareA}
			{shareB}
			{cross}
			{labels}
			bind:topic
			place="top"
			{onexpand}
		/>
		<BotLink place="pair" />
	</div>

	{#if shared && onnew}
		<button class="own" onclick={onnew}>{msg.buttons.makeOwn}</button>
	{/if}
	<div class="ways">
		<button class="link" onclick={onchange}>{msg.pair.change}</button>
		<button class="link" onclick={onback}>{msg.pair.back}</button>
	</div>
</div>

<style>
	.result {
		animation: rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(0.625rem);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
	/* The single chart's flare-in, row by row, both people's signs together. */
	.big3 .sign {
		animation: sign-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: var(--d);
	}
	.big3 .sign .sym {
		display: inline-block;
		animation: sign-flare 1.8s ease-out both;
		animation-delay: var(--d);
	}
	.big3 .sign:nth-child(2) {
		--d: 0.25s;
	}
	.big3 .sign:nth-child(3) {
		--d: 0.65s;
	}
	.big3 .sign:nth-child(4) {
		--d: 1.05s;
	}
	@keyframes sign-in {
		from {
			opacity: 0;
			filter: blur(0.375rem);
			transform: translateY(0.375rem);
		}
		to {
			opacity: 1;
			filter: none;
			transform: none;
		}
	}
	@keyframes sign-flare {
		0% {
			opacity: 0;
			transform: scale(5);
			text-shadow:
				0 0 4rem currentColor,
				0 0 1.75rem currentColor,
				0 0 0.675rem currentColor;
		}
		30% {
			opacity: 1;
			transform: scale(1.52);
			text-shadow:
				0 0 3.5rem currentColor,
				0 0 1.55rem currentColor,
				0 0 0.45rem currentColor;
		}
		55% {
			transform: scale(1);
			text-shadow:
				0 0 2.25rem currentColor,
				0 0 0.875rem currentColor;
		}
		100% {
			text-shadow: 0 0 0 transparent;
		}
	}
	.still,
	.still .big3 .sign,
	.still .big3 .sign .sym {
		animation: none;
	}

	.shared {
		margin: 0 0 1.125rem;
		padding-bottom: 0.75rem;
		border-bottom: 1px solid var(--line);
		font-size: 0.8125rem;
		color: var(--dim);
	}
	.cap {
		display: block;
		margin-bottom: 0.5rem;
		font: 600 0.625rem var(--sans);
		letter-spacing: 0.13em;
		text-transform: uppercase;
		color: var(--metal);
	}
	/* The chip in its own column, so both people's lines wrap the same way. */
	/* The chip as wide as its label, up to 65%: a long saved name wraps instead of pushing the line off screen. */
	.shared p {
		display: grid;
		grid-template-columns: fit-content(65%) minmax(0, 1fr);
		align-items: baseline;
		gap: 0.5rem;
		margin: 0 0 0.5rem;
	}
	.shared p:last-child {
		margin-bottom: 0;
	}
	.shared p > :global(.chip) {
		min-width: 0;
	}

	/* Two people side by side, smaller than the single Big Three so "Sagittarius" fits twice on a 375px phone.
	   The label column is as wide as the longest label in this language, shared through subgrid. */
	.big3 {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr) minmax(0, 1fr);
		column-gap: 0.75rem;
		margin: 0 0 1rem;
	}
	.row {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: subgrid;
		align-items: baseline;
	}
	.head-cell {
		min-width: 0;
	}
	.head {
		align-items: center;
		margin-bottom: 0.375rem;
	}
	.head-cell {
		min-width: 0;
	}
	.sign {
		font: 400 clamp(1.1875rem, 1.9vw, 1.5rem)/1.3 var(--serif);
		padding: 0.25rem 0;
		border-top: 1px solid color-mix(in srgb, var(--line) 60%, transparent);
	}
	.sign > span {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.big3 small {
		font: 600 0.625rem var(--sans);
		letter-spacing: 0.13em;
		text-transform: uppercase;
		color: var(--dim);
	}
	.unknown {
		font: italic 400 0.8125rem var(--sans);
		color: var(--faint);
	}
	@container (max-width: 22rem) {
		.big3 {
			column-gap: 0.5rem;
		}
	}
	/* The narrowest phones: Sun, Moon and Rising go above their two signs, so "Wassermann" or "Capricornio" fits twice. */
	@container (max-width: 17.5rem) {
		.big3 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.row > :first-child {
			grid-column: 1 / -1;
		}
	}
	.blurb {
		color: var(--dim);
		margin: 0 0 0.875rem;
		font-size: 0.875rem;
	}
	/* The closest contacts: each named, with its line under it. */
	h3.cap {
		margin: 0 0 0.5rem;
	}
	.closest {
		list-style: none;
		margin: 0 0 1rem;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.closest li {
		display: flex;
		flex-direction: column;
		gap: 0.1875rem;
		padding-left: 0.75rem;
		border-left: 1px solid var(--line);
	}
	.closest strong {
		font: 500 0.875rem/1.4 var(--sans);
		color: var(--ink);
		overflow-wrap: anywhere;
	}
	.closest span {
		font-size: 0.8125rem;
		line-height: 1.5;
		color: var(--dim);
	}
	.note {
		color: var(--metal);
		font-size: 0.75rem;
		margin: 0 0 0.625rem;
	}
	.actions {
		margin-top: 1.25rem;
	}
	.own {
		border-radius: var(--control-radius);
		width: 100%;
		margin-top: 0.75rem;
		padding: 0.75rem;
		background: transparent;
		border: 1px solid var(--line);
		color: var(--ink);
	}
	.own:hover {
		border-color: var(--metal);
	}
	.ways {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.25rem 1.25rem;
		margin-top: 1.25rem;
	}
	.link {
		background: none;
		border: 0;
		padding: 0.25rem 0.25rem;
		color: var(--dim);
		font: 400 0.75rem var(--sans);
		text-decoration: underline;
		text-underline-offset: 0.1875rem;
	}
	.link:hover {
		color: var(--metal);
		transform: none;
	}
	@media (pointer: coarse) {
		.own {
			min-height: 2.75rem;
		}
		.ways {
			margin-top: 0.75rem;
			gap: 0.25rem 0.75rem;
		}
		.link {
			display: inline-flex;
			align-items: center;
			min-height: 2.75rem;
			padding: 0 0.75rem;
			font-size: 0.8125rem;
		}
	}
</style>

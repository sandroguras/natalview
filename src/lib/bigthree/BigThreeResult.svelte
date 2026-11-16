<script lang="ts">
	import { formatLon } from '$lib/astro/format';
	import { SIGN_GLYPHS, elementOf } from '$lib/astro/glyphs';
	import type { ExportMeta } from '$lib/export/aiText';
	import { markOwnLink } from '$lib/form/draft';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO, pagePath } from '$lib/i18n/locales';
	import type { ShareState } from '$lib/share/link';
	import { shareFragment } from '$lib/share/short';
	import { copyText } from '$lib/ui/clipboard';
	import { spans } from '$lib/ui/inline';
	import { warmLink } from '$lib/ui/warm';
	import { dateEcho } from '$lib/time/dates';
	import { vedicFragment } from '$lib/vedic/vedicLink';
	import { track } from '$lib/analytics';
	import { summarize, type BigPoint, type BigPointId, type BigThree } from './bigThree';

	/**
	 * The Big three result (mockup variant A): the birth, the headline and the sentence under it, Sun / Moon / Rising
	 * in a Western and a Vedic column with → (moves), = (stays) or ≈ (depends on the birth time) exactly between them,
	 * then Share, the two full charts and a new birth.
	 */
	let { bigThree, meta, share, shared, onagain }: {
		bigThree: BigThree;
		meta: ExportMeta;
		share: ShareState;
		/** Someone else's big three, from a link: neutral words, "Make your own". */
		shared: boolean;
		onagain: () => void;
	} = $props();
	const m = $derived(i18n.m);
	const b3 = $derived(m.bigThree);

	const ORDER: BigPointId[] = ['sun', 'moon', 'asc'];
	const pointOf = (id: BigPointId) => bigThree.points.find((p) => p.id === id) ?? null;
	/** The sign each point is in, for the sentence (the Western one: "stays in" names a sign both columns share). */
	const signNames = $derived(
		Object.fromEntries(ORDER.map((id) => [id, m.signs[pointOf(id)?.western.signs[0] ?? 0]])) as Record<BigPointId, string>
	);
	const text = $derived(b3.summary({ ...summarize(bigThree), shared, signs: signNames }));
	const birthLine = $derived(
		`${dateEcho(meta.date, LOCALE_INFO[i18n.locale].intl)} · ${meta.time ?? b3.timeUnknown} · ${meta.placeLabel}`
	);

	/** Degrees and minutes inside the sign, cut to the minute as on the other pages: 9°59′. */
	function dm(lon: number): string {
		const { deg, min } = formatLon(lon);
		return `${deg}°${String(min).padStart(2, '0')}′`;
	}
	const mark = (p: BigPoint) => (p.shift === 'moves' ? '→' : p.shift === 'stays' ? '=' : '≈');

	const natalHref = $derived(`${pagePath(i18n.locale, 'home')}#${shareFragment(share)}`);
	const vedicHref = $derived(`${pagePath(i18n.locale, 'vedic')}#${vedicFragment(share)}`);
	const pageUrl = $derived(`${location.origin}${pagePath(i18n.locale, 'big-three')}#${shareFragment(share)}`);
	/** The visitor's own big three opens as theirs on the full chart pages, not as shared. */
	function leave(e: MouseEvent, href: string) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		if (!shared) markOwnLink(href);
	}

	let copied = $state(false);
	let copiedTimer = 0;
	async function shareIt() {
		if (navigator.share) {
			try {
				await navigator.share({ url: pageUrl, title: b3.head.title });
				track('share_native', { mode: 'big-three' });
				return;
			} catch (e) {
				// Closed by the visitor: nothing to do. Refused by the browser: copy the link instead.
				if (e instanceof DOMException && e.name === 'AbortError') return;
			}
		}
		if (await copyText(pageUrl)) {
			track('share_link', { mode: 'big-three' });
			copied = true;
			clearTimeout(copiedTimer);
			copiedTimer = window.setTimeout(() => (copied = false), 2000);
		}
	}
</script>

{#snippet marked(t: string)}{#each spans(t) as s, i (i)}{#if s.em}<em>{s.text}</em>{:else if s.b}<b>{s.text}</b>{:else}{s.text}{/if}{/each}{/snippet}
{#snippet sign(k: number)}<span class="sym {elementOf(k)}">{SIGN_GLYPHS[k]}</span> {m.signs[k]}{/snippet}
{#snippet column(signs: number[])}
	{#if signs.length === 1}{@render sign(signs[0])}{:else}{@render sign(signs[0])} <i class="or">{b3.or}</i> {@render sign(signs[1])}{/if}
{/snippet}

<div class="result">
	{#if shared}<p class="eyebrow">{b3.sharedEyebrow}</p>{/if}
	<p class={shared ? 'who' : 'eyebrow'}>{birthLine}</p>
	<p class="verdict">{@render marked(text.verdict)}</p>
	<p class="detail">{text.detail}</p>

	<div class="table">
	<div class="cols" aria-hidden="true"><span>{b3.western}</span><span>{b3.vedic}</span></div>
	<ul class="trio">
		{#each ORDER as id (id)}
			{@const p = pointOf(id)}
			{#if p}
				<li class={p.shift}>
					<small>{b3.points[id]}</small>
					<span class="w">
						<span class="s" class:either={p.western.signs.length > 1}>{@render column(p.western.signs)}</span>
						<span class="deg">{p.western.signs.length > 1 ? '' : dm(p.western.lon)}</span>
					</span>
					<span class="arr" aria-hidden="true">{mark(p)}</span>
					<span class="v">
						<span class="s" class:either={p.vedic.signs.length > 1}>{@render column(p.vedic.signs)}</span>
						<span class="deg">{p.vedic.signs.length > 1 ? '' : dm(p.vedic.lon)}</span>
					</span>
				</li>
			{:else}
				<li class="none"><small>{b3.points[id]}</small><span class="needs">{b3.needsTime}</span></li>
			{/if}
		{/each}
	</ul>
	</div>

	<div class="actions">
		<button type="button" class="btn pri" onclick={shareIt}>{copied ? b3.actions.copied : b3.actions.share}</button>
		<p class="sr" aria-live="polite">{copied ? b3.actions.copied : ''}</p>
		<div class="two">
			<a class="btn out" href={natalHref} data-sveltekit-reload data-warm {@attach warmLink} onclick={(e) => leave(e, natalHref)}>{b3.actions.natal}</a>
			<a class="btn out" href={vedicHref} data-sveltekit-reload data-warm {@attach warmLink} onclick={(e) => leave(e, vedicHref)}>{b3.actions.vedic}</a>
		</div>
	</div>
	<button type="button" class="again" onclick={onagain}><u>{shared ? b3.actions.own : b3.actions.again}</u></button>
</div>

<style>
	.result { container-type: inline-size; }
	.eyebrow { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--metal); margin: 0 0 0.75rem; }
	.who { font-size: 0.8125rem; color: var(--dim); margin: -0.375rem 0 0.875rem; }
	.verdict { font: 400 clamp(1.75rem, 3vw, 2.125rem)/1.12 var(--serif); margin: 0 0 0.5rem; }
	.verdict :global(em) { color: var(--metal); }
	.detail { color: var(--dim); font-size: 0.875rem; margin: 0 0 1.5rem; max-width: 40ch; }
	/*
	 * One grid for the heads and the rows (subgrid), so the label column is as wide as the longest label in this
	 * language and every row lines up. Both sign columns are centred, so the mark sits exactly halfway between them.
	 */
	.table { display: grid; grid-template-columns: max-content minmax(0, 1fr) 1.5rem minmax(0, 1fr); column-gap: 0.5rem; margin: 0 0 1.5rem; }
	.cols, .trio, .trio li { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; }
	.cols { text-align: center; font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--faint); padding-bottom: 0.5rem; border-bottom: 1px solid var(--line); }
	.cols span:nth-child(1) { grid-column: 2; }
	.cols span:nth-child(2) { grid-column: 4; }
	.trio { list-style: none; margin: 0; padding: 0; }
	.trio li { align-items: baseline; padding: 0.875rem 0 0.75rem; border-bottom: 1px solid var(--line); }
	small { font: 600 0.625rem var(--sans); letter-spacing: 0.13em; text-transform: uppercase; color: var(--dim); }
	.w, .v { text-align: center; min-width: 0; }
	/* The sign names grow with the panel, so long ones (Capricornio, Wassermann, Скорпион) fit at every width. */
	.s { display: block; font: 400 clamp(1rem, 5.4cqi, 1.625rem)/1.15 var(--serif); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	/* Two possible signs: smaller, on as many lines as they need. */
	.s.either { font-size: 1.0625rem; line-height: 1.3; white-space: normal; }
	.or { font-style: italic; color: var(--faint); }
	.sym { font-family: 'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', serif; font-variant-emoji: text; }
	.fire { color: var(--fire); } .earth { color: var(--earth); } .air { color: var(--air); } .water { color: var(--water); }
	.deg { display: block; min-height: 1em; font: 400 0.6875rem var(--mono); color: var(--faint); margin-top: 0.125rem; }
	.arr { color: var(--faint); font: 400 1.25rem/1 var(--sans); text-align: center; }
	li.moves .v .s { color: var(--ink); }
	li.moves .arr { color: var(--metal); }
	li.stays .v .s { color: var(--dim); }
	li.none .needs { grid-column: 2 / -1; text-align: center; color: var(--faint); font-size: 0.9375rem; }
	.actions { display: grid; gap: 0.625rem; }
	/* Long labels (Russian, Polish, German) wrap with room above and below. */
	.btn { min-height: 2.75rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem; border: 1px solid var(--line); background: transparent; color: var(--ink); font: 600 0.875rem/1.25 var(--sans); border-radius: 0.1875rem; padding: 0.5rem 0.75rem; text-decoration: none; text-align: center; }
	.btn.pri { background: var(--metal); border-color: var(--metal); color: var(--btn-ink); }
	.btn.out { border-color: var(--metal); color: var(--metal); }
	.btn:focus-visible, .again:focus-visible { outline: 2px solid var(--metal); outline-offset: 2px; }
	.sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
	.two { display: grid; grid-template-columns: 1fr 1fr; gap: 0.625rem; }
	.again { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 2.75rem; margin-top: 0.5rem; border: 0; background: none; font: 400 0.8125rem var(--sans); color: var(--dim); }
	.again u { text-decoration-color: var(--metal2); text-underline-offset: 0.25em; }
	/* A narrow panel (phones, small windows): the label goes over its row, so the signs get the whole width. */
	@container (max-width: 25rem) {
		.table { grid-template-columns: minmax(0, 1fr) 1.5rem minmax(0, 1fr); }
		.cols span:nth-child(1) { grid-column: 1; }
		.cols span:nth-child(2) { grid-column: 3; }
		small { grid-column: 1 / -1; margin-bottom: 0.25rem; }
		li.none .needs { grid-column: 1 / -1; }
		/* With the label above, each sign column is wider: the names can be bigger. */
		.s { font-size: clamp(1rem, 6.6cqi, 1.5rem); }
	}
	/* Very narrow (320 px phones): the two chart buttons one under the other, each on one line. */
	@container (max-width: 20rem) {
		.two { grid-template-columns: 1fr; }
	}
</style>

<script lang="ts">
	import { pushState } from '$app/navigation';
	import { page } from '$app/state';
	import { track } from '$lib/analytics';
	import type { Chart } from '$lib/astro/types';
	import { markOwnLink } from '$lib/form/draft';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { YEAR } from '$lib/reading/types';
	import ReadingBlock from '$lib/result/ReadingBlock.svelte';
	import ReadingLoader from '$lib/result/ReadingLoader.svelte';
	import { transitName } from '$lib/transits/text';
	import { downloadBlob, downloadText } from '$lib/ui/download';
	import { chapters, lunationLines, monthTitle, transitDates, yearIcs, yearPrintHtml, yearText } from './export';
	import { monthAsSky } from './months';
	import { markReturn } from './purchase.svelte';
	import type { YearSession } from './session.svelte';

	/**
	 * "Your 2027, month by month": January free, then the offer; once paid, all twelve months, written one by one.
	 * Over the page like the question view (a full-screen sheet on phones); Back closes it.
	 * `fragment`: the chart's link (after "#"), restored when Stripe sends the buyer back. `shared`: someone else's chart.
	 */
	let { session, chart, fragment, shared, who = null }: { session: YearSession; chart: Chart; fragment: string; shared: boolean; who?: string | null } = $props();

	const msg = $derived(i18n.m);
	let entry = $state(0);
	const open = $derived(entry !== 0 && page.state.year === entry);
	let dialog = $state<HTMLDialogElement>();
	let opener: HTMLElement | null = null;
	let buying = $state(false);
	let buyError = $state('');

	const plan = $derived(open ? session.plan : null);
	const paid = $derived(session.paid);
	const list = $derived(plan ? chapters(plan, session.months, msg, i18n.locale, YEAR) : []);
	const shown = $derived(paid ? list : list.slice(0, 1));
	const done = $derived(session.months.some((m) => m.status === 'done'));

	/** Opens the view from `from` (focus goes back there on close) and starts writing what is due. */
	export function show(from?: HTMLElement | null): void {
		if (open) return;
		opener = from ?? null;
		buyError = '';
		session.prepare();
		track('year_open', { mode: session.paid ? 'paid' : 'free' });
		entry = Date.now();
		pushState(location.hash, { year: entry });
		if (session.paid) void session.writeAll();
		else session.write(1);
	}

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
			document.documentElement.style.overflow = 'hidden';
		} else if (!open && dialog.open) dialog.close();
	});

	function onClose() {
		document.documentElement.style.overflow = '';
		opener?.focus({ preventScroll: true });
		opener = null;
		const own = entry !== 0 && page.state.year === entry;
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

	/** To Stripe's payment page. The chart waits in this tab (never in the address Stripe sees) for the way back. */
	async function buy() {
		const body = session.request(1);
		if (!body || buying) return;
		buying = true;
		buyError = '';
		track('year_checkout');
		markReturn(fragment);
		if (!shared) markOwnLink(`#${fragment}`);
		try {
			const res = await fetch('/api/year/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
			const data = res.ok ? ((await res.json()) as { url?: string }) : null;
			if (data?.url) {
				location.href = data.url;
				return;
			}
		} catch {}
		buying = false;
		buyError = msg.year.closed;
	}

	function retry(month: number) {
		const m = session.months[month - 1];
		if (m.status !== 'failed') return;
		m.status = 'idle';
		session.write(month);
	}

	/** A saved person's year carries their name in the file names and the calendar's name, so two years stay apart. */
	const fileName = (ext: string) => `your-${YEAR}${who ? `-${who.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase()}` : ''}.${ext}`;
	const saveText = () => downloadText(fileName('txt'), yearText(list, msg));
	const saveCalendar = () => plan && downloadBlob(fileName('ics'), new Blob([yearIcs(plan, msg, i18n.locale, who)], { type: 'text/calendar;charset=utf-8' }));
	function savePdf() {
		const w = window.open('', '_blank');
		if (!w) return saveText();
		w.document.write(yearPrintHtml(list, msg, i18n.locale));
		w.document.close();
		w.focus();
		setTimeout(() => w.print(), 300);
	}
</script>

<dialog bind:this={dialog} class="year" aria-labelledby="year-title" oncancel={onCancel} onclose={onClose} onclick={onBackdrop}>
	<div class="sheet">
		<header class="bar">
			<h2 id="year-title">{msg.year.title}</h2>
			<button type="button" class="x" aria-label={msg.reading.close} onclick={requestClose}>×</button>
		</header>
		<div class="body">
			<p class="lead">{msg.year.lead}</p>

			{#if paid}
				<div class="paid">
					<h3>{msg.year.paidTitle}</h3>
					<p>{msg.year.paidLead}</p>
					<div class="saves">
						<button type="button" class="ghost" onclick={savePdf} disabled={!done}>{msg.year.savePdf}</button>
						<button type="button" class="ghost" onclick={saveText} disabled={!done}>{msg.year.saveText}</button>
						<button type="button" class="ghost" onclick={saveCalendar}>{msg.year.saveCalendar}</button>
					</div>
					<p class="dim">{msg.year.onePlus}</p>
				</div>
			{/if}
			{#if session.full}<p class="notice" role="status">{msg.year.full}</p>{/if}

			{#each shown as c, i (c.title)}
				{@const mo = plan![i]}
				{@const t = session.months[i]}
				<article class="month">
					<h3 class="mtitle">{c.title}{#if !paid && i === 0}<span class="badge">{msg.year.free}</span>{/if}</h3>
					<ul class="dates">
						{#each mo.transits as tr}
							<li><strong>{transitName(msg, tr.span.transit, tr.span.type, tr.span.natal)}</strong><span>{transitDates(tr, mo, msg, i18n.locale)}</span></li>
						{/each}
						{#each lunationLines(mo, msg, i18n.locale) as line}<li class="moon">{line}</li>{/each}
					</ul>
					{#if !mo.transits.length}<p class="dim">{msg.year.quiet}</p>{/if}
					{#each t.sections as section}<ReadingBlock {section} ctx={{ mode: 'sky', chart, sky: monthAsSky(mo.payload) }} />{/each}
					{#if t.status === 'writing' && !t.summary}
						<p class="writing" role="status"><ReadingLoader size="small" />{msg.year.writing}</p>
					{/if}
					{#if t.summary}<div class="short"><h4>{msg.year.inShort}</h4><p>{t.summary}</p></div>{/if}
					{#if t.status === 'failed' && t.reason !== 'unpaid' && t.reason !== 'full'}
						<div class="failed">
							<p class="dim" role="status">{t.reason === 'busy' ? msg.reading.busy : t.reason === 'unavailable' ? msg.reading.unavailable : msg.year.failed}</p>
							<button type="button" class="ghost" onclick={() => retry(i + 1)}>{msg.year.retry}</button>
						</div>
					{/if}
				</article>
			{/each}

			{#if !paid || session.full}
				<div class="offer">
					<h3>{msg.year.offerTitle}</h3>
					<ul>
						{#each msg.year.points as p}<li>{p}</li>{/each}
					</ul>
					<button type="button" class="primary" onclick={buy} disabled={buying}>
						{#if buying}{msg.year.opening}{:else}<span>{msg.year.buy}</span><em>{msg.year.price}</em>{/if}
					</button>
					<p class="note">{msg.year.buyNote}</p>
					{#if buyError}<p class="notice" role="alert">{buyError}</p>{/if}
					{#if session.months.some((m) => m.reason === 'unpaid')}<p class="notice" role="status">{msg.year.unpaid}</p>{/if}
				</div>
			{/if}

			<p class="privacy">{msg.year.privacy}</p>
			<p class="disclaimer">{msg.reading.disclaimer}</p>
		</div>
	</div>
</dialog>

<style>
	/* The same sheet as the reading and question views. */
	.year { box-sizing: border-box; width: 100%; max-width: none; height: 100%; max-height: none; margin: 0; padding: 0; border: 0; background: transparent; color: var(--ink); }
	.year::backdrop { background: color-mix(in srgb, var(--bg) 72%, transparent); backdrop-filter: blur(2px); }
	.sheet { box-sizing: border-box; display: flex; flex-direction: column; width: min(40rem, calc(100% - 2rem)); height: calc(100svh - 2rem); margin: 1rem auto 0; overflow: hidden; background: var(--panel); border: 1px solid var(--line); border-radius: 0.5rem; box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.35); animation: rise 0.28s cubic-bezier(0.2, 0.7, 0.2, 1); }
	@keyframes rise { from { opacity: 0; transform: translateY(0.75rem); } }
	.bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.625rem 0.75rem 0.625rem 1.5rem; border-bottom: 1px solid var(--line); }
	h2 { margin: 0; min-width: 0; font: 500 1.125rem/1.2 var(--serif); color: var(--ink); overflow-wrap: anywhere; }
	.x { flex: none; display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; background: none; border: 1px solid var(--line); border-radius: 50%; color: var(--ink); font: 400 1.25rem/1 var(--sans); }
	.x:hover { border-color: var(--metal); color: var(--metal); transform: none; }
	.body { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 1.5rem 1.5rem 2.5rem; }

	.lead { margin: 0 0 1.25rem; font: 400 1.0625rem/1.55 var(--serif); color: var(--ink); }
	.dim { color: var(--dim); font-size: 0.875rem; line-height: 1.5; }
	.paid { margin: 0 0 1.5rem; padding: 1rem 1.125rem; border: 1px solid var(--metal); border-radius: 0.375rem; background: color-mix(in srgb, var(--metal) 6%, transparent); }
	.paid h3, .offer h3 { margin: 0 0 0.375rem; font: 500 1.25rem/1.2 var(--serif); }
	.paid p { margin: 0 0 0.75rem; line-height: 1.5; }
	.saves { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.75rem; }
	.saves + .dim { margin: 0; }

	.month { margin-top: 1.75rem; padding-top: 1.25rem; border-top: 1px solid var(--line); }
	.month:first-of-type { border-top: 0; padding-top: 0; margin-top: 0.5rem; }
	.mtitle { display: flex; align-items: center; gap: 0.625rem; margin: 0 0 0.625rem; font: 500 1.5rem/1.15 var(--serif); }
	.badge { padding: 0.125rem 0.5rem; border: 1px solid var(--metal); border-radius: 999px; color: var(--metal); font: 600 0.625rem var(--sans); letter-spacing: 0.12em; text-transform: uppercase; }
	.dates { list-style: none; margin: 0 0 1rem; padding: 0.75rem 0.875rem; border: 1px solid var(--line); border-radius: 0.375rem; display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.8125rem; line-height: 1.4; }
	.dates li { display: flex; flex-direction: column; gap: 0.0625rem; }
	.dates strong { font-weight: 600; color: var(--ink); }
	.dates span, .dates .moon { color: var(--dim); font-variant-numeric: tabular-nums; }
	.dates:empty { display: none; }
	.writing { display: flex; align-items: center; gap: 0.625rem; color: var(--dim); }
	.short { margin: 1.25rem 0 0; }
	.short h4 { margin: 0 0 0.375rem; font: 500 1.125rem var(--serif); }
	.short p { margin: 0; line-height: 1.65; }
	.failed { margin-top: 0.75rem; }

	.offer { margin-top: 2rem; padding: 1.25rem; border: 1px solid var(--metal); border-radius: 0.5rem; }
	.offer ul { margin: 0.5rem 0 1rem; padding-left: 1.125rem; display: flex; flex-direction: column; gap: 0.375rem; line-height: 1.45; }
	.primary { width: 100%; padding: 0.875rem 1rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); font: 600 0.9375rem var(--sans); display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; }
	.primary em { font: 600 0.9375rem var(--mono); font-style: normal; }
	.primary:disabled { opacity: 0.6; cursor: default; transform: none; justify-content: center; }
	.note { margin: 0.625rem 0 0; color: var(--dim); font-size: 0.75rem; line-height: 1.45; }
	.notice { margin: 1rem 0 0; padding: 0.5rem 0.75rem; border-left: 2px solid var(--metal); background: color-mix(in srgb, var(--metal) 8%, transparent); color: var(--dim); font-size: 0.8125rem; line-height: 1.45; }
	.ghost { padding: 0.5rem 0.875rem; background: none; border: 1px solid var(--line); color: var(--ink); font: 500 0.8125rem var(--sans); }
	.ghost:hover:not(:disabled) { border-color: var(--metal); color: var(--metal); }
	.ghost:disabled { opacity: 0.45; cursor: default; transform: none; }
	.privacy { margin: 2rem 0 0; color: var(--faint); font-size: 0.6875rem; line-height: 1.45; }
	.disclaimer { margin: 0.75rem 0 0; color: var(--faint); font-size: 0.8125rem; font-style: italic; }

	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.sheet { width: 100%; height: 100dvh; margin: 0; border: 0; border-radius: 0; box-shadow: none; padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left); }
		.bar { padding-left: 1rem; }
		h2 { font-size: 1rem; }
		.body { padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom)); }
	}
	@media (pointer: coarse) {
		.x { width: 2.75rem; height: 2.75rem; }
		.ghost, .primary { min-height: 2.75rem; }
		.privacy { font-size: 0.75rem; }
	}
</style>

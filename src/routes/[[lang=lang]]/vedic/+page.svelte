<script lang="ts">
	import { clearChartLink } from '$lib/ui/chartLink';
	import { keepPlace, settlePlace } from '$lib/ui/readingPlace';
	import type { PageData } from './$types';
	import { onMount, tick } from 'svelte';
	import { cubicInOut } from 'svelte/easing';
	import { fade } from 'svelte/transition';
	import { track } from '$lib/analytics';
	import { warmChart } from '$lib/form/warmChart';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { DEFAULT_SETTINGS } from '$lib/astro/types';
	import type { ExportMeta } from '$lib/export/aiText';
	import BirthForm from '$lib/form/BirthForm.svelte';
	import {
		markBuiltHere,
		markOwnLink,
		markPairNextLink,
		saveDraft,
		takeDraft,
		takeOwnLink,
		wasBuiltHere
	} from '$lib/form/draft';
	import HomeTabs from '$lib/form/HomeTabs.svelte';
	import { offsetFromLink } from '$lib/form/repeatedHour';
	import ToolLinks from '$lib/form/ToolLinks.svelte';
	import type { BirthFormValue } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { pagePath } from '$lib/i18n/locales';
	import { mapFragment } from '$lib/map/mapLink';
	import type { Pill } from '$lib/form/homeTabs';
	import { resolveSharedPlace } from '$lib/places/sharedPlace';
	import { ReadingSession, type AnyTopic } from '$lib/reading/session.svelte';
	import { READING_TOPICS, type ReadingTopic } from '$lib/reading/types';
	import { setReadingSession } from '$lib/reading/view';
	import ReadingView from '$lib/result/ReadingView.svelte';
	import { onScreen } from '$lib/share/current.svelte';
	import type { ShareState } from '$lib/share/link';
	import { shareFragment } from '$lib/share/short';
	import Footer from '$lib/ui/Footer.svelte';
	import PeopleSheet from '$lib/people/PeopleSheet.svelte';
	import type { Person } from '$lib/people/people';
	import { people } from '$lib/people/store.svelte';
	import { vedicSigns } from '$lib/people/vedicSigns';
	import LearnSection from '$lib/ui/LearnSection.svelte';
	import { quickSettleMs, TABLE_BUILD_MS } from '$lib/table/tableModel';
	import { isPhoneLayout, PHONE_LAYOUT } from '$lib/ui/layout';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';
	import { castVedic } from '$lib/vedic/castVedic';
	import { jdNow } from '$lib/vedic/dashaView';
	import { readStyle, saveStyle, type ChartStyle } from '$lib/vedic/chartStyle';
	import PeriodTimeline from '$lib/vedic/PeriodTimeline.svelte';
	import SquareChart from '$lib/vedic/SquareChart.svelte';
	import StyleSwitch from '$lib/vedic/StyleSwitch.svelte';
	import type { VedicChart } from '$lib/vedic/types';
	import VedicActions from '$lib/vedic/VedicActions.svelte';
	import VedicPanel from '$lib/vedic/VedicPanel.svelte';
	import VedicTable from '$lib/vedic/VedicTable.svelte';
	import { SQUARE_TIMELINE, squareTotal } from '$lib/vedic/squareTimeline';
	import { readVedicHash, vedicFragment } from '$lib/vedic/vedicLink';

	const msg = $derived(i18n.m);

	/** The Vedic texts (the panel's summary, the table's tooltips), loaded with the page. */
	let { data }: { data: PageData } = $props();
	const vedicTexts = $derived(data.vedicTexts);

	/** The settings start as the home page's: zodiac and houses are never touched here, so going back keeps them. */
	const blankForm = (): BirthFormValue => ({
		date: '',
		time: '12:00',
		place: null,
		settings: { ...DEFAULT_SETTINGS }
	});
	let form = $state<BirthFormValue>(blankForm());
	let chart = $state.raw<VedicChart | null>(null);
	let meta = $state.raw<ExportMeta | null>(null);
	let share = $state.raw<ShareState | null>(null);
	let showResult = $state(false);
	/** Someone else's chart, opened from a link. */
	let shared = $state(false);
	/** The charts appear finished, without their build or the panel's fade-in: a link, or a chart already built here. */
	let quiet = $state(false);
	let style = $state<ChartStyle>('north');
	let engineError = $state('');
	/** The reading focus, shared by the button in the panel and the one under the table. */
	let topic = $state<ReadingTopic>('personality');
	/** The readings written on this visit (in memory only), shared by both reading buttons and the reading view. */
	const reading = new ReadingSession();
	setReadingSession(reading);
	/** Phones show the navamsa after the table, desktops under the birth chart. */
	let phone = $state(false);
	/**
	 * "Now" for the periods, read once after mount (the page is prerendered, so it stays out of the HTML), so the
	 * panel's current period and the timeline's current row always agree.
	 */
	let nowJd = $state<number | null>(null);
	let reduced = false;
	/** The birth chart's build: ms since the cast, Infinity when complete (the home page's wheel clock). */
	let t = $state(0);
	let raf = 0;
	/** Before the navamsa scrolls into view its clock sits below 0: it waits in pencil, then builds on its own. */
	const D9_UNSEEN = -1;
	let d9T = $state(D9_UNSEEN);
	/** The panel's height and the window's, for its sticky top on two columns. */
	let panelH = $state(0);
	let innerH = $state(0);
	const STICKY_GAP = 16;
	let d9Raf = 0;
	let d9El = $state<HTMLElement | null>(null);
	/** The cross-fade between the North and South drawings (the home page's between two wheels); none with reduced motion. */
	let swap = $state({ duration: 320, easing: cubicInOut });
	/** Only a style picked on the switch cross-fades; a cast, or the stored style read on load, shows at once. */
	let fadeStyle = $state(false);
	const NO_FADE = { duration: 0 };
	const styleFade = $derived(fadeStyle ? swap : NO_FADE);
	// The table and the periods beside it run on their own clock, started when the data plate scrolls into view,
	// so their build is never missed (for a linked chart too). Before that the clock sits below 0.
	let dataEl = $state<HTMLElement | null>(null);
	const TABLE_UNSEEN = -1;
	let tableT = $state(TABLE_UNSEEN);
	let tableSeen = $state(false);
	let tableRaf = 0;
	/**
	 * Which link lookup or cast is the latest. Both wait (place shard, ephemeris), so an older one can finish
	 * after a newer one; it then returns without touching anything.
	 */
	let seq = 0;

	const result = $derived(showResult && chart && meta && share ? { chart, meta, share } : null);
	/** No first house (unknown time, the Moon changing sign): only the South Indian chart can be drawn. */
	const southOnly = $derived(!!result && result.chart.firstSign === null);
	const shownStyle = $derived<ChartStyle>(southOnly ? 'south' : style);
	/**
	 * The same birth as a Western chart on the home page, in the visitor's own Western settings (this page never
	 * changes zodiac and houses), not the sidereal ones it casts with. The birth stays after the '#'.
	 */
	const westernHref = $derived(
		result
			? `${pagePath(i18n.locale, 'home')}#${shareFragment({ ...result.share, settings: { ...form.settings } })}`
			: ''
	);
	/** The same birth on the map (only the birth travels). */
	const mapHref = $derived(result ? `${pagePath(i18n.locale, 'astrocartography')}#${mapFragment(result.share)}` : '');

	/** localStorage itself can throw when blocked, before readStyle and saveStyle get to catch anything. */
	function styleStorage(): Storage | null {
		try {
			return localStorage;
		} catch {
			return null;
		}
	}
	/** The latest style pick, and the one waiting for a build to finish drawing (null when none waits). */
	let styleSeq = 0;
	let pendingStyle: ChartStyle | null = null;
	async function pickStyle(next: ChartStyle) {
		// A locked switch shows South without it being the visitor's choice; the stored choice stays as it was.
		if (southOnly || next === (pendingStyle ?? style)) return;
		const id = ++styleSeq;
		pendingStyle = next;
		// A switch during the build shows the other drawing complete: the build is not replayed in it. The old drawing
		// is completed first and drawn once that way, so it fades out finished, not in a mid-build frame. A navamsa
		// still waiting to be seen keeps waiting, and builds in the new style.
		const d9Building = d9T !== Infinity && d9T !== D9_UNSEEN;
		if (t !== Infinity || d9Building) {
			finish();
			if (d9Building) finishD9();
			await tick();
			// A later pick came in meanwhile: that one wins.
			if (id !== styleSeq) return;
		}
		pendingStyle = null;
		if (next === style) return;
		fadeStyle = true;
		style = next;
		saveStyle(next, styleStorage());
		track('vedic_style', { style: next });
	}

	// A link that opens a chart keeps the full-size square from the first paint (src/app.html marks it): drop the
	// mark once the chart is on screen or the link could not open one.
	$effect(() => {
		if (result || engineError) clearChartLink();
	});

	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduced) swap = { duration: 0, easing: cubicInOut };
		const mq = matchMedia(PHONE_LAYOUT);
		const onLayout = () => (phone = mq.matches);
		onLayout();
		mq.addEventListener('change', onLayout);
		style = readStyle(styleStorage());
		nowJd = jdNow();
		people.load();
		if (readVedicHash(location.hash)) void openShared().finally(settlePlace);
		else {
			// No chart in the address after all: the empty form's small square.
			clearChartLink();
			settlePlace();
			takeFormDraft();
		}
		window.addEventListener('hashchange', onHash);
		// Saved people and restored forms can show sign chips before the first interaction.
		if (people.list.length || form.date) void initEphemeris().then(markReady, () => {});
		const forgetPlace = keepPlace();
		return () => {
			forgetPlace();
			// A cast or link lookup still waiting must not start anything once the page is gone.
			seq++;
			stopClocks();
			mq.removeEventListener('change', onLayout);
			window.removeEventListener('hashchange', onHash);
		};
	});

	/** The form typed on the home page or in another language comes back here (and a stale one is cleared). */
	function takeFormDraft() {
		try {
			const draft = takeDraft(sessionStorage);
			if (draft) form = draft;
		} catch {}
	}

	/** The Western page's settings handed over with the visitor's own chart, if they belong to this birth. */
	function carriedSettings(date: string) {
		try {
			const draft = takeDraft(sessionStorage);
			return draft && draft.date === date ? draft.settings : null;
		} catch {
			return null;
		}
	}
	/** This page draws the same chart whatever the Western zodiac and houses: only the node counts as "already built". */
	const builtForm = (f: BirthFormValue): BirthFormValue => ({
		...f,
		settings: { ...DEFAULT_SETTINGS, node: f.settings.node }
	});

	/** A Vedic link pasted into the address of this open page. Anything else in the address is left alone. */
	function onHash() {
		if (readVedicHash(location.hash)) void openShared();
	}

	/** The chart in the address. Only its node is used: the Vedic chart is always sidereal with whole-sign houses. */
	async function openShared() {
		const link = readVedicHash(location.hash);
		if (!link) return;
		// The visitor's own chart, opened from the Western page: built as theirs, not shown as shared.
		const own = takeOwnLink();
		const id = ++seq;
		const place = await resolveSharedPlace(link.place, i18n.locale);
		if (id !== seq) return;
		if (!place) {
			engineError = msg.errors.linkPlace;
			// With a chart on screen the form is what "Edit details" brings back: a draft must not replace it.
			if (!showResult) takeFormDraft();
			return;
		}
		// The visitor's Western settings come along with their own chart (the link carries only the node), so the
		// way back to the Western chart keeps their zodiac and houses.
		const carried = own ? carriedSettings(link.date) : null;
		form = {
			date: link.date,
			time: link.time,
			place,
			...offsetFromLink(link, place),
			settings: { ...(carried ?? form.settings), node: link.settings.node }
		};
		// Back from the Western page with a chart this page has already built: shown finished, not built again.
		if (own) return cast({ still: wasBuiltHere('vedic', builtForm(form)), crossed: true });
		track('open_shared', { mode: 'vedic' });
		await cast({ fromLink: true });
	}

	/** `fromLink`: a chart from the address, marked as shared. A chart cast from the form is the visitor's own. */
	async function cast(opts: { fromLink?: boolean; still?: boolean; crossed?: boolean } = {}) {
		const id = ++seq;
		// castVedic works synchronously, so the ephemeris loads first.
		try {
			await initEphemeris();
			engineReady = true;
		} catch {
			if (id === seq) engineError = msg.errors.engine;
			return;
		}
		if (id !== seq) return;
		const r = castVedic(form);
		if (r.kind === 'incomplete') return;
		if (r.kind === 'timeZone') {
			engineError = msg.errors.timeZone;
			return;
		}
		engineError = '';
		// A failed calculation still clears the previous chart: the form comes back with the message.
		chart = null;
		showResult = false;
		stopClocks();
		fadeStyle = false;
		// Rows wait unseen until the table scrolls into view.
		tableSeen = false;
		tableT = TABLE_UNSEEN;
		if (r.kind === 'calculation') {
			engineError = msg.errors.calculation;
			return;
		}
		shared = !!opts.fromLink;
		quiet = shared || !!opts.still;
		// The address must stop pointing at a shared chart, or a reload would bring that one back.
		if (!shared && location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		chart = r.chart;
		meta = r.meta;
		share = r.share;
		showResult = true;
		// Counts charts cast here, not the same chart carried over from the Western page.
		if (!opts.crossed) track('cast', { mode: 'vedic', node: r.chart.node });
		// Phones: back to the very top (the header keeps the chart clear of the notch), as on the home page.
		if (isPhoneLayout() && !shared) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
		markBuiltHere('vedic', builtForm($state.snapshot(form)));
		// A chart from a link, one already built here, or reduced motion: both charts complete at once (the table
		// still builds when seen).
		if (reduced || quiet) {
			d9T = Infinity;
			finish();
			return;
		}
		d9T = D9_UNSEEN;
		const total = squareTotal();
		const start = performance.now();
		const step = (now: number) => {
			t = now - start;
			if (t < total) raf = requestAnimationFrame(step);
			else finish();
		};
		t = 0;
		raf = requestAnimationFrame(step);
	}

	/** Ends the birth chart's build: a click or a key on the chart, a style switch, a Download or Share menu opening. */
	function finish() {
		cancelAnimationFrame(raf);
		t = Infinity;
	}

	// The navamsa builds when it scrolls into view (the table's margin), so its build is never missed.
	const d9Waiting = $derived(!!result?.chart.timeKnown && d9T === D9_UNSEEN);
	$effect(() => {
		if (!d9El || !d9Waiting) return;
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) startD9();
			},
			{ rootMargin: '0px 0px -25% 0px' }
		);
		io.observe(d9El);
		return () => io.disconnect();
	});

	/** The navamsa's build: the birth chart's timeline at a quicker pace, without the turn into place. */
	function startD9() {
		cancelAnimationFrame(d9Raf);
		if (reduced) {
			d9T = Infinity;
			return;
		}
		const total = squareTotal(SQUARE_TIMELINE.D9_SCALE);
		const start = performance.now();
		const step = (now: number) => {
			d9T = now - start;
			if (d9T < total) d9Raf = requestAnimationFrame(step);
			else d9T = Infinity;
		};
		d9T = 0;
		d9Raf = requestAnimationFrame(step);
	}

	function finishD9() {
		cancelAnimationFrame(d9Raf);
		d9T = Infinity;
	}

	/** The table has not scrolled into view yet: the chevron to it shows. */
	const tableWaiting = $derived(!!result && !tableSeen);
	$effect(() => {
		if (!dataEl || !tableWaiting) return;
		const io = new IntersectionObserver(
			(entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				tableSeen = true;
				startTable();
			},
			{ rootMargin: '0px 0px -25% 0px' }
		);
		io.observe(dataEl);
		return () => io.disconnect();
	});

	/** The home page's quick wave, kept running until the last row's glow has faded. */
	function startTable() {
		cancelAnimationFrame(tableRaf);
		if (!result || reduced) {
			tableT = Infinity;
			return;
		}
		const settle = quickSettleMs(TABLE_BUILD_MS);
		const start = performance.now();
		const step = (now: number) => {
			tableT = now - start;
			if (tableT < settle) tableRaf = requestAnimationFrame(step);
			else tableT = Infinity;
		};
		tableRaf = requestAnimationFrame(step);
	}

	function goToTable() {
		dataEl?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
	}

	/** Every running build stops: a new chart, the form again, leaving the page. */
	function stopClocks() {
		cancelAnimationFrame(raf);
		cancelAnimationFrame(d9Raf);
		cancelAnimationFrame(tableRaf);
	}

	/** Back to the form with everything as it was typed. */
	function edit() {
		// The builds end before the chart goes away, as the home page ends the wheel's before leaving it.
		finish();
		finishD9();
		stopClocks();
		engineError = '';
		showResult = false;
	}

	// My people, as on the home page: the list shows each person's Vedic Sun, Moon and Lagna here (worked out once the
	// ephemeris is in; until then the row leaves them out rather than show the Western ones).
	let engineReady = $state(false);
	const markReady = () => (engineReady = true);
	const prepareChart = warmChart(markReady);
	const vedicBig3 = $derived(engineReady ? new Map(people.list.map((p) => [p.id, vedicSigns(p.form)])) : null);
	const signsOf = (p: Person) => vedicBig3?.get(p.id) ?? null;
	/** A saved person's Vedic chart, built as the visitor's own. */
	function openPerson(p: Person) {
		seq++;
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		form = JSON.parse(JSON.stringify(p.form));
		track('person_open', { mode: 'vedic' });
		void cast();
	}
	/** "New chart" from the people sheet: the empty form. */
	function newChart() {
		if (showResult || shared) return startOwn();
		form = blankForm();
		window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}

	/** From a shared chart to a blank form for the visitor's own. */
	function startOwn() {
		// A link still loading must not fill the blank form afterwards.
		seq++;
		stopClocks();
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		form = blankForm();
		chart = null;
		meta = null;
		share = null;
		shared = false;
		showResult = false;
		engineError = '';
		track('start_own');
		window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}

	/** Natal, Match or Map over a chart: the visitor's own chart is marked as theirs on the way (someone else's stays shared). */
	function leaveResult(key: Pill) {
		if (!shared) markOwnLink(key === 'map' ? mapHref : westernHref);
		if (key === 'pair') markPairNextLink(westernHref);
	}

	/** Off to the home page: the form typed here goes along (this tab only; blocked storage just means it starts empty). */
	function leave() {
		try {
			saveDraft($state.snapshot(form), sessionStorage);
		} catch {}
	}

	// Readings belong to the chart on screen: another one (or another language) drops them, and an unfinished one stops.
	$effect(() => {
		reading.setSource(chart ? { mode: 'vedic', chart } : null, i18n.locale);
	});

	/** A topic picked inside the reading view: the select follows, and that reading is shown (or written). */
	function pickReading(t: AnyTopic) {
		topic = t as ReadingTopic;
		reading.start(t, 'view');
	}

	// Tell the language switcher what to take along: the chart on screen, or the form being filled in.
	$effect(() => {
		onScreen.mode = result ? 'chart' : 'form';
		onScreen.fragment = result ? vedicFragment(result.share) : null;
		onScreen.form = form;
		onScreen.home = null;
	});
</script>

{#snippet navamsa(c: VedicChart)}
	<section class="d9" data-place="d9" aria-labelledby="d9-title" bind:this={d9El}>
		<div class="chart-card">
			<h2 id="d9-title">{msg.vedic.d9}</h2>
			<p class="d9-note">{msg.vedic.d9Note}</p>
			<div class="square">
				{#key shownStyle}
					<div class="layer" in:fade={styleFade} out:fade={styleFade}>
						<SquareChart chart={c} style={shownStyle} division="d9" t={d9T} onskip={finishD9} />
					</div>
				{/key}
			</div>
		</div>
	</section>
{/snippet}

<SiteHeader page="vedic" />

<svelte:window bind:innerHeight={innerH} />

<main class="page">
	<section class="hero" class:result={!!result}>
		<div class="stage">
			<!-- The chart, its switch and its heading on one dark backdrop, so the moving sky never shows through. -->
			<div class="chart-card">
				{#if result}
					<div class="style">
						<StyleSwitch bind:style={() => shownStyle, pickStyle} locked={southOnly} />
						{#if southOnly}<p class="note">{msg.vedic.unknown.southOnly}</p>{/if}
					</div>
					{#if result.chart.timeKnown}<h2 class="d1">{msg.vedic.d1}</h2>{/if}
				{/if}
				<!-- A style switch cross-fades the two drawings in one cell, so the page does not jump. -->
				<div class="square">
					{#key shownStyle}
						<div class="layer" in:fade={styleFade} out:fade={styleFade}>
							<SquareChart chart={result?.chart ?? null} style={shownStyle} {t} onskip={finish} idle />
						</div>
					{/key}
				</div>
			</div>
			{#if result?.chart.timeKnown && !phone}{@render navamsa(result.chart)}{/if}
		</div>
		<!-- On two columns the panel follows the visitor down past the birth chart to the navamsa (sticky); a panel
	     taller than the window scrolls until its bottom shows, then stays (the negative top). -->
		<div
			class="panel chart-panel"
			{@attach prepareChart}
			bind:offsetHeight={panelH}
			style:top={result ? `${Math.min(STICKY_GAP, innerH - panelH - STICKY_GAP)}px` : null}
		>
			{#if engineError}<p class="err" role="alert"><span data-nosnippet>{engineError}</span></p>{/if}
			{#if result}
				<!-- The switch stays over the chart: Natal is the same birth as a Western chart, Match that chart with a
			     second person's form after it. -->
				<HomeTabs
					page="vedic"
					hrefs={{ single: westernHref, pair: westernHref, map: mapHref }}
					onleave={leaveResult}
				/>
				<VedicPanel
					chart={result.chart}
					texts={vedicTexts}
					meta={result.meta}
					share={result.share}
					style={shownStyle}
					{shared}
					{nowJd}
					still={quiet}
					bind:topic
					onedit={edit}
					onnew={startOwn}
					onsettle={finish}
				/>
			{:else}
				<HomeTabs page="vedic" onleave={leave} />
				<h1>{msg.vedic.titleBefore}<br /><i>{msg.vedic.titleAccent}</i></h1>
				<p class="lede">{msg.vedic.lede}</p>
				<BirthForm bind:value={form} oncast={cast} settingsMode="node" />
			{/if}
		</div>
	</section>

	{#if result}
		<section class="data" data-place="data" bind:this={dataEl}>
			<div class="sec">
				<h2>{msg.headings.chartData}</h2>
				{#if tableT !== Infinity}<span>{msg.table.calculating}</span>{/if}
			</div>
			<!-- The table, and the periods beside it on wide screens (under it otherwise), as the home page's elements grid. -->
			<div class="body">
				<VedicTable chart={result.chart} texts={vedicTexts} t={tableT} buildMs={TABLE_BUILD_MS} />
				<PeriodTimeline
					chart={result.chart}
					birthYear={Number(result.meta.date.slice(0, 4))}
					birthMonth={Number(result.meta.date.slice(5, 7))}
					{nowJd}
					t={tableT}
				/>
			</div>
			{#if result.chart.timeKnown && phone}{@render navamsa(result.chart)}{/if}
			<!-- The same actions again, so someone who has read down to here can ask, download or share without
		     scrolling back up. -->
			<div class="next" data-place="next">
				<div class="next-in">
					<VedicActions
						chart={result.chart}
						meta={result.meta}
						share={result.share}
						style={shownStyle}
						bind:topic
						place="bottom"
						onsettle={finish}
					/>
				</div>
			</div>
		</section>
	{/if}

	<ReadingView topics={READING_TOPICS} topicName={(t) => msg.topics[t as ReadingTopic]} onpick={pickReading} />
	<LearnSection label={msg.faq.title} intro={msg.faq.intro.vedic} items={msg.faq.vedic}>
		<ToolLinks
			page="vedic"
			hrefs={result ? { single: westernHref, pair: westernHref, map: mapHref } : undefined}
			onleave={result ? leaveResult : leave}
		/>
	</LearnSection>
</main>
<PeopleSheet onopen={openPerson} onnew={newChart} {signsOf} />

<Footer />

{#if tableWaiting}
	<!-- Just the chevron, as on the home page: a caption under it got lost over the text and the background. -->
	<button class="to-table" onclick={goToTable} aria-label={msg.headings.toTable}>
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M6 9.5l6 6 6-6"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
	</button>
{/if}

<style>
	/* The home page's two columns and plates, copied rather than shared so the home page stays as it is. */
	.hero {
		flex: 1 0 auto;
		display: grid;
		grid-template-columns: minmax(0, 1.4fr) minmax(24rem, 1fr);
		gap: clamp(1.75rem, 3vw, 3.5rem);
		align-items: center;
		width: 100%;
		max-width: 100rem;
		min-height: calc(100svh - 4.625rem);
		margin: 0 auto;
		padding: 0.5rem 1.75rem 1.125rem;
	}
	/* With the navamsa under the birth chart the column is taller than the window: both columns start at the top. */
	.hero.result {
		align-items: start;
	}
	/* Two columns: the panel stays in view while the chart column (birth chart, then navamsa) scrolls past. */
	.hero.result .panel {
		position: sticky;
	}
	.stage {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	/*
	 * The wheel's backdrop in square form: the page colour, a faint glow in the middle, and a feathered edge that
	 * fades into the sky. The card holds the heading and the switch too, so none of them sits on the bare sky.
	 */
	.chart-card {
		width: 100%;
		max-width: min(72svh, 40rem);
		display: flex;
		flex-direction: column;
		align-items: center;
		background: var(--bg);
		border-radius: 0.75rem;
		box-shadow: 0 0 2rem 0.75rem var(--bg);
		padding-top: 0.5rem;
	}
	.square {
		display: grid;
		width: 100%;
		max-width: min(72svh, 40rem);
		background: radial-gradient(circle closest-side, var(--glow), transparent 94%), var(--bg);
		border-radius: 0.375rem;
	}
	.layer {
		grid-area: 1 / 1;
		min-width: 0;
	}
	.style {
		width: min(100%, 22rem);
		margin: 0 auto 2rem;
	}
	.style .note {
		margin: 0.625rem 0 0;
		text-align: center;
	}
	.note {
		color: var(--metal);
		font-size: 0.75rem;
	}
	.d1,
	.d9 h2 {
		font: 400 1.625rem/1 var(--serif);
		margin: 0 0 0.875rem;
		text-align: center;
	}
	.d9 {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		margin-top: 2.25rem;
	}
	.d9-note {
		max-width: 36ch;
		margin: 0 0 1rem;
		color: var(--dim);
		font-size: 0.8125rem;
		text-align: center;
	}
	.err {
		color: var(--hard);
		font-size: 0.8125rem;
	}
	/* Plates keep the foreground in front of the moving sky: planets pass behind them. */
	.panel,
	.data {
		position: relative;
		/* No backdrop-filter: in Chrome it let the fixed sky canvas show through the plate. */
		background: var(--panel);
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.25rem 4rem -1rem #24183214;
	}
	.panel {
		padding: 1.875rem 1.875rem 1.625rem;
	}
	.data {
		width: 100%;
		max-width: 96.5rem;
		margin: 0.5rem auto 3rem;
		padding: 1.125rem 1.75rem 1.75rem;
		animation: rise 0.6s ease both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(0.875rem);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
	.sec {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		border-top: 1px solid var(--line);
		padding-top: 0.75rem;
		margin-bottom: 0.875rem;
		gap: 0 0.75rem;
		flex-wrap: wrap;
	}
	.sec h2 {
		font: 400 1.625rem/1 var(--serif);
		margin: 0;
	}
	/* Here only while the table builds. Where it goes under the heading (French at 320px) it takes no height, so the
	   rows being read don't move up when it leaves. */
	.sec span {
		height: 0;
		font: 400 0.75rem var(--mono);
		color: var(--dim);
	}
	/* The home page's "to table" chevron: fixed at the bottom, pulsing until the table has been seen. */
	.to-table {
		position: fixed;
		left: 50%;
		bottom: 1.375rem;
		z-index: 30;
		transform: translateX(-50%);
		display: flex;
		background: none;
		border: 0;
		padding: 0;
		color: var(--metal);
		animation: arrive 0.6s ease both;
	}
	.to-table:hover {
		transform: translateX(-50%) translateY(-2px);
	}
	/* The circle itself pulses: a soft glow that breathes with it, so nothing drifts apart. */
	.to-table svg {
		width: 3rem;
		height: 3rem;
		padding: 0.75rem;
		border-radius: 50%;
		border: 1px solid var(--metal);
		background: color-mix(in srgb, var(--bg) 88%, transparent);
		animation: pulse 1.8s ease-in-out infinite;
	}
	@keyframes pulse {
		0%,
		100% {
			transform: translateY(0) scale(1);
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--metal) 0%, transparent);
		}
		50% {
			transform: translateY(0.1875rem) scale(1.06);
			box-shadow: 0 0 1.125rem 0.125rem color-mix(in srgb, var(--metal) 45%, transparent);
		}
	}
	@keyframes arrive {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	@media (min-width: 70em) {
		.body {
			display: grid;
			grid-template-columns: minmax(0, max-content) minmax(16rem, 24rem);
			justify-content: space-between;
			column-gap: 3.5rem;
			align-items: start;
		}
		/* The table's track may shrink below its natural width: its own scroller takes over, not the page. */
		.body > :global(:first-child) {
			min-width: 0;
		}
	}
	/* Under the chart data: a hairline, then the reading in the panel's width (as on the home page). */
	.next {
		margin-top: 1.75rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--line);
	}
	.next-in {
		max-width: 26rem;
	}
	/* Phones: clear of the header above, as the home page's pair switch. */
	@media (pointer: coarse) {
		.style {
			margin: 1.25rem auto 1.5rem;
		}
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.hero {
			grid-template-columns: 1fr;
			padding: 0.375rem 1rem 0.875rem;
			gap: 0.75rem;
			min-height: 0;
			flex: none;
		}
		/* As on the home page: the empty form's square is smaller, so the form starts on the first screen; the cast
		   chart grows it to full size (animated), and a link that opens a chart keeps it full size. */
		.hero.result .chart-card,
		.hero.result .square {
			transition: max-width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
		}
		:global(html:not([data-chart-link])) .hero:not(.result) .chart-card,
		:global(html:not([data-chart-link])) .hero:not(.result) .square {
			max-width: min(62vw, max(33svh, 12rem));
		}
		.panel {
			padding: 1.375rem 1.125rem 1.25rem;
		}
		/* One column: the panel sits under the chart and scrolls with the page. */
		.hero.result .panel {
			position: static;
		}
		.data {
			width: auto;
			margin: 0.25rem 0.5rem 2.25rem;
			padding: 0.875rem 0.75rem 1.25rem;
		}
		/* After the table, a hairline as between the plate's other parts. */
		.d9 {
			margin-top: 1.5rem;
			padding-top: 1.25rem;
			border-top: 1px solid var(--line);
		}
	}
	/* Inside the data plate (phones) the plate already hides the sky: the card would only show as a darker patch
	   over the hairline, so only the square keeps its own backdrop. */
	.data .chart-card {
		background: none;
		box-shadow: none;
	}
</style>

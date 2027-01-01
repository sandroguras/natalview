<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { cubicInOut } from 'svelte/easing';
	import { warmChart } from '$lib/form/warmChart';
	import { initCharts } from '$lib/astro/ephemeris';
	import { newChartSettings } from '$lib/form/advancedPreferences';
	import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
	import { track } from '$lib/analytics';
	import type { ExportMeta } from '$lib/export/aiText';
	import BirthForm from '$lib/form/BirthForm.svelte';
	import type { BirthFormValue } from '$lib/form/types';
	import ResultPanel from '$lib/result/ResultPanel.svelte';
	import ResultActions from '$lib/result/ResultActions.svelte';
	import { READING_TOPICS, SKY_TOPICS, type ReadingTopic, type SkyTopic } from '$lib/reading/types';
	import { ReadingSession, type AnyTopic } from '$lib/reading/session.svelte';
	import { setReadingSession } from '$lib/reading/view';
	import ReadingView from '$lib/result/ReadingView.svelte';
	import WheelSparks from '$lib/wheel/WheelSparks.svelte';
	import { withoutTelegramParams } from '$lib/share/telegram';
	import { decodeShare, type ShareState } from '$lib/share/link';
	import { clearChartLink } from '$lib/ui/chartLink';
	import { holdsPlace, keepPlace, settlePlace } from '$lib/ui/readingPlace';
	import {
		pairFragment,
		parsePair,
		parseShort,
		shareFragment,
		type PairLink,
		type ShortLink
	} from '$lib/share/short';
	import { resolveSharedPlace } from '$lib/places/sharedPlace';
	import type { Place } from '$lib/form/types';
	import CastStrip from '$lib/table/CastStrip.svelte';
	import SkyBar from '$lib/transits/SkyBar.svelte';
	import { SkyState } from '$lib/transits/skyState.svelte';
	import { setSkyState } from '$lib/transits/context';
	import { skyBuildTotal } from '$lib/wheel/skyTimeline';
	import { skyFrame, type WheelSky } from '$lib/wheel/skyRing';
	import { Tween } from 'svelte/motion';
	import { skyPayload } from '$lib/transits/skyPayload';
	import { dayMonthYear, jdToDate } from '$lib/transits/text';
	import Patterns from '$lib/table/Patterns.svelte';
	import Returns from '$lib/table/Returns.svelte';
	import ChartTable from '$lib/table/ChartTable.svelte';
	import Footer from '$lib/ui/Footer.svelte';
	import LearnSection from '$lib/ui/LearnSection.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { crossesTools, explorerReturn, isPlainClick } from '$lib/table/calculatorReturn';
	import { dev } from '$app/environment';
	import { designs } from '$lib/wheel/WheelCenter.svelte';

	const design = $derived(dev ? designs.find((key) => key === page.url.searchParams.get('wheel')) : undefined);
	import { headFor, sitePageOf } from '$lib/i18n/head';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';
	import { totalDuration } from '$lib/wheel/timeline';
	import { isPhoneLayout } from '$lib/ui/layout';
	import { quickSettleMs, TABLE_BUILD_MS } from '$lib/table/tableModel';
	import Wheel from '$lib/wheel/Wheel.svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { onScreen } from '$lib/share/current.svelte';
	import {
		markBuiltHere,
		markOwnLink,
		saveDraft,
		takeDraft,
		takeHomeDraft,
		takeOwnLink,
		takePairNextLink,
		wasBuiltHere
	} from '$lib/form/draft';
	import { localePath, pagePath, type SitePage } from '$lib/i18n/locales';
	import { vedicFragment } from '$lib/vedic/vedicLink';
	import { mapFragment } from '$lib/map/mapLink';
	import HomeTabs from '$lib/form/HomeTabs.svelte';
	import ToolLinks from '$lib/form/ToolLinks.svelte';
	import PersonLine from '$lib/form/PersonLine.svelte';
	import {
		chipLabels,
		formSunSign,
		isTabHash,
		pairStepFor,
		precheckPair,
		type HomeTab,
		type PairStep,
		type Pill
	} from '$lib/form/homeTabs';
	import { castForm } from '$lib/form/castForm';
	import { offsetFromLink } from '$lib/form/repeatedHour';
	import { findCrossAspects, type CrossAspect } from '$lib/astro/synastry';
	import { pairLabels, PAIR_TOPICS, type PairTopic } from '$lib/content/pair';
	import { loadSynastry } from '$lib/content/synastry';
	import {
		nextView,
		pairCastProps,
		pairLinkOpening,
		pairStartProps,
		tabSwitchProps,
		type View,
		type ViewEvent
	} from '$lib/share/pairState';
	import { markOwnPairHere, pairOriginHere, type PairOrigin } from '$lib/share/ownPairs';
	import AddPairButton from '$lib/result/AddPairButton.svelte';
	import PairActions from '$lib/result/PairActions.svelte';
	import PairPanel from '$lib/result/PairPanel.svelte';
	import PairTabs from '$lib/table/PairTabs.svelte';
	import PairSwitch from '$lib/wheel/PairSwitch.svelte';
	import { samePerson, type Person } from '$lib/people/people';
	import { people } from '$lib/people/store.svelte';
	import PeopleChips from '$lib/people/PeopleChips.svelte';
	import PeopleSheet from '$lib/people/PeopleSheet.svelte';

	const msg = $derived(i18n.m);

	/** The readings written on this visit (in memory only), shared by both reading buttons and the reading view. */
	const reading = new ReadingSession();
	setReadingSession(reading);

	let form = $state<BirthFormValue>({ date: '', time: '12:00', place: null, settings: { ...DEFAULT_SETTINGS } });
	let chart = $state<Chart | null>(null);
	const wheelModeKey = 'natalview-wheel-mode';
	let wheelMode = $state<'3D' | '2D'>('2D');
	const use3D = $derived(!design && wheelMode === '3D');
	onMount(() => {
		try {
			if (localStorage.getItem(wheelModeKey) === '3D') wheelMode = '3D';
		} catch {
			/* Storage is optional in private browsing. */
		}
	});
	function toggleWheel() {
		wheelMode = wheelMode === '3D' ? '2D' : '3D';
		try {
			localStorage.setItem(wheelModeKey, wheelMode);
		} catch {
			/* The selection still applies to this page. */
		}
	}
	let meta = $state<ExportMeta | null>(null);
	let share = $state<ShareState | null>(null);
	let t = $state(0);
	let showResult = $state(false);
	let mismatch = $state(false);
	let engineError = $state('');
	let raf = 0;
	let casts = 0;
	/** The page was left without a page load: a cast still on its way must not touch the next page's address. */
	let left = false;
	let reduced = false;
	/** The cross-fade between the two people's wheels; none with reduced motion. */
	let swap = $state({ duration: 320, easing: cubicInOut });
	let stage: HTMLElement;
	// The table runs on its own clock, started when it scrolls into view, so its build is never missed.
	let dataEl = $state<HTMLElement | null>(null);
	// Before the table scrolls into view its clock sits below 0, so even the first row waits unseen.
	const TABLE_UNSEEN = -1;
	let tableT = $state(TABLE_UNSEEN);
	let tableSeen = $state(false);
	/** The pair's tables have their own "seen", reset with every new pair, so the chevron to them shows again. */
	let pairTableSeen = $state(false);
	let tableRaf = 0;
	/**
	 * A chart opened from a share link (or carried over a language switch) shows its wheel complete at once. Its
	 * table still builds when it scrolls into view, as the pair's person tables do.
	 */
	let instant = $state(false);
	/** The chart appears finished, without its build or the panel's fade-in: a link, or a chart already built here. */
	let quiet = $state(false);

	// Compatibility: the second person's form, then the pair. The first chart stays `chart`, `meta`, `share`.
	const blankForm = (settings = DEFAULT_SETTINGS): BirthFormValue => ({
		date: '',
		time: '12:00',
		place: null,
		settings: { ...settings }
	});
	let view = $state<View>('single');
	let formB = $state<BirthFormValue>(blankForm());
	/** The second person and the aspects between the two charts; kept in memory across result tab switches. */
	let pair = $state.raw<{
		chart: Chart;
		meta: ExportMeta;
		share: ShareState;
		cross: CrossAspect[];
		shared: boolean;
		still: boolean;
	} | null>(null);
	/** Whose chart the wheel and the chart data table show in pair view. */
	let show = $state<'a' | 'b'>('a');
	let pairTopic = $state<PairTopic>('love');
	/** A pair link whose second place could not be found: the first chart opens with this note. */
	let linkNote = $state('');
	/** The second form was opened by "Change second person": B's form as it was, for Cancel to bring the pair back. */
	let changing = $state<BirthFormValue | null>(null);

	// The home screen's two tabs. Natal chart and Compatibility's first person are the same `form`; the tab's second
	// person is its own value, untouched by the "add a second person" route's resets, and lives until reload.
	// /compatibility/ is this same screen built with the Compatibility tab open (no blank card while it switches).
	let homeTab = $state<HomeTab>(sitePageOf(page.route.id) === 'compatibility' ? 'pair' : 'single');
	let pairStep = $state<PairStep>(1);
	let tabB = $state<BirthFormValue>(blankForm());
	/** The chips need the ephemeris; until it loads they read "First person" / "Second person". */
	let engineReady = $state(false);
	const markReady = () => (engineReady = true);
	const prepareChart = warmChart(markReady);
	const signA = $derived(engineReady ? formSunSign(form, form.settings.zodiac) : null);
	const signB = $derived(engineReady ? formSunSign(tabB, form.settings.zodiac) : null);
	const chips = $derived(chipLabels(signA, signB, msg));
	/** A saved person's name for a pair ("You" for the visitor's own chart); null for someone not saved. */
	const savedName = (f: BirthFormValue) => {
		const p = people.find(f);
		return p ? (p.me ? msg.people.you : p.name) : null;
	};
	/** A saved person's own chart (not the visitor's): its readings are about them, and the text shows their name. */
	const otherPerson = $derived.by(() => {
		if (view !== 'single' || !showResult || !chart) return null;
		const p = people.find(form);
		return p && !p.me ? p.name : null;
	});
	const pairNames = $derived(
		view === 'pair' && pair
			? { a: savedName(form), b: savedName(formB) }
			: otherPerson
				? { a: otherPerson, b: null }
				: null
	);
	$effect(() => {
		people.pairNames = pairNames;
	});
	const paired = $derived(
		view === 'pair' && chart && pair
			? { a: chart, b: pair.chart, labels: pairLabels(chart, pair.chart, msg, pairNames) }
			: null
	);
	const shown = $derived(paired && show === 'b' ? paired.b : chart);
	/**
	 * The address the screen belongs to: /compatibility/ while the Compatibility tab or a pair is on screen, else the
	 * home page. The address bar, the language switch and the questions at the bottom follow it.
	 */
	const addressPage = $derived<SitePage>(
		(showResult ? !!paired || view === 'second' : homeTab === 'pair') ? 'compatibility' : 'home'
	);
	// The head follows when the address changes in place (it was built for the address the page opened on).
	$effect(() => {
		const h = headFor(i18n.locale, msg, addressPage);
		document.title = h.title;
		const set = (sel: string, attr: string, value: string) =>
			document.head.querySelector(sel)?.setAttribute(attr, value);
		set('link[rel="canonical"]', 'href', h.canonical);
		set('meta[name="description"]', 'content', h.description);
		set('meta[property="og:url"]', 'content', h.canonical);
		set('meta[property="og:title"]', 'content', h.title);
		set('meta[property="og:description"]', 'content', h.og.description);
		set('meta[property="og:image"]', 'content', h.og.image);
		set('meta[property="og:image:alt"]', 'content', h.title);
	});

	// Transits: one sky state per chart (off, today); a new chart, a link or a language switch starts over.
	let sky = $state.raw<SkyState | null>(null);
	setSkyState(() => sky);
	$effect.pre(() => {
		const c = chart;
		const next = c ? new SkyState(c) : null;
		sky = next;
		return () => next?.destroy();
	});
	/** The sky lives on the Natal view of one chart only: Match and the second form turn it off. */
	const skyHere = $derived(!!sky && !!chart && showResult && view === 'single');
	$effect(() => {
		if (!skyHere && sky?.on) sky.turnOff();
	});
	// Keep the last computed sky visible until its band has folded back into the rim.
	const expansion = new Tween(0, { easing: cubicInOut });
	let closing = $state.raw<WheelSky | null>(null);
	let skyT = $state(Infinity);
	let skyRaf = 0;
	let run = 0;
	const wheelSky = $derived(
		skyHere && sky?.on ? { points: sky.sky, selected: sky.selected, t: skyT } : skyHere ? closing : null
	);
	const frame = $derived(skyFrame(wheelSky ? expansion.current : 0));
	function closeSky() {
		if (!sky?.on) return;
		const id = ++run;
		cancelAnimationFrame(skyRaf);
		closing = wheelSky;
		sky.turnOff();
		void expansion.set(0, { duration: reduced ? 0 : 480 }).then(() => {
			if (run === id) closing = null;
		});
	}
	async function playSkyBuild() {
		const s = sky;
		const c = chart;
		if (!s || !c) return;
		const id = ++run;
		cancelAnimationFrame(skyRaf);
		const start = closing?.t ?? 0;
		closing = null;
		skyT = reduced ? Infinity : start;
		await s.loadSpans();
		if (id !== run || sky !== s || !s.on) return;
		void expansion.set(1, { duration: reduced ? 0 : 620 });
		if (skyT === Infinity) return;
		const asc = c.points.find((p) => p.id === 'asc')?.lon ?? 0;
		const total = skyBuildTotal(s.sky.map((p) => ((((p.lon - asc) % 360) + 360) % 360) / 360));
		const t0 = performance.now() - start;
		const step = (now: number) => {
			skyT = now - t0 >= total ? Infinity : now - t0;
			if (skyT !== Infinity) skyRaf = requestAnimationFrame(step);
		};
		skyRaf = requestAnimationFrame(step);
	}
	$effect(() => {
		if (skyHere) return;
		run++;
		cancelAnimationFrame(skyRaf);
		closing = null;
		void expansion.set(0, { duration: 0 });
	});
	onMount(() => () => cancelAnimationFrame(skyRaf));
	/** The pair view always shows finished wheels: switching redraws at once. */
	const wheelT = $derived(paired ? Infinity : t);
	const sunOf = (c: Chart) => c.points.find((p) => p.id === 'sun')!.sign;

	/** The tables on screen (one chart's, or the pair's) have not scrolled into view yet: the chevron shows. */
	const tableWaiting = $derived(!!chart && (paired ? !pairTableSeen : !tableSeen));

	$effect(() => {
		if (!dataEl || !tableWaiting) return;
		const forPair = !!paired;
		const io = new IntersectionObserver(
			(entries) => {
				if (!entries.some((e) => e.isIntersecting)) return;
				if (forPair) pairTableSeen = true;
				else {
					tableSeen = true;
					startTable();
				}
			},
			{ rootMargin: '0px 0px -25% 0px' }
		);
		io.observe(dataEl);
		return () => io.disconnect();
	});

	function startTable() {
		cancelAnimationFrame(tableRaf);
		if (!chart || reduced) {
			tableT = Infinity;
			return;
		}
		// The same quick wave as the pair's person tables, kept running until the last row's glow has faded.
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

	onMount(() => {
		people.load();
		form.settings = newChartSettings();
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduced) swap = { duration: 0, easing: cubicInOut };
		// Telegram adds its launch parameters to the fragment; drop them before anything else reads the address.
		// SvelteKit's replaceState throws here (the router is not ready yet), so the history API it is.
		const clean = withoutTelegramParams(location.hash);
		if (clean !== location.hash)
			history.replaceState(history.state, '', location.pathname + location.search + clean);
		// Nothing to open after all (an unreadable "#"): the empty form's small wheel.
		if (
			!location.hash ||
			isTabHash(location.hash) ||
			!(parsePair(location.hash) || parseShort(location.hash) || decodeShare(location.hash))
		)
			clearChartLink();
		if (isTabHash(location.hash)) openTabFromLink();
		else if (location.hash) void openShared().finally(settlePlace);
		else {
			// The form typed before switching language comes back here, with the tab, the step and the second person.
			try {
				const draft = takeDraft(sessionStorage);
				if (draft) form = draft;
				const home = takeHomeDraft(sessionStorage);
				if (home) {
					homeTab = home.tab;
					if (home.b) tabB = home.b;
					pairStep = pairStepFor(home.step, form);
					setHomeAddress();
				}
			} catch {}
		}
		const onHash = (e: HashChangeEvent) => {
			if (!crossesTools(e)) void openShared();
		};
		window.addEventListener('hashchange', onHash);
		// Saved people and restored forms can show sign chips before the first interaction.
		if (people.list.length || form.date || tabB.date)
			void initCharts(form, tabB, ...people.list.map((p) => p.form)).then(markReady, () => {});
		const forgetPlace = keepPlace();
		return () => {
			left = true;
			forgetPlace();
			cancelAnimationFrame(raf);
			cancelAnimationFrame(tableRaf);
			window.removeEventListener('hashchange', onHash);
		};
	});

	async function openShared() {
		if (isTabHash(location.hash)) return openTabFromLink();
		const both = parsePair(location.hash);
		if (both) return openPairLink(both, pairOriginHere());
		const short = parseShort(location.hash);
		if (short) {
			// The visitor's own chart, opened from the Vedic page: built as theirs, not shown as shared. Match pressed
			// there: the second person's form follows.
			const own = takeOwnLink();
			const pairNext = takePairNextLink();
			const place = await resolveSharedPlace(short.place, i18n.locale);
			if (!place) {
				engineError = msg.errors.linkPlace;
				return;
			}
			form = {
				date: short.date,
				time: short.time,
				settings: short.settings,
				place,
				...offsetFromLink(short, place)
			};
			// Back from the Vedic page with a chart this page has already built: shown finished, not built again.
			if (own) await cast({ still: wasBuiltHere('home', form) || pairNext, crossed: true });
			else {
				track('open_shared');
				await cast({ instant: true });
			}
			// A chart link on /compatibility/ (Match was open over it, then a reload or a shared address): the same.
			if ((pairNext || sitePageOf(page.route.id) === 'compatibility') && chart) startPair('top', !holdsPlace());
			return;
		}
		// Older long links (base64 JSON) keep working.
		const shared = decodeShare(location.hash);
		if (!shared) return;
		form = {
			date: shared.date,
			time: shared.time,
			settings: shared.settings,
			offsetOverrideMinutes: shared.offsetSet ? shared.offsetMinutes : undefined,
			place: {
				id: shared.placeId,
				label: shared.placeLabel,
				lookupName: shared.lookupName,
				lat: shared.lat,
				lon: shared.lon,
				tz: shared.tz
			}
		};
		track('open_shared');
		await cast({ instant: true });
	}

	/**
	 * A pair link: both charts at once; if only the second place can't be found, the first chart with a note. A pair
	 * the visitor made (`origin`) has its link in the address too, and opens again as theirs.
	 */
	async function openPairLink(link: PairLink, origin: PairOrigin) {
		const how = pairLinkOpening(origin);
		const [a, b] = await Promise.all([
			resolveSharedPlace(link.a.place, i18n.locale),
			resolveSharedPlace(link.b.place, i18n.locale),
			// Back where the reader was: the panel comes in with its lines, so it doesn't grow above the rows being read.
			holdsPlace() ? loadSynastry(i18n.locale).catch(() => null) : null
		]);
		if (!a) {
			engineError = msg.errors.linkPlace;
			return;
		}
		form = formFromLink(link.a, a);
		await cast(how.first);
		if (!chart) return;
		if (!b) {
			linkNote = msg.pair.linkPartial;
			// Not their pair any more: the address goes back to the home page's own, or to the shared first chart's link.
			if (origin !== 'shared') setAddress();
			if (how.partly) track(how.partly);
			return;
		}
		formB = formFromLink(link.b, b);
		await prepareSecond(how.second);
		// B's birth time can fall into a DST gap or overlap; then only A shows, with the note.
		if (view !== 'pair') {
			linkNote = samePerson(form, formB) ? msg.pair.samePerson : msg.pair.linkPartial;
			setAddress();
			if (how.partly) track(how.partly);
			return;
		}
		if (how.opened) track(how.opened);
	}
	const formFromLink = (l: ShortLink, place: Place): BirthFormValue => ({
		date: l.date,
		time: l.time,
		settings: l.settings,
		place,
		...offsetFromLink(l, place)
	});

	/**
	 * `instant`: a chart from a link (complete wheel, marked as shared). `crossed`: a chart brought from another page or
	 * opened again, not a new cast. `pairWith`: the first person of a pair cast from the Compatibility tab, the second
	 * right after in the same update (so the single result never shows in between). Neither of these two sends `cast`
	 * (it counts people who cast their own chart).
	 */
	async function cast(
		opts: { instant?: boolean; still?: boolean; crossed?: boolean; pairWith?: BirthFormValue } = {}
	) {
		// castForm builds the chart synchronously, so the ephemeris loads first.
		try {
			await (opts.pairWith ? initCharts(form, opts.pairWith) : initCharts(form));
			engineReady = true;
		} catch {
			engineError = msg.errors.engine;
			return;
		}
		if (left) return;
		const r = castForm(form, form.settings);
		if (r.kind === 'incomplete') return;
		if (r.kind === 'timeZone') {
			engineError = msg.errors.timeZone;
			return;
		}
		engineError = '';
		cancelAnimationFrame(raf);
		cancelAnimationFrame(tableRaf);
		leavePair('new-single');
		linkNote = '';
		chart = null;
		showResult = false;
		pins = null;
		mismatch = false;
		tableSeen = false;
		instant = !!opts.instant;
		quiet = instant || !!opts.still;
		// A chart cast from the form is the visitor's own: the address must stop pointing at a shared one,
		// or a reload would bring that back.
		if (!instant && location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		// Rows wait unseen until the table scrolls into view, for a linked chart too.
		tableT = TABLE_UNSEEN;
		await tick();

		// A failed calculation still clears the previous chart, as before: the form comes back with the message.
		if (r.kind === 'calculation') {
			engineError = msg.errors.calculation;
			return;
		}
		chart = r.chart;
		meta = r.meta;
		share = r.share;
		const { jdUT, settings } = r.chart.input;
		// The result shows at once, while the wheel is still drawing, so sharing never waits on the animation.
		showResult = true;
		// After any result the Compatibility tab opens on its first step again, both people as they were typed.
		pairStep = 1;
		const castId = ++casts;
		if (opts.pairWith) {
			formB = opts.pairWith;
			castB();
		} else if (!opts.crossed) {
			// Not for the same chart carried over from the Vedic page: that is not a new cast.
			track('cast', { zodiac: settings.zodiac, houseSystem: settings.houseSystem });
		}

		import('$lib/astro/crosscheck')
			.then(({ crossCheck }) => {
				if (castId === casts && !crossCheck(jdUT).ok) {
					mismatch = true;
					track('calc_mismatch');
				}
			})
			.catch(() => {});

		// Phones: back to the very top, not to the wheel's edge. On an iPhone the page runs under the status bar,
		// so a wheel scrolled flush to the top was clipped by the notch; the header above it keeps that room.
		// A chart opened again keeps the place the reader was at.
		if (isPhoneLayout() && !instant && !opts.crossed && !opts.pairWith)
			window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
		const total = totalDuration(chart.points.length, chart.aspects.length);
		if (!opts.pairWith) markBuiltHere('home', $state.snapshot(form));
		if (reduced || quiet || opts.pairWith) {
			finish();
			return;
		}
		const start = performance.now();
		const step = (now: number) => {
			t = now - start;
			if (t < total) raf = requestAnimationFrame(step);
			else finish();
		};
		t = 0;
		raf = requestAnimationFrame(step);
	}

	// Tell the language switcher what to take along: the chart on screen, or the form being filled in.
	$effect(() => {
		onScreen.mode = showResult && chart ? 'chart' : 'form';
		// The pair's own link while it is on screen; with the second form open, the first chart's (the half-filled
		// form is not carried).
		onScreen.fragment =
			showResult && share ? (paired && pair ? pairFragment(share, pair.share) : shareFragment(share)) : null;
		onScreen.form = form;
		onScreen.home = { tab: homeTab, step: pairStep, b: $state.snapshot(tabB) };
	});

	/**
	 * `/#compatibility` (the tab's address before /compatibility/): straight to the Compatibility tab, then the form
	 * card shows (app.html held it back).
	 * Arriving from the Vedic page's Match pill, the form typed there comes along as the first person.
	 */
	function openTabFromLink() {
		try {
			const draft = takeDraft(sessionStorage);
			if (draft) form = draft;
		} catch {}
		homeTab = 'pair';
		pairStep = 1;
		track('tab_switch', tabSwitchProps('pair', 'link'));
		// An old /#compatibility link ends on the tab's own address.
		setHomeAddress();
		void tick().then(showPanel);
	}
	const showPanel = () => document.documentElement.removeAttribute('data-tab-pending');
	/** Off to the Vedic page: the form typed here goes along (this tab only; blocked storage just means it starts empty). */
	function leaveHome() {
		try {
			saveDraft($state.snapshot(form), sessionStorage);
		} catch {}
	}
	/** The same birth on the Vedic page (its own sidereal settings; only the node travels). */
	const vedicHref = $derived(share ? `${pagePath(i18n.locale, 'vedic')}#${vedicFragment(share)}` : '');
	/** The same birth on the map (only the birth travels: the lines don't depend on the settings). */
	const mapHref = $derived(share ? `${pagePath(i18n.locale, 'astrocartography')}#${mapFragment(share)}` : '');
	/** The same chart, with all its settings, in Time Explorer. The birth stays after '#', on this device. */
	const workspaceHref = $derived(share ? `${localePath(i18n.locale)}workspace/#${shareFragment(share)}` : '');
	/** The return fragment already carries all chart settings, so no form draft is needed. */
	function leaveForWorkspace(e: MouseEvent) {
		// A modified click (new tab, new window) just follows the plain link.
		if (!share || !isPlainClick(e)) return;
		if (!instant) markOwnLink(workspaceHref);
		// Here from the timing or dashboard page: back to the same minute and view, without a page load.
		const back = explorerReturn(workspaceHref, page.state, share);
		if (!back) return;
		e.preventDefault();
		// The visitor's own chart is not in the address: put there, the browser's Back finds it again.
		history.replaceState(history.state, '', `${localePath(i18n.locale)}${location.search}#${shareFragment(share)}`);
		void goto(back.href, { state: back.state });
	}

	// Switching tabs hides Match. Explicitly leaving it or changing the first chart clears it.
	let pausedMatch: 'pair' | 'second' | null = null;
	function pickResultTab(tab: HomeTab) {
		track('tab_switch', tabSwitchProps(tab, 'click'));
		if (tab === 'pair' && !pausedMatch) return startPair('top');
		if (tab === 'single' && view !== 'single') {
			pausedMatch = view;
			view = 'single';
		} else if (tab === 'pair' && pausedMatch) {
			view = pausedMatch;
			pausedMatch = null;
		}
		engineError = '';
		pins = null;
		setAddress();
	}
	/** Vedic or Map over a chart: the visitor's own chart is marked as theirs on the way; someone else's stays shared. */
	function leaveResult(key: Pill) {
		if ((key !== 'vedic' && key !== 'map') || instant) return;
		markOwnLink(key === 'map' ? mapHref : vedicHref);
		// Map and Vedic links omit Western options. Keep them in this tab for the way back.
		try {
			saveDraft($state.snapshot(form), sessionStorage);
		} catch {}
	}

	// My people: saved charts, in this browser only.
	const clone = (f: BirthFormValue): BirthFormValue => JSON.parse(JSON.stringify(f));
	// The saved person whose chart is on screen, if any: the reading button says their name.
	$effect(() => {
		people.current = showResult && chart && view === 'single' ? people.find(form) : null;
	});
	/** A saved person's chart, built as the visitor's own. */
	function openPerson(p: Person) {
		form = clone(p.form);
		homeTab = 'single';
		pairStep = 1;
		track('person_open');
		void cast();
	}
	/** "New chart" from the people sheet: the empty form. */
	function newChart() {
		if (showResult) return startOwn();
		form = blankForm(newChartSettings());
		homeTab = 'single';
		setHomeAddress();
		window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}
	/** Match: a tapped person fills the first place, then the second, and the pair opens. */
	function pickForPair(p: Person) {
		if (pairStep === 1) {
			form = clone(p.form);
			toStep2();
		} else {
			tabB = clone(p.form);
			void castPairFromTab();
		}
	}
	/** The second person's form over a chart: everyone saved except the person on screen. */
	const secondChoices = $derived(people.people.filter((p) => !samePerson(form, p.form)));
	const matchChoices = $derived(pairStep === 2 ? secondChoices : people.people);
	function pickSecond(p: Person) {
		formB = clone(p.form);
		void prepareSecond();
	}

	// Arriving on Match (/compatibility/, an old #compatibility link): "me" fills the empty first place, as when the
	// tab is picked. Once, when My people has loaded, so clearing the form later leaves it empty.
	let arrivalFilled = false;
	$effect(() => {
		if (arrivalFilled || !people.ready) return;
		arrivalFilled = true;
		untrack(() => {
			if (homeTab === 'pair' && !showResult && !form.date && people.me) {
				form = clone(people.me.form);
				pairStep = pairStepFor(2, form);
			}
		});
	});

	function pickTab(tab: HomeTab) {
		engineError = '';
		// Match with an empty first place: "me" fills it, and the second person is next.
		if (tab === 'pair' && !form.date && people.me) {
			form = clone(people.me.form);
			pairStep = 2;
		}
		// The first person may have been changed on the Natal chart tab: step 2 only while they can still be cast.
		if (tab === 'pair') pairStep = pairStepFor(pairStep, form);
		track('tab_switch', tabSwitchProps(tab, 'click'));
		setHomeAddress();
	}
	/** Natal or Match from the links at the bottom of the page: the same switch, then back up to it. */
	function pickFromBottom(tab: HomeTab) {
		if (showResult) pickResultTab(tab);
		else {
			homeTab = tab;
			pickTab(tab);
		}
		void tick().then(() => {
			scrollToPanel('bottom');
			// The link just pressed is gone from the row: the focus goes to the open tab instead of getting lost.
			panelEl?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
		});
	}
	/** While the home form is on screen the address names the open tab (no history entry, as everywhere here). */
	function setHomeAddress() {
		if (showResult) return;
		const url = pagePath(i18n.locale, addressPage) + location.search;
		if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);
	}
	function toStep2() {
		pairStep = 2;
		track('pair_start', pairStartProps('tab'));
		// The pair panel's lines, fetched while the second person is typed in, so they arrive with the panel.
		void loadSynastry(i18n.locale).catch(() => {});
		void tick().then(() => scrollToPanel('top'));
	}
	/** "Show compatibility" in the tab: both people checked first, then the first cast quietly and the pair shown. */
	async function castPairFromTab() {
		try {
			await initCharts(form, tabB);
			engineReady = true;
		} catch {
			engineError = msg.errors.engine;
			return;
		}
		if (samePerson(form, tabB)) return;
		const kind = precheckPair(form, tabB);
		if (kind === 'incomplete') {
			// The second form's button is off until it is complete, so this is the first person: back to their form.
			pairStep = pairStepFor(pairStep, form);
			return;
		}
		if (kind !== 'ok') {
			engineError = msg.errors[kind];
			return;
		}
		await cast({ pairWith: $state.snapshot(tabB) });
	}

	function finish() {
		cancelAnimationFrame(raf);
		t = Infinity;
		showResult = true;
	}

	// On wide screens the wheel and the panel are centred in one row. A drawer opening in the panel
	// would grow that row and re-centre both, so the panel's top would rise and the wheel would slide.
	// While a drawer is open both are pinned where they are, and the row can only grow downwards.
	/** The reading focus, shared by the actions in the panel and the copy under the chart data. */
	let topic = $state<ReadingTopic>('personality');

	// Readings belong to the chart (or pair) on screen: another one drops them, and an unfinished one stops.
	$effect(() => {
		const s = sky;
		const skyOn = skyHere && s?.on;
		reading.setSource(
			chart
				? paired && pair
					? { mode: 'pair', a: paired.a, b: paired.b, cross: pair.cross }
					: skyOn && s
						? {
								mode: 'sky',
								chart,
								day: s.day,
								dateLabel: dayMonthYear(i18n.locale, jdToDate(s.jd)),
								payload: () => skyPayload(s.chart, s.spans ?? [], s.jd, s.day)
							}
						: { mode: 'single', chart }
				: null,
			i18n.locale,
			!!otherPerson && !(skyHere && s?.on)
		);
	});

	/** A topic picked inside the reading view: the select follows, and that reading is shown (or written). */
	function pickReading(t: AnyTopic) {
		if (reading.mode === 'pair') pairTopic = t as PairTopic;
		else if (reading.mode === 'sky' && sky) sky.topic = t as SkyTopic;
		else topic = t as ReadingTopic;
		reading.start(t, 'view');
	}
	let panelEl = $state<HTMLElement | null>(null);

	// A link that opens a chart keeps the full-size wheel from the first paint (src/app.html marks it): drop the mark
	// once the chart is on screen or the link could not open one, so the empty form after it has the small wheel.
	$effect(() => {
		if (showResult || engineError || linkNote) clearChartLink();
	});
	let pins = $state<{ stage: number; panel: number } | null>(null);
	// Measured against the row itself, not the window: moving an element to the top for the measurement
	// lets the browser's scroll anchoring shift the page under it, and a window-relative measure then read
	// 0 whenever the page was scrolled a little, so the wheel jumped up when Share opened.
	function topOffset(el: HTMLElement) {
		const row = el.parentElement!;
		const top = () => el.getBoundingClientRect().top - row.getBoundingClientRect().top;
		const before = top();
		el.style.alignSelf = 'start';
		el.style.marginTop = '0px';
		const offset = before - top();
		el.style.alignSelf = '';
		el.style.marginTop = '';
		return offset;
	}
	function pinPanel(open: boolean) {
		if (!open || !panelEl || !stage) {
			pins = null;
			return;
		}
		if (!pins) pins = { stage: topOffset(stage), panel: topOffset(panelEl) };
	}

	function edit() {
		homeTab = 'single';
		leavePair('edit-a');
		setAddress();
		pins = null;
		showResult = false;
		// Phones: the form takes the panel's place under the wheel, off screen; go to it, as "add a second person" does.
		void tick().then(() => scrollToPanel('top'));
	}

	/**
	 * "Compatibility: add a second person" (top or bottom copy), or "Change second person" with the form filled in.
	 * `goThere`: not after a reload, which keeps the reader's place.
	 */
	function startPair(place: 'top' | 'bottom', goThere = true) {
		if (!chart) return;
		if (pausedMatch) leavePair('back');
		changing = view === 'pair' ? $state.snapshot(formB) : null;
		if (view !== 'pair') formB = blankForm(chart.input.settings);
		// The partial-link note was about the link; now the visitor is adding someone themselves.
		linkNote = '';
		// The wheel stops drawing: the second form takes the panel, and a pair shows finished wheels.
		finish();
		pins = null;
		view = nextView(view, 'add');
		setAddress();
		if (!changing) track('pair_start', pairStartProps(place));
		void loadSynastry(i18n.locale).catch(() => {});
		if (goThere) void tick().then(() => scrollToPanel(place));
	}

	/** On phones the form opens at its top, under the header's room (the notch would cut a flush top). */
	function scrollToPanel(place: 'top' | 'bottom') {
		if (!panelEl) return;
		const behavior = reduced ? 'auto' : 'smooth';
		if (isPhoneLayout())
			window.scrollTo({ top: panelEl.getBoundingClientRect().top + window.scrollY - 48, behavior });
		else if (place === 'bottom') window.scrollTo({ top: 0, behavior });
	}

	async function prepareSecond(opts: { instant?: boolean; still?: boolean } = {}) {
		const first = chart,
			second = formB;
		try {
			await initCharts(second);
		} catch {
			engineError = msg.errors.engine;
			return;
		}
		if (first === chart && second === formB) castB(opts);
	}

	/**
	 * "Show compatibility": the second chart with the first one's settings, and the aspects between them. `instant`: from
	 * a pair link someone shared; `still`: the visitor's own pair, opened again from its link.
	 */
	function castB(opts: { instant?: boolean; still?: boolean } = {}) {
		if (!chart || samePerson(form, formB)) return;
		const settings = chart.input.settings;
		const r = castForm(formB, settings);
		if (r.kind === 'incomplete') return;
		if (r.kind !== 'ok') {
			engineError = msg.errors[r.kind];
			return;
		}
		engineError = '';
		linkNote = '';
		changing = null;
		finish();
		pins = null;
		pair = {
			chart: r.chart,
			meta: r.meta,
			share: r.share,
			cross: findCrossAspects(chart, r.chart),
			// "Change second person" sent off with nothing changed is still the pair someone shared.
			shared: !!opts.instant || (!!pair?.shared && shareFragment(pair.share) === shareFragment(r.share)),
			still: !!(opts.instant || opts.still)
		};
		pairTableSeen = false;
		show = 'a';
		view = nextView(view, 'cast-b');
		setAddress();
		track('pair_cast', pairCastProps(settings));
		// Phones: back to the very top, as after "Cast my chart".
		if (isPhoneLayout() && !pair.still) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}

	/** Back to one chart: the second person is dropped. */
	function leavePair(event: ViewEvent) {
		changing = null;
		engineError = '';
		pausedMatch = null;
		view = nextView(view, event);
		pair = null;
		show = 'a';
		formB = blankForm();
		pins = null;
	}
	function backToOne(event: 'back' | 'cancel') {
		leavePair(event);
		setAddress();
	}
	/** Cancel on the second form: back to the pair, unchanged, after "Change second person"; else to one chart. */
	function cancelSecond() {
		if (!changing || !pair) return backToOne('cancel');
		formB = changing;
		changing = null;
		engineError = '';
		view = nextView(view, 'cancel-change');
		setAddress();
	}

	// Address changes keep the history entry's state (`history.state`): SvelteKit keeps its own bookkeeping there.
	// Replaced with null, it no longer knew the entry, so after a closed reading it still thought the reading was
	// open, and the next close stepped back off the site.
	/**
	 * The address holds the pair while it is on screen, so a reload or a language switch brings it back.
	 * Otherwise the first chart's link if it came from one, else nothing (the visitor's own chart).
	 * A pair made here is remembered by that link (this tab only), so it comes back as theirs, not as a shared one.
	 */
	function setAddress() {
		if (!share) return;
		const fragment = paired && pair ? pairFragment(share, pair.share) : instant ? shareFragment(share) : '';
		if (paired && pair && !pair.shared) markOwnPairHere(fragment, instant ? 'added' : 'own');
		const url = pagePath(i18n.locale, addressPage) + location.search + (fragment ? `#${fragment}` : '');
		if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);
	}

	/** From a shared chart to a blank form for the visitor's own. */
	function startOwn() {
		cancelAnimationFrame(raf);
		cancelAnimationFrame(tableRaf);
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		leavePair('make-own');
		linkNote = '';
		form = blankForm(newChartSettings());
		chart = null;
		meta = null;
		share = null;
		instant = false;
		pins = null;
		showResult = false;
		homeTab = 'single';
		track('start_own');
		window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}
</script>

<SiteHeader page={addressPage} wheelMode={!shown && !design ? wheelMode : undefined} onWheelMode={toggleWheel} />

<main class="page">
	<section class="hero" class:home={!showResult}>
		<div
			class="stage"
			class:sky-on={!!wheelSky}
			bind:this={stage}
			style:align-self={pins && 'start'}
			style:margin-top={pins && `${pins.stage}px`}
		>
			{#if paired}<PairSwitch
					labels={paired.labels}
					signA={sunOf(paired.a)}
					signB={sunOf(paired.b)}
					bind:show
				/>{/if}
			<div class="wheel-box">
				<!-- Switching between the two people cross-fades the wheels instead of swapping them in one frame.
			     A single chart keeps one layer (key 'a'), so casting is unchanged. -->
				{#key paired ? show : 'a'}
					<div class="wheel-layer" in:fade={swap} out:fade={swap}>
						{#key use3D}
							<Wheel
								instrument={use3D}
								zodiac={form.settings.zodiac}
								{design}
								chart={shown}
								t={wheelT}
								onskip={finish}
								sky={wheelSky}
								{frame}
							/>
						{/key}
					</div>
				{/key}
				<WheelSparks quiet={!!chart && t !== Infinity} view={frame.view} />
			</div>
			{#if shown}<CastStrip chart={shown} t={wheelT} />{/if}
			{#if skyHere && sky}<SkyBar {sky} onturnon={playSkyBuild} onturnoff={closeSky} />{/if}
		</div>
		<div
			class="panel chart-panel"
			{@attach prepareChart}
			bind:this={panelEl}
			style:align-self={pins && 'start'}
			style:margin-top={pins && `${pins.panel}px`}
		>
			{#if engineError}<p class="err" role="alert"><span data-nosnippet>{engineError}</span></p>{/if}
			{#if linkNote}<p class="link-note">{linkNote}</p>{/if}
			{#if showResult && chart && meta && share}
				<!-- The switch stays over a chart: the same birth as a Vedic chart, or a second person for Match. -->
				<HomeTabs
					tab={view === 'single' ? 'single' : 'pair'}
					onpick={pickResultTab}
					hrefs={{ vedic: vedicHref, map: mapHref }}
					onleave={leaveResult}
				/>
				{#if view === 'second'}
					<BirthForm
						bind:value={formB}
						oncast={() => void prepareSecond()}
						second={{ first: form, settings: chart.input.settings, oncancel: cancelSecond }}
					>
						{#snippet above()}
							<!-- Saved people, one tap to the pair (the person on screen left out). -->
							{#if secondChoices.length}
								<PeopleChips
									people={secondChoices}
									onpick={pickSecond}
									onedit={() => people.openSheet(true)}
								/>
								<p class="or">{msg.people.orSomeoneNew}</p>
							{/if}
						{/snippet}
					</BirthForm>
				{:else if paired && pair}
					<PairPanel
						chartA={paired.a}
						chartB={paired.b}
						metaA={meta}
						metaB={pair.meta}
						shareA={share}
						shareB={pair.share}
						cross={pair.cross}
						labels={paired.labels}
						bind:topic={pairTopic}
						shared={pair.shared}
						still={pair.still}
						onchange={() => startPair('top')}
						onback={() => backToOne('back')}
						onnew={startOwn}
						onexpand={pinPanel}
					/>
				{:else}
					<!-- Full page load, as for the other tools. Not fetched ahead: the page is asked for only on a click. -->
					<a class="workspace-link" href={workspaceHref} data-sveltekit-reload onclick={leaveForWorkspace}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<circle cx="12" cy="12" r="8.5" />
							<path d="M12 7v5l3.5 2" />
						</svg>
						<span>{msg.workspace.openExplorer}</span>
						<span class="go" aria-hidden="true"></span>
					</a>
					<ResultPanel
						{chart}
						{meta}
						{share}
						{mismatch}
						{form}
						bind:topic
						still={quiet}
						shared={instant}
						onedit={edit}
						onnew={startOwn}
						onexpand={pinPanel}
						onsettle={finish}
						onpair={() => startPair('top')}
					/>
				{/if}
			{:else}
				<HomeTabs bind:tab={homeTab} onpick={pickTab} onleave={leaveHome} />
				{#if homeTab === 'single'}
					<!-- Chinese and Japanese put no space between words. -->
					<h1>
						{msg.hero.titleBefore}<br /><i>{msg.hero.titleAccent}</i>{i18n.locale === 'zh' ||
						i18n.locale === 'ja'
							? ''
							: ' '}{msg.hero.titleAfter}
					</h1>
					<p class="lede">{msg.hero.lede}</p>
				{:else}
					<h1>{msg.hero.pairTitleBefore}<br /><i>{msg.hero.pairTitleAccent}</i></h1>
					<p class="lede">{msg.hero.pairLede}</p>
					{#if matchChoices.length}
						<PeopleChips people={matchChoices} onpick={pickForPair} onedit={() => people.openSheet(true)} />
						<p class="or">{msg.people.orSomeoneNew}</p>
					{/if}
				{/if}
				<!-- One form for Natal chart and Compatibility's first person, so switching tabs keeps every field as typed. -->
				{#if homeTab === 'single' || pairStep === 1}
					<BirthForm
						bind:value={form}
						oncast={homeTab === 'single' ? cast : toStep2}
						chip={homeTab === 'pair' ? { label: chips.a, tone: 'a', sign: signA } : undefined}
						submitLabel={homeTab === 'pair' ? msg.pair.next : undefined}
					/>
				{:else}
					<PersonLine
						chip={{ label: chips.a, tone: 'a', sign: signA }}
						{form}
						onedit={() => (pairStep = 1)}
					/>
					<BirthForm
						bind:value={tabB}
						oncast={castPairFromTab}
						second={{ first: form, settings: form.settings }}
						chip={{ label: chips.b, tone: 'b', sign: signB }}
					/>
				{/if}
			{/if}
		</div>
	</section>

	{#if chart}
		<section class="data" data-place="data" bind:this={dataEl}>
			{#if paired && pair && shown && meta && share}
				<!-- Pair view: one segmented control over the tables — the aspects between the charts, or either person's
			     chart data. A person tab is the wheel's switch, so both follow each other. -->
				<PairTabs
					a={paired.a}
					b={paired.b}
					labels={paired.labels}
					cross={pair.cross}
					signA={sunOf(paired.a)}
					signB={sunOf(paired.b)}
					bind:show
				/>
				<div class="next">
					<div class="next-in">
						<PairActions
							chartA={paired.a}
							chartB={paired.b}
							metaA={meta}
							metaB={pair.meta}
							shareA={share}
							shareB={pair.share}
							cross={pair.cross}
							labels={paired.labels}
							bind:topic={pairTopic}
							place="bottom"
						/>
					</div>
				</div>
			{:else}
				<div class="sec">
					<h2>{msg.headings.chartData}</h2>
					<!-- The counts hold their room while the table builds: on a narrow phone they take a line of their own, and
					     the rows being read would move down by it when the build ends. -->
					<span class="counts" class:building={tableT !== Infinity}>
						<span>{msg.table.counts(chart.points.length, chart.aspects.length)}</span>
						{#if tableT !== Infinity}<span class="now">{msg.table.calculating}</span>{/if}
					</span>
				</div>
				<ChartTable {chart} t={tableT} buildMs={TABLE_BUILD_MS} />
				{#if showResult && view === 'single'}
					{#key chart}
						<Patterns {chart} />
						<Returns {chart} />
					{/key}
				{/if}
				{#if showResult && meta && share}
					<!-- The same actions again, so someone who has read down to here can ask, download or share without
				     scrolling back up. -->
					<div class="next">
						<div class="next-in">
							<ResultActions {chart} {meta} {share} bind:topic place="bottom" onsettle={finish} />
							{#if view === 'single'}<AddPairButton onclick={() => startPair('bottom')} />{/if}
						</div>
					</div>
				{/if}
			{/if}
		</section>
	{/if}

	<ReadingView
		topics={reading.mode === 'pair' ? PAIR_TOPICS : reading.mode === 'sky' ? SKY_TOPICS : READING_TOPICS}
		topicName={(t) =>
			reading.mode === 'pair'
				? msg.pairTopics[t as PairTopic]
				: t === 'overall'
					? msg.sky.overall
					: msg.topics[t as ReadingTopic]}
		onpick={pickReading}
	/>
	<LearnSection
		label={msg.faq.title}
		intro={addressPage === 'compatibility' ? msg.faq.intro.pair : msg.faq.intro.natal}
		items={addressPage === 'compatibility' ? msg.faq.pair : msg.faq.natal}
	>
		<!-- The same choices as the switch over the form: a chart on screen, or the form as typed, goes along. -->
		<ToolLinks
			page={addressPage}
			hrefs={showResult ? { vedic: vedicHref, map: mapHref } : undefined}
			onleave={showResult ? leaveResult : leaveHome}
			onpick={pickFromBottom}
		/>
	</LearnSection>
</main>
<Footer />
<PeopleSheet onopen={openPerson} onnew={newChart} />

{#if tableWaiting}
	<!-- Just the chevron: a caption under it got lost over the text and the background. -->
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
	/* The panel can grow beyond the first screen without moving the wheel. */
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
	.stage {
		--wheel-size: min(80svh, 56.25rem);
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: start;
		/* Center the wheel alone below the header, excluding controls added after casting.
		   The percentage in the margin resolves against this grid column's width. */
		margin-top: max(0px, (100svh - 4.625rem - 1.625rem - min(100%, var(--wheel-size))) / 2);
	}
	@media (min-width: 108em) and (min-height: 60em) {
		.stage {
			--wheel-size: min(85svh, 56.25rem);
		}
	}
	.stage :global(svg) {
		position: relative;
		max-width: var(--wheel-size);
	}
	.wheel-box {
		position: relative;
		display: grid;
		width: 100%;
		max-width: var(--wheel-size);
	}
	/* Keep the same footprint in both modes. Let the slider scroll into reach on shorter screens. */
	.stage.sky-on {
		position: sticky;
		top: min(1rem, 100svh - var(--wheel-size) - 17rem);
	}
	/* Both wheels share one cell while they cross-fade, so the page does not jump. */
	.wheel-layer {
		position: relative;
		grid-area: 1 / 1;
		min-width: 0;
	}
	.err {
		color: var(--hard);
		font-size: 0.8125rem;
	}
	/* My people on the home form. */
	.or {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		margin: 0 0 1.125rem;
		color: var(--faint);
		font-size: 0.75rem;
	}
	.or::before,
	.or::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--line);
	}
	.link-note {
		color: var(--metal);
		font-size: 0.8125rem;
		margin: 0 0 1rem;
	}
	.workspace-link {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 2.75rem;
		margin: 0 0 1.25rem;
		padding: 0.625rem 0.875rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		color: var(--ink);
		font: 600 0.9375rem/1.3 var(--sans);
		text-decoration: none;
	}
	.workspace-link:hover {
		border-color: var(--metal);
		color: var(--metal);
	}
	.workspace-link:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.workspace-link svg {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: var(--metal);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.workspace-link .go {
		flex: none;
		width: 0.45rem;
		height: 0.45rem;
		margin: 0 0.25rem 0 auto;
		transform: rotate(45deg);
		border-top: 1.5px solid var(--dim);
		border-right: 1.5px solid var(--dim);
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
	/* A link to the Compatibility tab: blank card (not the Natal chart tab) until the app has switched tabs. */
	:global(html[data-tab-pending]) .panel > * {
		visibility: hidden;
	}
	.data {
		width: 100%;
		max-width: 96.5rem;
		margin: 0.5rem auto 3rem;
		padding: 1.125rem 1.75rem 1.75rem;
		animation: rise 0.6s ease both;
	}
	/* Under the chart data: a hairline, then the actions in the panel's width. */
	.next {
		margin-top: 1.75rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--line);
	}
	.next-in {
		max-width: 26rem;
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
		gap: 0.75rem;
		flex-wrap: wrap;
	}
	.sec h2 {
		font: 400 1.625rem/1 var(--serif);
		margin: 0;
	}
	.sec span {
		font: 400 0.75rem var(--mono);
		color: var(--dim);
	}
	.counts {
		display: inline-grid;
	}
	.counts > span {
		grid-area: 1 / 1;
	}
	.counts.building > :not(.now) {
		visibility: hidden;
	}
	/* Hidden while typing: on a phone it would sit on the field just above the keyboard. */
	:global(body:has(input:focus)) .to-table {
		display: none;
	}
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
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.stage {
			margin-top: 0;
		}
		.stage.sky-on {
			position: relative;
			top: auto;
		}
		/* minmax(0, …): a long row inside (the saved people's chips) scrolls in its place instead of widening the page. */
		.hero {
			grid-template-columns: minmax(0, 1fr);
			padding: 0.375rem 1rem 0.875rem;
			gap: 0.75rem;
			min-height: 0;
			flex: none;
		}
		.panel {
			padding: 1.375rem 1.125rem 1.25rem;
		}
		/* The empty form's wheel is smaller on phones, so the form starts on the first screen (owner's pick,
		   2026-11-24): about a third of the screen's height, so a tablet's stays in proportion. A cast chart grows
		   it back to full size (animated); going back to the form shrinks it at once, so the scroll to the form
		   lands where it is measured. A link that opens a chart keeps it full size (src/lib/ui/chartLink.ts). */
		.hero:not(.home) .wheel-box,
		.hero:not(.home) .stage :global(svg) {
			transition: max-width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
		}
		:global(html:not([data-chart-link])) .hero.home .wheel-box,
		:global(html:not([data-chart-link])) .hero.home .stage :global(svg) {
			max-width: min(62vw, max(33svh, 12rem));
		}
		.data {
			width: auto;
			margin: 0.25rem 0.5rem 2.25rem;
			padding: 0.875rem 0.75rem 1.25rem;
		}
	}
</style>

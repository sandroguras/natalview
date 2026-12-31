<script lang="ts">
	import ChineseStyle from '$lib/result/ChineseStyle.svelte';
	import { readingAccess } from '$lib/reading/access.svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { track } from '$lib/analytics';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import GlobePreview from '$lib/map/GlobePreview.svelte';
	import { warmChart } from '$lib/form/warmChart';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { buildLines, lineDistance, skyAt, type LineKind, type MapLine, type MapPlanet } from '$lib/astro/lines';
	import { newChartSettings } from '$lib/form/advancedPreferences';
	import { DEFAULT_SETTINGS, type Chart, type Zodiac } from '$lib/astro/types';
	import { pairLabels } from '$lib/content/pair';
	import BirthForm from '$lib/form/BirthForm.svelte';
	import { castForm } from '$lib/form/castForm';
	import { offsetFromLink } from '$lib/form/repeatedHour';
	import { carriedSettings, markOwnLink, markPairNextLink, saveDraft, takeDraft, takeOwnLink } from '$lib/form/draft';
	import HomeTabs from '$lib/form/HomeTabs.svelte';
	import ToolLinks from '$lib/form/ToolLinks.svelte';
	import type { Pill } from '$lib/form/homeTabs';
	import PlaceSearch from '$lib/form/PlaceSearch.svelte';
	import type { BirthFormValue, Place } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO, pagePath } from '$lib/i18n/locales';
	import { anglesAt, linesNear, type NearLine } from '$lib/map/cityCheck';
	import type { Engine, Projection } from '$lib/map/engine';
	import { loadLineTexts, type LineTexts } from '$lib/map/lineTexts';
	import { mapFragment, mapPairFragment, mapUrl, readMapHash, readMapPair } from '$lib/map/mapLink';
	import {
		lineId,
		lineKey,
		loadCities,
		loadCityNames,
		loadOutline,
		rankPair,
		rankPlaces,
		THEME_KEYS,
		themeLines,
		WHY_KM,
		type CityLine,
		type LineKey,
		type MapCity,
		type RankedCity,
		type RankedCountry,
		type Ranking,
		type ThemeKey
	} from '$lib/map/places';
	import { lineSchedule, rowTimes } from '$lib/map/timeline';
	import PeopleChips from '$lib/people/PeopleChips.svelte';
	import PeopleSheet from '$lib/people/PeopleSheet.svelte';
	import SavePerson from '$lib/people/SavePerson.svelte';
	import { samePerson, type Person } from '$lib/people/people';
	import { people } from '$lib/people/store.svelte';
	import { countryName } from '$lib/places/countryName';
	import { resolveSharedPlace } from '$lib/places/sharedPlace';
	import ActionMenus from '$lib/result/ActionMenus.svelte';
	import AddPairButton from '$lib/result/AddPairButton.svelte';
	import BotLink from '$lib/result/BotLink.svelte';
	import ReadingView from '$lib/result/ReadingView.svelte';
	import { ReadingSession, type AnyTopic } from '$lib/reading/session.svelte';
	import type { CityPayload } from '$lib/reading/types';
	import { openReadingView, setReadingSession } from '$lib/reading/view';
	import { onScreen } from '$lib/share/current.svelte';
	import type { ShareState } from '$lib/share/link';
	import type { Pictures } from '$lib/share/prepared';
	import { pairFragment, shareFragment } from '$lib/share/short';
	import { clearChartLink } from '$lib/ui/chartLink';
	import { downloadBlob, downloadText } from '$lib/ui/download';
	import Footer from '$lib/ui/Footer.svelte';
	import { isPhoneLayout } from '$lib/ui/layout';
	import LearnSection from '$lib/ui/LearnSection.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';
	import { vedicFragment } from '$lib/vedic/vedicLink';

	const msg = $derived(i18n.m);
	const am = $derived(i18n.m.astro);
	/** City readings, written on the page (the reading view over the map). */
	const reading = new ReadingSession();
	setReadingSession(reading);

	const blankForm = (): BirthFormValue => ({
		date: '',
		time: '12:00',
		place: null,
		settings: newChartSettings()
	});
	const clone = (f: BirthFormValue): BirthFormValue => JSON.parse(JSON.stringify(f));
	let form = $state<BirthFormValue>(blankForm());
	/** The second person's form, for a map for two. */
	let formB = $state<BirthFormValue>(blankForm());
	/** The second person's form is on screen over the map. */
	let addingSecond = $state(false);

	interface Birth {
		lines: MapLine[];
		chart: Chart;
		share: ShareState;
	}
	interface MapResult extends Birth {
		jdUT: number;
		zodiac: Zodiac;
		/** Places for this birth alone. */
		ranking: Ranking;
		/** A second person on the map: their lines, and the places for the two. */
		second: (Birth & { form: BirthFormValue; ranking: Ranking }) | null;
	}
	let result = $state.raw<MapResult | null>(null);
	/** The places on screen: for one, or for two. */
	const ranking = $derived(result ? (result.second?.ranking ?? result.ranking) : null);
	/** The form was cast with "time unknown": no map, and why. */
	let needTime = $state(false);
	/** Someone else's map, opened from a link. */
	let shared = $state(false);
	let error = $state('');
	let texts = $state<LineTexts | null>(null);
	/** The cities' names in the page's language (their own name where it has none). */
	let names = $state<Record<string, string>>({});
	let seq = 0;

	// The places shown: a theme's countries, each with its cities, timed to land while the lines draw.
	let theme = $state<ThemeKey>('overall');
	interface Row {
		country: RankedCountry;
		/** When its row lands, ms into the build. */
		at: number;
		/** `at`: when the city's row lands if the country is open, else a stagger for when it opens; `star`: its star. */
		cities: { city: RankedCity; at: number; star: number }[];
	}
	/** The countries whose cities are shown (the best one at first). */
	let open = $state<Set<string>>(new Set());
	let rows = $state.raw<Row[]>([]);
	/** Counts the builds, so the table's rows land again with each one. */
	let build = $state(0);
	/** What the "why" panel is about: a city of the table (or the map), or a place looked up (for one or two). */
	type Angles = { rising: number; mc: number };
	type Picked =
		| { kind: 'city'; code: string; city: RankedCity }
		| { kind: 'place'; place: Place; near: NearLine[][]; angles: Angles[] };
	let picked = $state.raw<Picked | null>(null);
	/** The "Check a city" field, and a count that empties it (a new field) when the map moves on to something else. */
	let checked = $state<Place | null>(null);
	let checkField = $state(0);
	function clearCheck() {
		if (!checked) return;
		checked = null;
		checkField++;
	}

	let mapBox = $state<HTMLElement>();
	let engine: Engine | null = null;
	let mapStarting = false;
	let mapDrawn = $state(false);
	const prepareChart = warmChart(undefined, startMap);
	/** The globe first: the flat map is one tap away. */
	let projection = $state<Projection>('globe');
	let phone = $state(false);
	let reduced = $state(false);

	let citiesLoad: Promise<MapCity[]> | null = null;
	const cities = () => (citiesLoad ??= loadCities());

	$effect(() => {
		let live = true;
		loadLineTexts(i18n.locale).then(
			(t) => live && (texts = t),
			() => {}
		);
		loadCityNames(i18n.locale).then(
			(n) => live && (names = n),
			() => {}
		);
		return () => {
			live = false;
		};
	});

	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		phone = isPhoneLayout();
		const onResize = () => (phone = isPhoneLayout());
		window.addEventListener('resize', onResize);
		people.load();
		if (readMapHash(location.hash)) void openShared();
		else {
			clearChartLink();
			try {
				const draft = takeDraft(sessionStorage);
				if (draft) form = draft;
			} catch {}
		}
		const onHash = () => readMapHash(location.hash) && void openShared();
		window.addEventListener('hashchange', onHash);
		return () => {
			seq++;
			window.removeEventListener('hashchange', onHash);
			window.removeEventListener('resize', onResize);
			engine?.destroy();
			engine = null;
		};
	});

	/** The map itself loads beside the form (MapLibre and the first tiles), so it is there when the form is cast. */
	async function startMap() {
		if (!mapBox || mapStarting || engine) return;
		mapStarting = true;
		try {
			const { createEngine } = await import('$lib/map/engine');
			const e = await createEngine(mapBox, {
				onPick: (code, id) => pickCity(code, id),
				glyph: (p: MapPlanet) => BODY_GLYPHS[p].glyph,
				short: (k: LineKind) => am.kindShort[k],
				km: (n: number) => am.places.km(km(n)),
				reduced,
				locale: i18n.locale,
				controls: { map: msg.home.map, zoomIn: am.map.zoomIn, zoomOut: am.map.zoomOut, credit: am.map.credit },
				projection
			});
			if (!mapBox) return e.destroy();
			engine = e;
			void e.drawn.then(() => {
				if (engine === e) mapDrawn = true;
			});
			if (result) {
				engine.setLines(result.lines, result.second?.lines);
				showTheme(false);
			}
		} catch {
			// No WebGL or no map file: the table still works.
		} finally {
			mapStarting = false;
		}
	}

	/** A birth from a link, with its place looked up. */
	async function formFrom(link: NonNullable<ReturnType<typeof readMapHash>>): Promise<BirthFormValue | null> {
		const place = await resolveSharedPlace(link.place, i18n.locale);
		return place
			? {
					date: link.date,
					time: link.time,
					place,
					...offsetFromLink(link, place),
					settings: { ...DEFAULT_SETTINGS }
				}
			: null;
	}

	/** The birth in the address: someone's map, shared (or two people's). */
	async function openShared() {
		const link = readMapHash(location.hash);
		if (!link) return;
		const both = readMapPair(location.hash);
		// The visitor's own map, carried over from another page or a language switch: theirs, not shared.
		const own = takeOwnLink();
		const id = ++seq;
		const [a, b] = await Promise.all([formFrom(link), both ? formFrom(both.b) : null]);
		if (id !== seq) return;
		if (!a || (both && !b)) {
			error = msg.errors.linkPlace;
			clearChartLink();
			return;
		}
		if (own) a.settings = carriedSettings(link.date) ?? newChartSettings();
		form = a;
		if (!own) track('open_shared', { mode: 'map' });
		await cast(!own, b);
		clearChartLink();
	}

	/** A birth's lines and chart, or why there are none (no time: the map needs one). */
	function birthOf(f: BirthFormValue): Birth | 'needTime' | 'error' | null {
		// Keep Western preferences on the form for the trip back. Map readings only use the standard bodies.
		const { zodiac, houseSystem, node } = f.settings;
		const r = castForm(f, { zodiac, houseSystem, node });
		if (r.kind === 'incomplete') return null;
		if (r.kind === 'timeZone' || r.kind === 'calculation') {
			error = msg.errors[r.kind];
			return 'error';
		}
		if (!r.chart.input.timeKnown) return 'needTime';
		return { lines: buildLines(skyAt(r.chart.input.jdUT)), chart: r.chart, share: r.share };
	}

	async function cast(fromLink = false, second: BirthFormValue | null = null) {
		const id = ++seq;
		void startMap();
		let list: MapCity[];
		try {
			[, list] = await Promise.all([initEphemeris(), cities()]);
		} catch {
			citiesLoad = null;
			if (id === seq) error = msg.errors.engine;
			return;
		}
		if (id !== seq) return;
		const a = birthOf(form);
		if (!a || a === 'error') return;
		error = '';
		needTime = a === 'needTime';
		if (a === 'needTime') {
			result = null;
			return;
		}
		shared = fromLink;
		if (!shared && location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		result = {
			...a,
			jdUT: a.chart.input.jdUT,
			zodiac: form.settings.zodiac,
			ranking: rankPlaces(a.lines, list),
			second: null
		};
		theme = 'overall';
		addingSecond = false;
		clearCheck();
		track('cast', { mode: 'map' });
		if (second && samePerson(form, second)) {
			error = msg.pair.samePerson;
			setAddress();
		} else if (second) {
			formB = second;
			return castB();
		}
		await tick();
		engine?.setLines(a.lines);
		showTheme();
		if (phone) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}

	/** A second person: both people's lines, and the places that suit the two. */
	async function castB() {
		if (!result || samePerson(form, formB)) return;
		const b = birthOf(formB);
		if (!b || b === 'error') return;
		if (b === 'needTime') {
			error = am.needTime;
			return;
		}
		error = '';
		const list = await cities();
		const r = result;
		result = { ...r, second: { ...b, form: clone(formB), ranking: rankPair(r.lines, b.lines, list) } };
		addingSecond = false;
		clearCheck();
		setAddress();
		track('pair_cast', { mode: 'map' });
		await tick();
		engine?.setLines(r.lines, b.lines);
		showTheme();
		if (phone) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	}

	/** Back to one person's map. */
	async function backToOne() {
		if (!result?.second) return;
		result = { ...result, second: null };
		formB = blankForm();
		clearCheck();
		setAddress();
		await tick();
		engine?.setLines(result.lines);
		showTheme();
	}

	function startSecond() {
		error = '';
		formB = blankForm();
		addingSecond = true;
		picked = null;
		if (phone)
			void tick().then(() =>
				document
					.querySelector('.panel')
					?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
			);
	}
	/** Saved people, one tap to the map for two (the person on screen left out). */
	const secondChoices = $derived(people.people.filter((p) => !samePerson(form, p.form)));
	function pickSecond(p: Person) {
		formB = clone(p.form);
		void castB();
	}

	/** How many countries the table lists: fewer on a phone, where the page runs on under the map. */
	const listed = () => (phone ? 6 : 8);

	/** A theme on the map and in the table: the lines drawn by the laser, the rows landing as they draw. */
	function showTheme(animate = true) {
		if (!ranking) return;
		picked = null;
		const countries = ranking[theme].slice(0, listed());
		const keys = themeLines(countries, countries.length);
		open = new Set(countries.slice(0, 1).map((c) => c.code));
		// The rows on screen land while the lines draw: every country, and the cities of the open one.
		const times = rowTimes(countries.length + (countries[0]?.cities.length ?? 0), lineSchedule(keys).end);
		let i = 0;
		rows = countries.map((country) => {
			const at = times[i++];
			const shown = open.has(country.code);
			return {
				country,
				at,
				cities: country.cities.map((city, j) => {
					const t = shown ? times[i++] : j * 45;
					return { city, at: t, star: shown ? t : at + j * 60 };
				})
			};
		});
		if (animate) build++;
		const best = countries[0]?.score || 1;
		engine?.show({
			keys,
			stars: rows.flatMap((r) =>
				r.cities.map(({ city, star }) => ({
					id: city.id,
					name: city.name,
					code: r.country.code,
					lat: city.lat,
					lon: city.lon,
					score: city.score,
					born: star
				}))
			),
			countries: rows.map((r) => ({
				code: r.country.code,
				strength: Math.min(1, r.country.score / best),
				born: r.at
			})),
			lon: worldLon()
		});
	}
	const worldLon = () => (rows[0]?.cities[0]?.city.lon ?? 10) - 10;

	/** A country's row opens and closes its cities. */
	function toggleCountry(code: string) {
		const next = new Set(open);
		if (!next.delete(code)) next.add(code);
		else if (picked?.kind === 'city' && picked.code === code) unpick();
		open = next;
	}

	function setTheme(t: ThemeKey) {
		if (t === theme && picked) return unpick();
		theme = t;
		clearCheck();
		showTheme();
		track('map_theme', { theme: t });
	}

	/** A city of the table, or tapped on the map (its star, or its country for the country's best city). */
	async function pickCity(code: string, id?: number) {
		const row = rows.find((r) => r.country.code === code);
		const city = row && (row.cities.find((c) => c.city.id === id)?.city ?? row.cities[0]?.city);
		if (!city) return;
		clearCheck();
		if (!open.has(code)) open = new Set([...open, code]);
		picked = { kind: 'city', code, city };
		track('map_pick', { theme });
		const n = ++seq;
		await reveal();
		const outline = await loadOutline(city.id).catch(() => null);
		if (n !== seq) return;
		const lines = whyLines(city);
		engine?.pick({
			id: city.id,
			name: cityName(city),
			code,
			lat: city.lat,
			lon: city.lon,
			lit: lines.map(idOf),
			dist: Object.fromEntries(lines.map((w) => [idOf(w), w.km])),
			outline
		});
	}

	/** A place looked up in "Check a city": the lines near it (each person's), drawn on the map, and the angles there. */
	async function pickPlace(place: Place) {
		if (!result) return;
		const births = result.second ? [result, result.second] : [result];
		const near = births.map((b) => linesNear(b.lines, place));
		const city = rows.flatMap((r) => r.cities).find((c) => c.city.id === place.id)?.city;
		picked = {
			kind: 'place',
			place,
			near,
			angles: births.map((b) => anglesAt(b.chart.input.jdUT, place, result!.zodiac))
		};
		track('map_city', {});
		const n = ++seq;
		await reveal();
		const outline = place.id === null ? null : await loadOutline(place.id).catch(() => null);
		if (n !== seq) return;
		// The lines the panel lists (each person's nearest within 700 km), each with a dotted line and its distance;
		// with none that near, the nearest two, so the map still shows where they run.
		const per = result.second ? 3 : 4;
		const drawn = births.flatMap((b, who) =>
			near[who].length
				? near[who].slice(0, per).map((x) => ({ id: lineId(lineKey(x.line), who as 0 | 1), km: x.km }))
				: b.lines
						.map((l) => ({
							id: lineId(lineKey(l), who as 0 | 1),
							km: Math.round(lineDistance(place, l).km / 10) * 10
						}))
						.sort((x, y) => x.km - y.km)
						.slice(0, 2)
		);
		engine?.pick({
			id: city?.id ?? null,
			name: placeName(place),
			code: null,
			lat: place.lat,
			lon: place.lon,
			lit: drawn.map((d) => d.id),
			dist: Object.fromEntries(drawn.map((d) => [d.id, d.km])),
			outline
		});
	}
	$effect(() => {
		const place = checked;
		if (place) untrack(() => void pickPlace(place));
	});

	function unpick() {
		picked = null;
		clearCheck();
		seq++;
		engine?.unpick(worldLon());
	}

	/** After a pick: on a phone the map comes into view; on a desktop the panel shows the reasons. */
	async function reveal() {
		await tick();
		const behavior = reduced ? 'auto' : 'smooth';
		if (phone) mapBox?.scrollIntoView({ behavior, block: 'start' });
		else
			requestAnimationFrame(() =>
				document.querySelector('.panel .why')?.scrollIntoView({ block: 'nearest', behavior })
			);
	}

	function toggleProjection() {
		projection = projection === 'mercator' ? 'globe' : 'mercator';
		engine?.setProjection(projection);
		track('map_globe', { on: projection === 'globe' ? 'yes' : 'no' });
	}

	function edit() {
		result = null;
		needTime = false;
		picked = null;
		addingSecond = false;
		rows = [];
		engine?.clear();
		if (projection !== 'globe') {
			projection = 'globe';
			engine?.setProjection('globe');
		}
		clearCheck();
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		window.scrollTo({ top: 0, behavior: 'auto' });
	}

	/** To another page, the typed birth carried over (that page takes the draft). */
	function leave() {
		try {
			saveDraft($state.snapshot(form), sessionStorage);
		} catch {}
	}

	// The pills over a drawn map: the same birth on the other pages (the pair on Match, for a map for two).
	const homeHref = $derived(
		result
			? `${pagePath(i18n.locale, 'home')}#${shareFragment({ ...result.share, settings: { ...form.settings } })}`
			: ''
	);
	const pairHref = $derived(
		result?.second
			? `${pagePath(i18n.locale, 'compatibility')}#${pairFragment({ ...result.share, settings: { ...form.settings } }, result.second.share)}`
			: homeHref
	);
	const vedicHref = $derived(result ? `${pagePath(i18n.locale, 'vedic')}#${vedicFragment(result.share)}` : '');
	function leaveResult(key: Pill) {
		if (!shared) markOwnLink(key === 'vedic' ? vedicHref : key === 'pair' ? pairHref : homeHref);
		if (key === 'pair' && !result?.second) markPairNextLink(homeHref);
		leave();
	}

	/** The map's own link: the birth, or both births for two. */
	const fragment = () =>
		result ? (result.second ? mapPairFragment(result.share, result.second.share) : mapFragment(result.share)) : '';
	/** A map opened from a link keeps its address in step with what is on screen (one person or two), for a reload. */
	function setAddress() {
		if (!shared || !result) return;
		history.replaceState(history.state, '', `${location.pathname}${location.search}#${fragment()}`);
	}

	/** The people on a map for two, as the pair panel names them (a saved name, or the Sun sign). */
	const savedName = (f: BirthFormValue) => {
		const p = people.find(f);
		return p ? (p.me ? msg.people.you : p.name) : null;
	};
	const labels = $derived(
		result?.second
			? pairLabels(result.chart, result.second.chart, msg, {
					a: savedName(form),
					b: savedName(result.second.form)
				})
			: null
	);

	// Download and Share: the map as on screen, framed, with the best places; and every theme's places as text.
	function pictureInfo() {
		return {
			theme: am.themes[theme],
			title: result?.second ? am.pair.title : am.places.title,
			brand: am.image.brand,
			places: rows.map((r) => `${country(r.country.code)}: ${r.country.cities.map(cityName).join(', ')}`),
			legend: labels ? `¹ ${labels.a} · ² ${labels.b}` : undefined,
			dark: document.documentElement.dataset.theme !== 'light'
		};
	}
	async function pictures(): Promise<{ tall: Blob; instagram: Blob }> {
		if (!engine) throw new Error('map: no picture without the map');
		const [{ buildMapPictures }, snap] = await Promise.all([import('$lib/map/picture'), engine.snapshot()]);
		return buildMapPictures(snap, pictureInfo());
	}
	const buildPictures = async (): Promise<Pictures> => {
		const { tall, instagram } = await pictures();
		return {
			tall: new File([tall], 'natalview-map.png', { type: 'image/png' }),
			instagram: new File([instagram], 'natalview-map-instagram.png', { type: 'image/png' })
		};
	};
	async function downloadImage(close: () => void) {
		close();
		await tick();
		downloadBlob('natalview-map.png', (await pictures()).tall);
		track('download_png', { place: 'top', mode: 'map' });
	}
	function downloadPlaces() {
		if (!ranking) return;
		const out = [
			`NatalView · ${am.image.brand}`,
			labels ? `${am.pair.title}: ¹ ${labels.a} · ² ${labels.b}` : am.places.title,
			''
		];
		for (const t of THEME_KEYS) {
			out.push(am.themes[t].toUpperCase(), '');
			ranking[t].slice(0, 8).forEach((c, i) => {
				out.push(`${i + 1}. ${country(c.code)}`);
				for (const city of c.cities) {
					const why = whyLines(city)
						.map((w) => `${who(w)}${reason(w)} (${gist(w.key)})`)
						.join('; ');
					out.push(`   ${cityName(city)}: ${why}`);
				}
			});
			out.push('');
		}
		out.push('natalview.com');
		downloadText('natalview-map.txt', out.join('\n'));
		track('download_txt', { place: 'top', mode: 'map' });
	}

	const intl = $derived(LOCALE_INFO[i18n.locale].intl);
	const country = (code: string) => countryName(code, intl, code);
	const flag = (code: string) =>
		/^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65)) : '';
	const lineName = (l: { planet: MapPlanet; kind: LineKind }) => am.line(msg.bodies[l.planet], am.kinds[l.kind]);
	const keyLine = (key: LineKey) => {
		const [planet, kind] = key.split('-') as [MapPlanet, LineKind];
		return { planet, kind };
	};
	const idOf = (w: CityLine) => lineId(w.key, w.who);
	/** On a map for two, whose line it is: ¹ or ². */
	const who = (w: CityLine) => (result?.second ? (w.who ? '² ' : '¹ ') : '');
	const reason = (w: CityLine) =>
		w.km < 15
			? am.places.through(lineName(keyLine(w.key)))
			: am.places.near(lineName(keyLine(w.key)), km(w.km), w.side);
	const km = (n: number) => n.toLocaleString(i18n.locale);
	const whyLines = (city: RankedCity) => city.why.filter((w) => w.km < WHY_KM);
	/** A city's name in the page's language. */
	const cityName = (c: { id: number; name: string }) => names[String(c.id)] ?? c.name;
	/** A looked-up place's name: the page's language's for a city on the list, else its own, without region and country. */
	const placeName = (p: Place) => (p.id !== null && names[String(p.id)]) || p.label.split(',')[0].trim();
	const gist = (key: string) => texts?.[key] ?? '';

	// Tell the language switcher what to take along: the map on screen, or the form being filled in.
	$effect(() => {
		onScreen.mode = result ? 'chart' : 'form';
		onScreen.fragment = result ? fragment() : null;
		onScreen.form = form;
		onScreen.home = null;
	});
	let needEl = $state<HTMLElement>();
	$effect(() => {
		if (needTime) void tick().then(() => needEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
	});

	// The city reading: what is sent about the picked place (its name, country and the reader's lines near it).
	/** A place name for the reading: a city of the list by its own name, a looked-up place with its region and country
	 * (so Lisbon in Maine isn't read as Lisbon in Portugal), cut at a comma to the length the endpoint takes. */
	const sentName = (label: string) => {
		// Only what the endpoint takes: letters, marks, digits, spaces, punctuation; never markup, quotes or brackets.
		const clean = label
			.replace(/[<>{}[\]`"\\|]/g, ' ')
			.replace(/[^\p{L}\p{M}\p{N}\p{Zs}\p{P}]/gu, ' ')
			.replace(/\s+/g, ' ');
		let parts = clean
			.split(',')
			.map((x) => x.trim())
			.filter(Boolean);
		while (parts.length > 1 && parts.join(', ').length > 60) parts = parts.slice(0, -1);
		return parts.join(', ').slice(0, 60);
	};
	const cityLines = (near: NearLine[]): CityPayload['lines'] =>
		near.slice(0, 8).map((n) => ({ planet: n.line.planet, kind: n.line.kind, km: n.km, side: n.side }));
	const citySource = $derived.by(() => {
		if (!result || result.second || !picked) return null;
		const p = picked,
			r = result;
		if (p.kind === 'city') {
			return {
				mode: 'city' as const,
				chart: r.chart,
				cityLabel: cityName(p.city),
				fileLabel: p.city.name,
				city: {
					name: sentName(cityName(p.city)),
					country: p.code,
					lines: cityLines(linesNear(r.lines, p.city))
				}
			};
		}
		const listed =
			p.place.id === null
				? null
				: rows
						.flatMap((x) => x.cities.map((c) => ({ c: c.city, code: x.country.code })))
						.find((x) => x.c.id === p.place.id);
		return {
			mode: 'city' as const,
			chart: r.chart,
			cityLabel: placeName(p.place),
			fileLabel: listed ? listed.c.name : p.place.label,
			city: {
				name: sentName(listed ? cityName(listed.c) : p.place.label),
				country: listed?.code ?? '',
				lines: cityLines(p.near[0])
			}
		};
	});
	// The reading session follows the picked place (a new birth drops the readings; another city keeps them).
	$effect(() => {
		if (citySource) reading.setSource(citySource, i18n.locale);
	});
	function readCity(e: MouseEvent) {
		if (!citySource) return;
		reading.start(theme, 'top');
		openReadingView(e.currentTarget as HTMLElement);
	}
	/** Another theme picked inside the reading view: that theme's reading of the same city. */
	function pickReading(t: AnyTopic) {
		reading.start(t, 'view');
	}

	/** "Open" in My people: that person's map. */
	function openPerson(p: Person) {
		seq++;
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		form = clone(p.form);
		track('person_open', { mode: 'map' });
		void cast();
	}
</script>

{#snippet reasons(list: CityLine[])}
	{#each list as w (idOf(w))}
		{@const l = keyLine(w.key)}
		<div class="r p-{l.planet}">
			<span class="g" aria-hidden="true">{BODY_GLYPHS[l.planet].glyph}</span>
			<b>{reason(w)}</b>
			<span>{gist(w.key)}</span>
		</div>
	{/each}
{/snippet}

{#snippet nearList(list: NearLine[])}
	{#each list.slice(0, result?.second ? 3 : 4) as n (lineKey(n.line))}
		<div class="r p-{n.line.planet}">
			<span class="g" aria-hidden="true">{BODY_GLYPHS[n.line.planet].glyph}</span>
			<b>
				{n.km < 15 ? am.places.through(lineName(n.line)) : lineName(n.line)}
				<em class="km">
					{#if n.km >= 15}{am.city.distance(km(n.km), n.side)} ·
					{/if}<i class:strong={n.strong}>{n.strong ? am.city.strong : am.city.felt}</i>
				</em>
			</b>
			<span>{gist(lineKey(n.line))}</span>
		</div>
	{:else}
		<p class="soft">{am.city.none}</p>
	{/each}
{/snippet}

{#snippet why(p: Picked)}
	<div class="why" aria-live="polite">
		<button type="button" class="back" onclick={unpick}><span aria-hidden="true">←</span> {am.places.back}</button>
		{#if p.kind === 'city'}
			<!-- The flag says the country (named for screen readers). -->
			<h4>
				<span class="flag" role="img" aria-label={country(p.code)}>{flag(p.code)}</span>
				{am.places.why(cityName(p.city))}
			</h4>
			{#if labels}
				{#each [0, 1] as person (person)}
					{@const mine = whyLines(p.city).filter((w) => (w.who ?? 0) === person)}
					{#if mine.length}
						<p class="who"><sup>{person ? '²' : '¹'}</sup> {person ? labels.b : labels.a}</p>
						{@render reasons(mine.slice(0, 3))}
					{/if}
				{/each}
			{:else}
				{@render reasons(whyLines(p.city).slice(0, 3))}
			{/if}
			{#if p.city.hard.length}
				<p class="soft">
					{am.places.also(
						p.city.hard.map((h) => `${who(h)}${lineName(keyLine(h.key))} (${gist(h.key)})`).join('; ')
					)}
				</p>
			{/if}
		{:else}
			<h4>{placeName(p.place)}<small>{am.city.near}</small></h4>
			{#each p.near as list, person (person)}
				{#if labels}<p class="who"><sup>{person ? '²' : '¹'}</sup> {person ? labels.b : labels.a}</p>{/if}
				{@render nearList(list)}
				<p class="soft">{am.city.angles(msg.signs[p.angles[person].rising], msg.signs[p.angles[person].mc])}</p>
			{/each}
		{/if}
		{#if readingAccess.available && citySource}
			<ChineseStyle />
			<!-- What the city may bring, written by DeepSeek from its lines and the reader's chart. -->
			<button type="button" class="read" onclick={readCity}>
				{reading.has(theme) ? am.reading.open : am.reading.get}<span>{msg.reading.sub(am.themes[theme])}</span>
			</button>
			<p class="privacy">{am.reading.privacy}</p>
		{/if}
	</div>
{/snippet}

<SiteHeader page="astrocartography" />

<main class="page">
	<section class="hero" class:result={!!result}>
		<div class="stage">
			{#if result}
				<div class="themes" role="group" aria-label={am.themesLabel}>
					{#each THEME_KEYS as t (t)}
						<button
							type="button"
							class:on={t === theme}
							aria-pressed={t === theme}
							onclick={() => setTheme(t)}
						>
							{am.themes[t]}
						</button>
					{/each}
				</div>
			{/if}
			<div class="mapbox" bind:this={mapBox} role="region" aria-label={am.map.label}>
				{#if !mapDrawn && !result}<GlobePreview />{/if}
				{#if result}
					<div class="over">
						{#if labels}
							<!-- Whose lines: the first person's single, the second's double. -->
							<p class="legend">
								<span class="a"><i></i><span>¹ {labels.a}</span></span>
								<span class="b"><i></i><span>² {labels.b}</span></span>
							</p>
						{/if}
						<button type="button" class="proj" onclick={toggleProjection}>
							{projection === 'mercator' ? am.map.globe : am.map.flat}
						</button>
					</div>
				{/if}
			</div>
		</div>
		<div class="panel chart-panel" {@attach prepareChart}>
			{#if result}
				<!-- The switch stays over the map: the same birth on the other pages. -->
				<HomeTabs
					page="astrocartography"
					hrefs={{ single: homeHref, pair: pairHref, vedic: vedicHref }}
					onleave={leaveResult}
				/>
			{/if}
			{#if error}<p class="err" role="alert"><span data-nosnippet>{error}</span></p>{/if}
			{#if result && addingSecond}
				<BirthForm
					bind:value={formB}
					oncast={() => castB()}
					settingsMode="none"
					submitLabel={am.pair.show}
					second={{ first: form, settings: form.settings, oncancel: () => (addingSecond = false) }}
				>
					{#snippet above()}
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
			{:else if result}
				{#if picked?.kind === 'place'}
					<!-- A place looked up gets its reasons at the top of the panel (on a phone right under the map). -->
					<div class="whyslot">{@render why(picked)}</div>
				{/if}
				<h3>{result.second ? am.pair.title : am.places.title}</h3>
				<p class="sub">{result.second ? am.pair.sub : am.places.sub}</p>
				<div class="listwrap">
					{#key build}
						<ul class="list" class:go={!reduced}>
							{#each rows as row (row.country.code)}
								{@const isOpen = open.has(row.country.code)}
								<li>
									<button
										type="button"
										class="crow tr"
										style:--d="{row.at}ms"
										aria-expanded={isOpen}
										aria-controls="cities-{row.country.code}"
										onclick={() => toggleCountry(row.country.code)}
									>
										<span class="flag" style:--i="0" aria-hidden="true">
											{flag(row.country.code)}
										</span>
										<span class="cn" style:--i="1">{country(row.country.code)}</span>
										<span class="caret" style:--i="2" aria-hidden="true"><i></i></span>
									</button>
									<div class="cities" id="cities-{row.country.code}">
										{#each isOpen ? row.cities : [] as { city, at } (city.id)}
											{@const near = whyLines(city)}
											<button
												type="button"
												class="trow tr"
												class:on={picked?.kind === 'city' && picked.city.id === city.id}
												style:--d="{at}ms"
												onclick={() => pickCity(row.country.code, city.id)}
											>
												<span style:--i="0"></span>
												<span class="nm" style:--i="1">{cityName(city)}</span>
												<span class="gl" style:--i="2">
													{#each labels ? [0, 1] : [0] as person (person)}
														{@const mine = near.filter((w) => (w.who ?? 0) === person)}
														{#if labels && mine.length}<sup class="who">
																{person ? '²' : '¹'}
															</sup>{/if}
														{#each mine as w (idOf(w))}
															{@const l = keyLine(w.key)}
															<i class="p-{l.planet}" title={lineName(l)}>
																{BODY_GLYPHS[l.planet].glyph}
															</i>
														{/each}
													{/each}
												</span>
												<span class="km" style:--i="3">
													{near.length
														? near[0].km < 15
															? am.places.onLine
															: am.places.km(km(near[0].km))
														: ''}
												</span>
											</button>
										{/each}
									</div>
									{#if picked?.kind === 'city' && picked.code === row.country.code}
										<!-- The reasons open right under the picked city's country. -->
										{@render why(picked)}
									{/if}
								</li>
							{/each}
						</ul>
					{/key}
				</div>
				<div class="check">
					{#key checkField}
						<PlaceSearch
							bind:place={checked}
							idSuffix="-city"
							label={am.city.label}
							placeholder={am.city.placeholder}
						/>
					{/key}
				</div>
				<div class="actions">
					<ActionMenus
						ids="map"
						place="top"
						imageSub={am.download.imageSub}
						textSub={am.download.textSub}
						textLabel={am.download.text}
						onimage={downloadImage}
						ontext={downloadPlaces}
						share={{
							buildPictures,
							link: () => mapUrl(location.origin, fragment()),
							nativeTitle: am.share.nativeTitle,
							privacy: msg.share.privacy,
							mode: 'map'
						}}
					>
						{#snippet save()}
							{#if result && !result.second}<SavePerson chart={result.chart} {form} />{/if}
						{/snippet}
					</ActionMenus>
					{#if result.second}
						<button type="button" class="ghost one" onclick={backToOne}>{am.pair.back}</button>
					{:else}
						<AddPairButton onclick={startSecond} />
					{/if}
					<BotLink place="map" />
				</div>
				<p class="reflect">{am.reflect}</p>
				<button type="button" class="edit" onclick={edit}>{msg.buttons.editDetails}</button>
			{:else}
				<HomeTabs page="astrocartography" onleave={leave} />
				<h1>{am.titleBefore}<br /><i>{am.titleAccent}</i></h1>
				<p class="lede">{am.lede}</p>
				<BirthForm bind:value={form} oncast={() => cast()} settingsMode="none" submitLabel={am.showMap} />
				{#if needTime}
					<!-- Under the button that was just pressed, where the eye is. -->
					<div class="need" role="status" bind:this={needEl}>
						<p>{am.needTime}</p>
						<a href={pagePath(i18n.locale, 'home')} onclick={leave} data-sveltekit-reload>{am.seeChart}</a>
					</div>
				{:else}
					<p class="note">{am.timeNote}</p>
				{/if}
			{/if}
		</div>
	</section>

	<LearnSection label={msg.faq.title} intro={msg.faq.intro.astro} items={msg.faq.astro}>
		<ToolLinks
			page="astrocartography"
			hrefs={result ? { single: homeHref, pair: pairHref, vedic: vedicHref } : undefined}
			onleave={result ? leaveResult : leave}
		/>
	</LearnSection>
</main>
<PeopleSheet onopen={openPerson} onnew={edit} />
<ReadingView topics={THEME_KEYS} topicName={(t) => am.themes[t as ThemeKey]} onpick={pickReading} />
<Footer />

<style>
	.hero {
		flex: 1 0 auto;
		display: grid;
		grid-template-columns: minmax(0, 1.55fr) minmax(24rem, 1fr);
		gap: clamp(1.5rem, 2.5vw, 2.5rem);
		align-items: center;
		width: 100%;
		max-width: 100rem;
		min-height: calc(100svh - 4.625rem);
		margin: 0 auto;
		padding: 0.5rem 1.75rem 1.125rem;
	}
	/* With a map: the map and the table fill the window, the table scrolling inside its panel. */
	.hero.result {
		align-items: stretch;
		grid-template-rows: minmax(0, 1fr);
		height: calc(100svh - 4.5rem);
		min-height: 36rem;
		flex: none;
	}
	.stage {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}
	.hero:not(.result) .stage {
		height: min(44rem, calc(100svh - 7rem));
	}
	/* Each planet's colour, as on the map. */
	.hero {
		--p-sun: #f2c14e;
		--p-moon: #d9d9e6;
		--p-mercury: #9fd27f;
		--p-venus: #f392b4;
		--p-mars: #ff6b4a;
		--p-jupiter: #e5a45a;
		--p-saturn: #bfae8e;
		--p-uranus: #4fd3db;
		--p-neptune: #7b97f7;
		--p-pluto: #c68cf2;
	}
	:global(:root[data-theme='light']) .hero {
		--p-sun: #875a00;
		--p-moon: #5d5d73;
		--p-mercury: #336b21;
		--p-venus: #b8345f;
		--p-mars: #c0341a;
		--p-jupiter: #9c5815;
		--p-saturn: #6f6044;
		--p-uranus: #0c6a73;
		--p-neptune: #2b49b8;
		--p-pluto: #7737a8;
	}
	.p-sun {
		--c: var(--p-sun);
	}
	.p-moon {
		--c: var(--p-moon);
	}
	.p-mercury {
		--c: var(--p-mercury);
	}
	.p-venus {
		--c: var(--p-venus);
	}
	.p-mars {
		--c: var(--p-mars);
	}
	.p-jupiter {
		--c: var(--p-jupiter);
	}
	.p-saturn {
		--c: var(--p-saturn);
	}
	.p-uranus {
		--c: var(--p-uranus);
	}
	.p-neptune {
		--c: var(--p-neptune);
	}
	.p-pluto {
		--c: var(--p-pluto);
	}

	.themes {
		display: flex;
		gap: 0.5rem;
		flex-wrap: nowrap;
		overflow-x: auto;
		scrollbar-width: none;
		flex: none;
	}
	.themes button {
		flex: none;
		min-height: 2.5rem;
		padding: 0 1rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: transparent;
		color: var(--dim);
		font: 500 0.875rem var(--sans);
		white-space: nowrap;
	}
	.themes button:hover {
		color: var(--ink);
		border-color: var(--metal);
		transform: none;
	}
	.themes button.on {
		border-color: var(--metal);
		color: var(--ink);
		background: color-mix(in srgb, var(--metal) 14%, transparent);
	}

	.mapbox {
		position: relative;
		flex: 1;
		min-height: 0;
		border: 1px solid var(--line);
		border-radius: 0.875rem;
		overflow: hidden;
		background: var(--bg2);
	}
	.mapbox:global(.maplibregl-map) {
		font: 0.75rem var(--sans);
	}
	.mapbox :global(.map-overlay) {
		position: absolute;
		inset: 0;
		pointer-events: none;
		z-index: 1;
	}
	/* The map library's own buttons (its stylesheet comes with the engine), in the look of the one over them. */
	.mapbox :global(.maplibregl-ctrl-group) {
		margin: 0 0.625rem 0.625rem 0;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: color-mix(in srgb, var(--panel) 88%, transparent);
		box-shadow: none;
	}
	.mapbox :global(.maplibregl-ctrl-group button) {
		width: 2.25rem;
		height: 2.25rem;
		/* Quick taps zoom the map, never the page. */
		touch-action: manipulation;
	}
	.mapbox :global(.maplibregl-ctrl-group button:first-child) {
		border-radius: calc(var(--control-radius) - 1px) calc(var(--control-radius) - 1px) 0 0;
	}
	.mapbox :global(.maplibregl-ctrl-group button:last-child) {
		border-top: 1px solid var(--line);
		border-radius: 0 0 calc(var(--control-radius) - 1px) calc(var(--control-radius) - 1px);
	}
	.mapbox :global(.maplibregl-ctrl-group button:hover) {
		transform: none;
	}
	.mapbox :global(.maplibregl-ctrl-group button:focus-visible),
	.mapbox :global(.maplibregl-ctrl-attrib:has(summary:focus-visible)) {
		box-shadow: none;
		outline: 2px solid var(--metal);
		outline-offset: -2px;
	}
	@media (hover: hover) {
		.mapbox :global(.maplibregl-ctrl-group button:not(:disabled):hover) {
			background: color-mix(in srgb, var(--metal) 14%, transparent);
		}
	}
	:global(:root[data-theme='dark']) .mapbox :global(.maplibregl-ctrl-icon),
	:global(:root[data-theme='dark']) .mapbox :global(.maplibregl-ctrl-attrib-button) {
		filter: invert(1);
	}
	/* The credit: a quiet sign in the other corner, the name beside it once pressed. */
	.mapbox :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
		min-height: 2.25rem;
		margin: 0 0 0.625rem 0.625rem;
		padding: 0 0 0 2.25rem;
		border-radius: var(--control-radius);
		background: none;
		color: var(--dim);
		line-height: 2.25rem;
	}
	.mapbox :global(.maplibregl-ctrl-attrib.maplibregl-compact-show) {
		padding-right: 0.75rem;
		background: color-mix(in srgb, var(--panel) 88%, transparent);
		box-shadow: inset 0 0 0 1px var(--line);
	}
	.mapbox :global(.maplibregl-ctrl-attrib .maplibregl-ctrl-attrib-button) {
		width: 2.25rem;
		height: 2.25rem;
		background-color: transparent;
		background-position: center;
		background-repeat: no-repeat;
		box-shadow: none;
		opacity: 0.6;
	}
	.mapbox :global(.maplibregl-ctrl-attrib .maplibregl-ctrl-attrib-button:hover) {
		opacity: 1;
	}
	.mapbox :global(.maplibregl-ctrl-attrib a) {
		display: block;
		color: var(--dim);
	}
	/* Over the map's top edge: the legend gets the room the button leaves, whatever its word is in this language. */
	.over {
		position: absolute;
		inset: 0.625rem 0.625rem auto;
		z-index: 2;
		display: flex;
		align-items: flex-start;
		gap: 0.625rem;
		container-type: inline-size;
		pointer-events: none;
	}
	.proj {
		flex: none;
		min-height: 2.25rem;
		margin-left: auto;
		padding: 0 0.875rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: color-mix(in srgb, var(--panel) 88%, transparent);
		color: var(--ink);
		font: 500 0.8125rem var(--sans);
		pointer-events: auto;
	}
	.proj:hover {
		border-color: var(--metal);
		transform: none;
	}

	.note {
		margin: 0.75rem 0 0;
		color: var(--dim);
		font-size: 0.75rem;
	}
	.err {
		color: var(--hard);
		font-size: 0.8125rem;
	}
	.need {
		margin: 1rem 0 0;
		padding: 0.875rem 1rem;
		border: 1px solid var(--metal);
		border-radius: 0.375rem;
	}
	.need p {
		margin: 0 0 0.625rem;
		font-size: 0.875rem;
		line-height: 1.5;
	}
	.need a {
		color: var(--metal);
		font-size: 0.875rem;
	}

	.panel {
		position: relative;
		min-width: 0;
		display: flex;
		flex-direction: column;
		background: var(--panel);
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.25rem 4rem -1rem #24183214;
		padding: 1.875rem 1.875rem 1.625rem;
	}
	.hero.result .panel {
		padding: 1.375rem 1.375rem 1.125rem;
		min-height: 0;
		overflow: auto;
		scrollbar-width: thin;
	}
	.panel h3 {
		margin: 0;
		font: 600 0.6875rem var(--sans);
		letter-spacing: 0.13em;
		text-transform: uppercase;
		color: var(--metal);
	}
	.sub {
		margin: 0.375rem 0 0.75rem;
		color: var(--dim);
		font-size: 0.8125rem;
		line-height: 1.45;
	}
	/* The table runs its full length; the panel scrolls as a whole when it is longer than the window. */
	.listwrap {
		flex: none;
		margin: 0 -0.375rem;
		padding: 0 0.375rem;
	}
	.list {
		--k: 0.6;
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.list li {
		margin: 0 0 0.375rem;
	}
	/* A country: a row that opens and closes its cities, a caret at the end. */
	.crow {
		width: 100%;
		display: grid;
		grid-template-columns: 1.625rem 1fr auto;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.5rem;
		padding: 0.375rem 0.5rem;
		border: 0;
		border-radius: 0.375rem;
		background: none;
		color: var(--ink);
		text-align: left;
	}
	.crow:hover {
		background: color-mix(in srgb, var(--metal) 7%, transparent);
		transform: none;
	}
	/* The arrow is the caret's child: the row's landing animation sets the caret's own transform. */
	.crow .caret {
		display: grid;
		place-items: center;
		width: 1rem;
		height: 1rem;
		margin-right: 0.125rem;
	}
	.crow .caret i {
		width: 0.4375rem;
		height: 0.4375rem;
		border-right: 1.5px solid var(--dim);
		border-bottom: 1.5px solid var(--dim);
		transform: translateY(-0.125rem) rotate(45deg);
		transition: transform 0.24s ease-in-out;
	}
	.crow[aria-expanded='true'] .caret i {
		transform: translateY(0.125rem) rotate(225deg);
	}
	.cn {
		font: 500 0.9375rem var(--sans);
	}
	.flag {
		font-size: 1.25rem;
		line-height: 1;
	}
	.trow {
		width: 100%;
		display: grid;
		grid-template-columns: 1.625rem minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.25rem;
		padding: 0.3125rem 0.5rem;
		border: 0;
		border-top: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 0;
		background: none;
		color: var(--ink);
		text-align: left;
		font: 400 0.84375rem var(--sans);
	}
	.trow:hover {
		background: color-mix(in srgb, var(--metal) 7%, transparent);
		transform: none;
	}
	.trow.on {
		background: color-mix(in srgb, var(--metal) 14%, transparent);
		box-shadow: inset 2px 0 0 var(--metal);
	}
	.nm {
		min-width: 0;
		overflow-wrap: anywhere;
		white-space: normal;
	}
	.gl {
		display: flex;
		gap: 0.3125rem;
		font-size: 0.875rem;
	}
	.gl i {
		font-style: normal;
		color: var(--c);
	}
	.trow .km {
		min-width: 4rem;
		font: 400 0.75rem var(--mono);
		color: var(--dim);
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	/* Rows land as the natal chart's table rows do: top to bottom, out of a soft blur, with a brief flare of laser light. */
	.go .tr > :global(*) {
		opacity: 0;
		animation: row-in calc(0.7s * var(--k)) cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: calc(var(--d) + var(--i, 0) * 40ms * var(--k));
	}
	.go .tr {
		animation: flare calc(1.3s * var(--k)) ease-out;
		animation-delay: var(--d);
	}
	@keyframes row-in {
		from {
			opacity: 0;
			filter: blur(0.25rem);
			transform: translateY(-0.375rem);
		}
		to {
			opacity: 1;
			filter: none;
			transform: none;
		}
	}
	@keyframes flare {
		0% {
			background-color: color-mix(in srgb, var(--laser) 38%, transparent);
			box-shadow: inset 0 0 1rem color-mix(in srgb, var(--laser) 55%, transparent);
			text-shadow: 0 0 0.625rem var(--laser);
		}
		100% {
			box-shadow: inset 0 0 0 transparent;
			text-shadow: none;
		}
	}

	.whyslot {
		flex: none;
		margin: 0 0 1rem;
	}
	.why {
		border: 1px solid var(--line);
		border-left: 3px solid var(--metal);
		border-radius: 0.5rem;
		padding: 0.75rem 0.875rem;
		background: var(--panel);
	}
	.list .why {
		margin: 0.25rem 0 0.625rem;
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		margin: 0 0 0.5rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--metal);
		font: 500 0.8125rem var(--sans);
	}
	.back:hover {
		transform: none;
		text-decoration: underline;
	}
	.why h4 {
		margin: 0 0 0.375rem;
		font: 500 1.25rem/1.2 var(--serif);
	}
	.why h4 small {
		display: block;
		font: 400 0.8125rem var(--sans);
		color: var(--dim);
		margin-top: 0.125rem;
	}
	.r {
		display: grid;
		grid-template-columns: 1.25rem 1fr;
		gap: 0.25rem 0.5rem;
		margin: 0.5rem 0 0;
		font-size: 0.84375rem;
	}
	.r b {
		font-weight: 600;
	}
	.r .g {
		grid-row: span 2;
		font-size: 1rem;
		color: var(--c);
	}
	.r > span:last-child {
		color: var(--dim);
	}
	.r em {
		font-style: normal;
		font-weight: 400;
		color: var(--dim);
	}
	.r em i {
		font-style: normal;
	}
	.r em i.strong {
		color: var(--metal);
	}
	.soft {
		margin: 0.625rem 0 0;
		font-size: 0.78125rem;
		color: var(--dim);
		line-height: 1.45;
	}
	/* The city reading: the gold button the chart pages have, under the reasons. */
	.read {
		width: 100%;
		margin-top: 0.875rem;
		padding: 0.75rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		background: var(--metal);
		border: 1px solid var(--metal);
		color: var(--btn-ink);
		font: 600 0.875rem var(--sans);
		text-align: center;
	}
	.read span {
		font-weight: 400;
		font-size: 0.6875rem;
		opacity: 0.8;
	}
	.why .privacy {
		margin: 0.5rem 0 0;
		color: var(--faint);
		font-size: 0.6875rem;
		line-height: 1.45;
		text-align: center;
	}
	/* On a map for two: whose lines (¹ the first person, ² the second). */
	.why .who {
		margin: 0.75rem 0 -0.125rem;
		font: 600 0.75rem var(--sans);
		color: var(--metal);
	}
	.gl sup.who {
		margin-left: 0.25rem;
		font: 500 0.625rem var(--sans);
		color: var(--dim);
	}
	.gl sup.who:first-child {
		margin-left: 0;
	}
	.legend {
		min-width: 0;
		display: grid;
		/* Equal shares, and no more than each needs: beside a long name a short one stays whole. */
		grid-template-columns: repeat(2, minmax(0, max-content));
		gap: 0.125rem 0.875rem;
		margin: 0;
		padding: 0.375rem 0.75rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: color-mix(in srgb, var(--panel) 88%, transparent);
		font: 500 0.75rem/1.25 var(--sans);
		color: var(--ink);
	}
	/* On a small map one under the other, as tall as the button: in one row they would cover the top of the globe. */
	@container (max-width: 30rem) {
		.legend {
			grid-template-columns: minmax(0, max-content);
			padding-block: 0.3125rem;
		}
	}
	.legend > span {
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}
	/* A long saved name ends in dots. */
	.legend span span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.legend i {
		flex: none;
		width: 1.25rem;
		height: 0;
		border-top: 2px solid var(--metal);
	}
	.legend .b i {
		height: 4px;
		border-top: 1px solid var(--metal);
		border-bottom: 1px solid var(--metal);
	}

	.check {
		margin-top: 0.75rem;
		padding-top: 0.625rem;
		border-top: 1px solid var(--line);
		flex: none;
	}
	.reflect {
		margin: 0.625rem 0;
		color: var(--faint);
		font-size: 0.71875rem;
		line-height: 1.5;
		flex: none;
	}
	/* The chart pages' buttons: Download and Share, My people, a second person, the bot. */
	.actions {
		flex: none;
		margin-top: 1rem;
	}
	.actions .one {
		margin-top: 0.75rem;
		border-radius: var(--control-radius);
	}
	.ghost {
		width: 100%;
		padding: 0.75rem;
		background: transparent;
		border: 1px solid var(--line);
		color: var(--ink);
		font: 500 0.875rem var(--sans);
	}
	.ghost:hover {
		border-color: var(--metal);
	}
	.or {
		margin: 0.75rem 0 0.25rem;
		color: var(--dim);
		font-size: 0.75rem;
		text-align: center;
	}
	.edit {
		flex: none;
		display: block;
		margin: 0.25rem auto 0;
		padding: 0.5rem 0.25rem;
		background: none;
		border: 0;
		color: var(--dim);
		font: 400 0.75rem var(--sans);
		text-decoration: underline;
		text-underline-offset: 0.1875rem;
	}
	.edit:hover {
		color: var(--metal);
		transform: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.tr > :global(*) {
			opacity: 1;
		}
		.hero .mapbox {
			transition: none;
		}
	}
	@media (pointer: coarse) {
		.back {
			min-width: 2.75rem;
			min-height: 2.75rem;
		}
		.crow,
		.trow {
			min-height: 2.75rem;
		}
		.themes button {
			min-height: 2.75rem;
		}
		.proj {
			min-height: 2.75rem;
		}
		.mapbox :global(.maplibregl-ctrl-group button),
		.mapbox :global(.maplibregl-ctrl-attrib .maplibregl-ctrl-attrib-button) {
			width: 2.75rem;
			height: 2.75rem;
		}
		.mapbox :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
			min-height: 2.75rem;
			padding-left: 2.75rem;
			line-height: 2.75rem;
		}
		.ghost,
		.edit {
			min-height: 2.75rem;
		}
		.edit {
			display: flex;
			align-items: center;
		}
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		.hero,
		.hero.result {
			grid-template-columns: 1fr;
			grid-template-rows: none;
			padding: 0.375rem 1rem 0.875rem;
			gap: 0.75rem;
			height: auto;
			min-height: 0;
			flex: none;
		}
		/* The globe stays on top on a phone, as the natal chart's wheel does (owner's pick, 2026-11-26), and is as big:
		   over the empty form about a third of the screen and unframed, like the wheel there; once the map is drawn, as
		   wide as the column and square (at most 80% of the screen's height), framed. The growth is the wheel's. */
		.hero:not(.result) .stage {
			height: auto;
		}
		.hero.result .stage {
			gap: 0.625rem;
		}
		/* Drawn: the column's width, square, short enough to sit whole under the header and the theme pills. */
		.mapbox {
			flex: none;
			width: 100%;
			height: min(calc(100vw - 2rem), calc(100svh - 8rem));
			transition:
				width 0.6s cubic-bezier(0.22, 1, 0.36, 1),
				height 0.6s cubic-bezier(0.22, 1, 0.36, 1),
				border-color 0.6s,
				background-color 0.6s;
		}
		/* Empty: a square the wheel's size, centred, so a swipe beside it scrolls the page as beside the wheel. An
		   address that holds a map keeps the full size from the first frame (src/lib/ui/chartLink.ts). */
		:global(html:not([data-chart-link])) .hero:not(.result) .mapbox {
			align-self: center;
			width: min(62vw, max(33svh, 12rem));
			height: min(62vw, max(33svh, 12rem));
			border-color: transparent;
			background: transparent;
			transition: none;
		}
		.panel,
		.hero.result .panel {
			padding: 1.25rem 1rem 1.125rem;
			overflow: visible;
		}
		/* Phones: the table runs its full length; the reasons open under the picked city's country. */
	}
</style>

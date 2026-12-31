<script lang="ts">
	import { onMount } from 'svelte';
	import { goto, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { DEFAULT_SETTINGS, type BodyId, type Chart } from '$lib/astro/types';
	import { castForm } from '$lib/form/castForm';
	import { offsetFromLink } from '$lib/form/repeatedHour';
	import type { BirthFormValue } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { localePath } from '$lib/i18n/locales';
	import { resolveSharedPlace } from '$lib/places/sharedPlace';
	import { decodeShare, type ShareState } from '$lib/share/link';
	import { parseShort } from '$lib/share/short';
	import { withoutTelegramParams } from '$lib/share/telegram';
	import Profections from '$lib/table/Profections.svelte';
	import { setSkyState } from '$lib/transits/context';
	import { SkyState } from '$lib/transits/skyState.svelte';
	import { CHART_LINK_ATTR } from '$lib/ui/chartLink';

	import { isPlainClick, startCalculatorTrip } from './calculatorReturn';
	import { explorerExit, explorerInit, parseCursor, toolHash, type Cursor, type Tool } from './explorerBridge';
	import { carryExplorerView } from './explorerView';

	const { tool }: { tool: Tool } = $props();
	let timing = $state<Profections>();
	let frame = $state<HTMLIFrameElement>();
	let cursor = $state.raw<Cursor>({});
	let ready = $state(false);
	let invalid = $state(false);
	let delayed = $state(false);
	const m = $derived(i18n.m);
	const titles = $derived({
		explorer: m.workspace.explorer,
		timing: m.workspace.title,
		dashboard: m.dayDashboard.title
	});
	const paths = { explorer: 'workspace/', timing: 'workspace/timing/', dashboard: 'dashboard/' };

	/**
	 * The Explorer's view that came with this history entry. An address typed over the open page has no state of its own,
	 * though SvelteKit's page.state still holds the previous entry's: it counts as a new visit.
	 *
	 * After a reload page.state stays empty until the next navigation, while the browser keeps the entry's own state.
	 * SvelteKit has no public way to read it, so the fallback uses its internal 'sveltekit:states' key. Should that key
	 * ever change, a reload only opens the default view. Both sources pass the same validation.
	 */
	function carriedView(): ReturnType<typeof carryExplorerView> {
		const entry: unknown = history.state;
		if (typeof entry !== 'object' || entry === null) return {};
		const current = carryExplorerView(page.state);
		if (current.explorerView || !('sveltekit:states' in entry)) return current;
		return carryExplorerView(entry['sveltekit:states']);
	}

	function go(destination: Tool, minute?: number, planet?: BodyId, key?: string) {
		void goto(localePath(i18n.locale) + paths[destination] + toolHash(fragment, { minute, planet, key }), {
			state: carriedView()
		});
	}

	/** The Explorer opens at the selected minute, on the selected transit if there is one. */
	function openExplorer() {
		const contact = timing?.currentContact();
		go('explorer', timing?.currentMinute(), contact?.planet, contact?.key);
	}

	/** Keep chart inputs local to the two windows. Neither URLs sent over HTTP nor browser storage carry them. */
	function receive(event: MessageEvent<unknown>) {
		if (!frame || event.origin !== location.origin || event.source !== frame.contentWindow || view.kind !== 'ready')
			return;
		if (event.data && typeof event.data === 'object' && 'type' in event.data && event.data.type === 'nv-ready') {
			frame.contentWindow?.postMessage(
				{ ...explorerInit(view.share, view.chart.input.jdUT, view.sample, cursor, titles), ...carriedView() },
				location.origin
			);
			ready = true;
			return;
		}
		if (!event.data || typeof event.data !== 'object' || !('type' in event.data) || event.data.type !== 'nv-open')
			return;
		const next = explorerExit(event.data, view.share, fragment);
		invalid = !next;
		if (next) {
			const hash = toolHash(next.fragment, next.cursor);
			const state = carryExplorerView(event.data);
			// The Explorer's own history entry keeps what it showed, so the browser's Back returns to it.
			replaceState(location.pathname + location.search + hash, state);
			void goto(localePath(i18n.locale) + paths[next.tool] + hash, { state });
		}
	}

	$effect(() => {
		if (!frame || ready) return;
		const timeout = setTimeout(() => (delayed = true), 15000);
		return () => clearTimeout(timeout);
	});

	/** Names of the messages in `errors`. */
	type Failure = 'engine' | 'invalidLink' | 'timeZone' | 'calculation';
	type View =
		| { kind: 'loading' }
		| { kind: 'failed'; failure: Failure }
		| { kind: 'ready'; chart: Chart; share: ShareState; birthDate: string; timezone: string; sample: boolean };

	/** A made-up birth, shown when the address holds no chart. Its coordinates need no place lookup. */
	const SAMPLE: BirthFormValue = {
		date: '2000-01-01',
		time: '12:00',
		place: { id: null, label: 'London', lat: 51.50813645, lon: -0.12812882, tz: 'Europe/London' },
		settings: DEFAULT_SETTINGS
	};

	let view = $state.raw<View>({ kind: 'loading' });
	/** The chart's own "#…" for the way back to the form; empty for the sample and for a link that cannot be read. */
	let fragment = $state('');
	/**
	 * The birth stays after '#', so it never reaches the server. The home page's note that the chart is the visitor's own
	 * (markOwnLink) is left unread here, so it still holds on the way back.
	 */
	const editHref = $derived(localePath(i18n.locale) + fragment);
	/** A real chart opens in the calculator without a page load, so its link back to the Explorer keeps this place. */
	function editChart(event: MouseEvent) {
		if (view.kind !== 'ready' || view.sample || !isPlainClick(event)) return;
		event.preventDefault();
		const minute = timing?.currentMinute() ?? cursor.minute;
		const state = { ...carriedView(), ...startCalculatorTrip(view.share, minute) };
		// Back returns to this minute. Not SvelteKit's replaceState: it copies the page's address into the entry's state.
		const hash = toolHash(fragment, { ...cursor, minute });
		history.replaceState(history.state, '', location.pathname + location.search + hash);
		// As src/app.html does when a chart link loads: the wheel keeps its full size until the chart is in.
		document.documentElement.setAttribute(CHART_LINK_ATTR, '');
		void goto(editHref, { state });
	}

	const chart = $derived(view.kind === 'ready' ? view.chart : null);
	let sky = $state.raw<SkyState | null>(null);
	setSkyState(() => sky);
	$effect.pre(() => {
		const next = chart ? new SkyState(chart) : null;
		sky = next;
		return () => next?.destroy();
	});

	/** The birth in a link: null when the link or place cannot be resolved. */
	async function readLink(hash: string): Promise<BirthFormValue | null> {
		const short = parseShort(hash);
		if (short) {
			const place = await resolveSharedPlace(short.place, i18n.locale);
			if (!place) return null;
			return {
				date: short.date,
				time: short.time,
				settings: short.settings,
				place,
				...offsetFromLink(short, place)
			};
		}
		// Older long links (base64 JSON) keep working.
		const shared = decodeShare(hash);
		if (!shared) return null;
		return {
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
	}

	async function build(hash: string): Promise<View> {
		const form = hash ? await readLink(hash) : SAMPLE;
		if (!form) return { kind: 'failed', failure: 'invalidLink' };
		try {
			await initEphemeris();
		} catch {
			return { kind: 'failed', failure: 'engine' };
		}
		const cast = castForm(form, form.settings);
		if (cast.kind === 'timeZone') return { kind: 'failed', failure: 'timeZone' };
		// "incomplete" is a birth the form would not accept either: a date out of range, or a time the clocks skipped.
		if (cast.kind !== 'ok') return { kind: 'failed', failure: 'calculation' };
		return {
			kind: 'ready',
			chart: cast.chart,
			share: cast.share,
			birthDate: cast.meta.date,
			timezone: cast.meta.tz,
			sample: !hash
		};
	}

	onMount(() => {
		// Only the latest address counts: a slower, older one must not replace it.
		let run = 0;
		async function open() {
			const id = ++run;
			const cleaned = withoutTelegramParams(location.hash);
			const parsed = parseCursor(cleaned === '#' ? '' : cleaned);
			const hash = parsed.fragment;
			cursor = parsed.cursor;
			ready = false;
			invalid = false;
			delayed = false;
			fragment = '';
			view = { kind: 'loading' };
			const next = await build(hash).catch((): View => ({ kind: 'failed', failure: 'calculation' }));
			if (id === run) {
				fragment = next.kind === 'ready' ? hash : '';
				view = next;
			}
		}
		void open();
		window.addEventListener('hashchange', open);
		return () => {
			run++;
			window.removeEventListener('hashchange', open);
		};
	});
</script>

<svelte:window onmessage={receive} />
<svelte:head>
	<title>{titles[tool]}</title>
	<!-- A tool for a chart already cast, not a landing page: kept out of search results. -->
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet edit()}
	<a class="edit" href={editHref} data-sveltekit-reload onclick={editChart}>{m.workspace.edit}</a>
{/snippet}

{#if tool === 'explorer' && view.kind === 'ready'}
	{#key view.chart}
		<iframe title={titles.explorer} src="/time-explorer.html" bind:this={frame} referrerpolicy="no-referrer"
		></iframe>
	{/key}
	{#if invalid}
		<div class="fallback note" role="alert">
			{m.workspace.invalidLink}
			<button type="button" class="edit" onclick={() => (invalid = false)}>{titles.explorer}</button>
		</div>
	{:else if delayed && !ready}
		<div class="fallback note" role="alert">
			{m.workspace.frameError}
			<button class="edit" onclick={() => go('timing', cursor.minute)}>{titles.timing}</button>
		</div>
	{/if}
{:else}
	<main class="page workspace-page">
		<div class="bar">
			<h1>{titles[tool]}</h1>
			{#if view.kind === 'ready' && view.sample}<span class="sample">{m.workspace.sample}</span>{/if}
			{#if view.kind === 'ready'}
				<button class="edit" onclick={openExplorer}>{titles.explorer}</button>
				{@const other = tool === 'dashboard' ? 'timing' : 'dashboard'}
				<button class="edit" onclick={() => go(other, timing?.currentMinute())}>{titles[other]}</button>
			{/if}
			{#if view.kind !== 'failed'}{@render edit()}{/if}
		</div>
		{#if view.kind === 'loading'}
			<p class="note" role="status">{m.table.calculating}</p>
		{:else if view.kind === 'failed'}
			<div class="note">
				<p role="alert">{view.failure === 'invalidLink' ? m.workspace.invalidLink : m.errors[view.failure]}</p>
				{@render edit()}
			</div>
		{:else}
			{#key view.chart}
				<Profections
					bind:this={timing}
					dashboard={tool === 'dashboard'}
					initialMinute={cursor.minute}
					initialPlanet={cursor.planet}
					initialKey={cursor.key}
					onTool={go}
					chart={view.chart}
					birthDate={view.birthDate}
					timezone={view.timezone}
					standalone
				/>
			{/key}
		{/if}
	</main>
{/if}

<style>
	iframe {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		border: none;
	}
	.fallback {
		position: fixed;
		inset: 1rem 1rem auto;
	}
	button.edit {
		padding-inline: 0.75rem;
		border: 1px solid var(--line);
		background: var(--panel);
		cursor: pointer;
		/* The previous tool can leave the pointer on a wrapped button's edge.
		   Moving the button on hover would repeatedly toggle its hit area. */
		transform: none;
	}
	button.edit:hover {
		border-color: var(--metal);
	}
	/* Nothing here sticks or clips: the workspace's own toolbar sticks to the top of the window. */
	.workspace-page {
		width: 100%;
		padding-top: calc(env(safe-area-inset-top, 0px) + 0.25rem);
	}
	/* The panel below runs edge to edge with 1rem of its own padding, so the title lines up with its contents. */
	.bar {
		padding-inline: 1rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
	}
	h1 {
		min-width: 0;
		margin: 0;
		font: 500 1.25rem/1.2 var(--serif);
		overflow-wrap: anywhere;
	}
	.sample {
		padding: 0.125rem 0.5rem;
		border: 1px solid var(--metal);
		border-radius: var(--chip-radius);
		background: var(--glow);
		color: var(--metal);
		font: 500 0.8125rem/1.4 var(--sans);
	}
	.edit {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		border-radius: var(--control-radius);
		color: var(--metal);
		font: 500 0.875rem/1.3 var(--sans);
		text-underline-offset: 0.2em;
	}
	.bar .edit:first-of-type {
		margin-inline-start: auto;
	}
	.edit:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.note {
		margin: 0.75rem 1rem 1rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		background: var(--panel);
		color: var(--dim);
	}
	.note p {
		margin: 0 0 0.25rem;
		color: var(--ink);
	}
</style>

<script lang="ts">
	import { onMount } from 'svelte';
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
	import { castForm } from '$lib/form/castForm';
	import { offsetFromLink } from '$lib/form/repeatedHour';
	import type { BirthFormValue } from '$lib/form/types';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { localePath } from '$lib/i18n/locales';
	import { resolveSharedPlace } from '$lib/places/sharedPlace';
	import { decodeShare } from '$lib/share/link';
	import { parseShort } from '$lib/share/short';
	import { withoutTelegramParams } from '$lib/share/telegram';
	import Profections from '$lib/table/Profections.svelte';
	import { setSkyState } from '$lib/transits/context';
	import { SkyState } from '$lib/transits/skyState.svelte';

	/** Names of the messages in `errors`. */
	type Failure = 'engine' | 'invalidLink' | 'timeZone' | 'calculation';
	type View =
		| { kind: 'loading' }
		| { kind: 'failed'; failure: Failure }
		| { kind: 'ready'; chart: Chart; birthDate: string; timezone: string; sample: boolean };

	/** A made-up birth, shown when the address holds no chart. Its coordinates need no place lookup. */
	const SAMPLE: BirthFormValue = {
		date: '2000-01-01',
		time: '16:00',
		place: { id: null, label: 'London', lat: 51.5074, lon: -0.1278, tz: 'Europe/London' },
		settings: DEFAULT_SETTINGS
	};

	const m = $derived(i18n.m);
	let view = $state.raw<View>({ kind: 'loading' });
	/** The chart's own "#…" for the way back to the form; empty for the sample and for a link that cannot be read. */
	let fragment = $state('');
	/**
	 * The birth stays after '#', so it never reaches the server. The home page's note that the chart is the visitor's own
	 * (markOwnLink) is left unread here, so it still holds on the way back.
	 */
	const editHref = $derived(localePath(i18n.locale) + fragment);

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
			const hash = cleaned === '#' ? '' : cleaned;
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

<svelte:head>
	<title>{m.workspace.title}</title>
	<!-- A tool for a chart already cast, not a landing page: kept out of search results. -->
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet edit()}
	<a class="edit" href={editHref} data-sveltekit-reload>{m.workspace.edit}</a>
{/snippet}

<main class="page workspace-page">
	<div class="bar">
		<h1>{m.workspace.title}</h1>
		{#if view.kind === 'ready' && view.sample}<span class="sample">{m.workspace.sample}</span>{/if}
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
			<Profections chart={view.chart} birthDate={view.birthDate} timezone={view.timezone} standalone />
		{/key}
	{/if}
</main>

<style>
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
	.bar .edit {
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

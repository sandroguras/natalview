<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { Chart } from '$lib/astro/types';
	import type { Condition } from '$lib/astro/electionTypes';
	import { SKY_FROM, SKY_UNTIL, MINUTE, selectableMinutes } from '$lib/astro/electionMinutes';
	import { fromMinute, toMinute } from '$lib/astro/profectionCursor';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';
	import ElectionFilters from './ElectionFilters.svelte';
	interface Props {
		chart: Chart;
		moment: number;
		first: number;
		last: number;
		active: boolean;
		choose: (minute: number) => void;
	}
	let { chart, moment, first, last, active, choose }: Props = $props();
	const copy = $derived(i18n.m.election);
	const locale = $derived(LOCALE_INFO[i18n.locale].intl);
	const format = $derived(
		new Intl.DateTimeFormat(locale, {
			timeZone: 'UTC',
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23'
		})
	);
	const instant = (jd: number) => new Date(Math.round((jd - 2440587.5) * 86400000));
	const min = $derived(Math.max(first, SKY_FROM));
	const max = $derived(Math.min(last, SKY_UNTIL - MINUTE));
	let open = $state(false);
	export function expand() {
		open = true;
	}
	let pinned = $state<string | null>(null);
	const value = $derived(pinned ?? toMinute(Math.max(min, Math.min(moment, max))));
	let days = $state(30);
	let conditions = $state<Condition[]>([
		{ kind: 'phase', waxing: true },
		{ kind: 'horizon', body: 'sun', above: true }
	]);
	let controller = $state.raw<AbortController | null>(null);
	let progress = $state(0);
	let failed = $state(false);
	let results = $state.raw<ReturnType<typeof selectableMinutes> | null>(null);
	const PAGE = 6;
	let count = $state(PAGE);
	let range = $state({ start: 0, end: 1 });
	const span = $derived(range.end - range.start);
	const shortDate = $derived(
		new Intl.DateTimeFormat(locale, { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' })
	);
	const hits = $derived(results ?? []);
	const near = $derived(hits.findIndex((hit) => hit.last >= moment - 1e-9));
	let cursor = $derived(near < 0 ? hits.length - 1 : near);
	const preview = $derived(hits[cursor]);
	function move(e: KeyboardEvent) {
		if (e.key === 'ArrowLeft') cursor = Math.max(0, cursor - 1);
		else if (e.key === 'ArrowRight') cursor = Math.min(hits.length - 1, cursor + 1);
		else if (e.key === 'Home') cursor = 0;
		else if (e.key === 'End') cursor = hits.length - 1;
		else return;
		e.preventDefault();
	}
	function jump(e: MouseEvent & { currentTarget: HTMLButtonElement }) {
		if (!preview) return;
		if (e.detail === 0) {
			choose(preview.first);
			return;
		}
		const box = e.currentTarget.getBoundingClientRect();
		const t = range.start + (span * (e.clientX - box.left)) / box.width;
		const distance = (hit: typeof preview) => Math.max(hit.first - t, t - hit.last, 0);
		const hit = hits.reduce((best, h) => (distance(h) < distance(best) ? h : best));
		choose(hit.first);
	}
	function stop() {
		controller?.abort();
		controller = null;
	}
	function clear() {
		stop();
		results = null;
		failed = false;
		count = PAGE;
	}
	onDestroy(stop);
	$effect(() => {
		if (!active || !open) stop();
	});
	async function search() {
		clear();
		const start = fromMinute(value);
		if (start === null || start < min || start > max || !Number.isInteger(days) || days < 1 || days > 365) {
			failed = true;
			return;
		}
		pinned = value;
		const end = Math.min(start + days, max + MINUTE);
		range = { start, end };
		const request = new AbortController();
		controller = request;
		progress = 0;
		try {
			const { searchElection } = await import('$lib/astro/election');
			if (request.signal.aborted) return;
			const matches = await searchElection(chart, { start, end }, $state.snapshot(conditions), {
				signal: request.signal,
				progress: (part) => {
					if (!request.signal.aborted) progress = part;
				}
			});
			if (!request.signal.aborted) results = selectableMinutes(matches);
		} catch {
			if (!request.signal.aborted) failed = true;
		} finally {
			if (controller === request) controller = null;
		}
	}
</script>

<details class="election" bind:open>
	<summary>{copy.title}<span aria-hidden="true">⌄</span></summary>
	{#if open}
		<p>{copy.help}</p>
		<form
			oninput={clear}
			onsubmit={(e) => {
				e.preventDefault();
				if (!controller) void search();
			}}
		>
			<div class="range">
				<label>
					{copy.start} · UTC<input
						type="datetime-local"
						required
						min={toMinute(min)}
						max={toMinute(max)}
						{value}
						oninput={(e) => {
							pinned = e.currentTarget.value;
							clear();
						}}
					/>
				</label>
				<label>
					{copy.days}<input type="number" min="1" max="365" required bind:value={days} oninput={clear} />
				</label>
			</div>
			<ElectionFilters
				bind:conditions={
					() => conditions,
					(next) => {
						conditions = next;
						clear();
					}
				}
				latitude={chart.input.lat}
			/>
			<div class="actions">
				<button
					type="submit"
					class:search={!controller}
					onclick={(e) => {
						if (controller) {
							e.preventDefault();
							stop();
						}
					}}
				>
					{controller ? copy.cancel : copy.search}
				</button>
				{#if controller}
					<progress max="1" value={progress} aria-label={copy.search}></progress>
				{/if}
			</div>
		</form>
		{#if failed}<p role="alert">{copy.failure}</p>
		{:else if results}
			<p role="status">
				{results.length ? copy.results + ' · ' + results.length.toLocaleString(locale) : copy.empty}
			</p>
			<div class="bounds">
				<span>{shortDate.format(instant(range.start))}</span><span>
					{shortDate.format(instant(range.end - MINUTE))}
				</span>
			</div>
			{#if preview}
				<button
					type="button"
					class="strip"
					onclick={jump}
					onkeydown={move}
					aria-keyshortcuts="ArrowLeft ArrowRight Home End"
					aria-label={copy.open + ' · ' + format.formatRange(instant(preview.first), instant(preview.last))}
				>
					{#each hits as hit (hit.first)}
						<span
							class:current={preview === hit}
							style:left={((hit.first - range.start) * 100) / span + '%'}
							style:width={((hit.last + MINUTE - hit.first) * 100) / span + '%'}
						></span>
					{/each}
				</button>
				<div class="preview" aria-live="polite">
					{cursor + 1} / {hits.length} · {format.formatRange(instant(preview.first), instant(preview.last))}
				</div>
			{/if}
			<div class="matches">
				{#each results.slice(0, count) as hit (hit.first)}
					<button
						type="button"
						aria-pressed={moment >= hit.first - 1e-9 && moment <= hit.last + 1e-9}
						onclick={() => choose(hit.first)}
					>
						<span>{format.formatRange(instant(hit.first), instant(hit.last))}</span>
						<span>{copy.open} ›</span>
					</button>
				{/each}
				{#if results.length > count}<button type="button" onclick={() => (count += PAGE)}>
						{copy.more}
					</button>{/if}
			</div>
		{/if}
	{/if}
</details>

<style>
	.election {
		margin: 1rem 0;
		padding: 0 0.75rem;
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		overflow-wrap: anywhere;
		container-type: inline-size;
	}
	.election[open] {
		padding-bottom: 0.75rem;
	}
	summary,
	.actions,
	.matches button {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
	}
	summary {
		cursor: pointer;
		min-height: 2.75rem;
		list-style: none;
		font: 500 1.125rem var(--serif);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary span,
	.matches button span:last-child {
		color: var(--metal);
	}
	[open] summary span {
		transform: rotate(180deg);
	}
	p,
	label {
		font-size: 0.875rem;
		color: var(--dim);
		margin: 0.375rem 0 0.75rem;
	}
	.range {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: 0.625rem;
		align-items: end;
	}
	label,
	.matches {
		display: grid;
		min-width: 0;
		gap: 0.375rem;
	}
	button,
	input {
		min-width: 0;
		min-height: 2.75rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: var(--panel);
		color: var(--ink);
		padding: 0.5rem 0.75rem;
		font: 500 1rem var(--sans);
		box-sizing: border-box;
	}
	input {
		width: 100%;
		padding-inline: 0.375rem;
	}
	button[aria-pressed='true'],
	button:hover {
		background: var(--glow);
		border-color: var(--metal);
	}
	summary:focus-visible,
	input:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	.actions {
		margin-top: 0.75rem;
	}
	.search,
	.search:hover {
		background: var(--metal);
		color: var(--btn-ink);
		flex: 1;
	}
	progress {
		accent-color: var(--metal);
		flex: 1;
		min-width: 4rem;
	}
	.matches button {
		text-align: start;
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}
	.bounds,
	.preview {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.25rem;
		font: 500 0.8125rem var(--sans);
		color: var(--dim);
	}
	.preview {
		margin: 0.375rem 0 0.75rem;
		color: var(--metal);
	}
	.strip {
		display: block;
		position: relative;
		overflow: hidden;
		width: 100%;
		margin-top: 0.25rem;
		background: var(--glow);
		padding: 0;
	}
	.strip span {
		position: absolute;
		top: 30%;
		bottom: 30%;
		min-width: 2px;
		background: var(--metal);
		opacity: 0.55;
		border-radius: var(--chip-radius);
	}
	.strip span.current {
		top: 10%;
		bottom: 10%;
		opacity: 1;
		box-shadow: 0 0 0 1px var(--metal);
	}
	@container (max-width:26rem) {
		.range {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}
</style>

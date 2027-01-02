<script lang="ts" generics="T extends AnyTopic">
	import { tick } from 'svelte';
	import ReadingPrivacy from './ReadingPrivacy.svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { AnyTopic } from '$lib/reading/session.svelte';
	import { getReadingSession, openReadingView } from '$lib/reading/view';
	import { people } from '$lib/people/store.svelte';

	/**
	 * The reading focus and the button that writes the reading on the site. Shown twice on the page (the panel and
	 * under the chart data); both open the same reading view.
	 */
	let {
		mode,
		topics,
		topic = $bindable(),
		topicName,
		place,
		sub,
		focus = true,
		labels,
		privacy
	}: {
		mode: 'single' | 'pair';
		/** False where the page picks the topic itself (the map's theme pills): no focus picker over the button. */
		focus?: boolean;
		/** Replaces the button's own wording, before and after the reading is written (the map's city reading). */
		labels?: { get: string; open: string };
		/** Replaces the disclosure's text, where more than the chart is sent. */
		privacy?: typeof i18n.m.reading.privacy;
		/** Replaces the sub-line under the button (the sky reading names its day there). */
		sub?: string;
		topics: readonly T[];
		topic: T;
		topicName: (t: T) => string;
		place: 'top' | 'bottom';
	} = $props();

	const msg = $derived(i18n.m);
	const id = $props.id();
	let open = $state(false);
	let picker = $state<HTMLDivElement>();
	let trigger = $state<HTMLButtonElement>();

	function toggle() {
		open = !open;
		if (open)
			tick().then(() =>
				picker?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
			);
	}
	function close() {
		open = false;
		trigger?.focus({ preventScroll: true });
	}
	function navigate(e: KeyboardEvent) {
		const items = Array.from(picker!.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));
		const i = items.indexOf(document.activeElement as HTMLButtonElement);
		if (e.key === 'Escape') {
			e.stopPropagation();
			close();
		} else if (e.key === 'ArrowDown') items[(i + 1) % items.length].focus();
		else if (e.key === 'ArrowUp') items[(i + items.length - 1) % items.length].focus();
		else if (e.key === 'Home') items[0].focus();
		else if (e.key === 'End') items[items.length - 1].focus();
		else return;
		e.preventDefault();
	}
	const reading = getReadingSession();
	const ready = $derived(reading.has(topic));
	/** A saved person's chart (not the visitor's own): the button says whose reading it is. Not a sky reading,
	 * which is about the visitor's day ("your sky"). */
	const who = $derived(
		mode === 'single' && reading.mode === 'single' && people.current && !people.current.me
			? people.current.name
			: null
	);
	const label = $derived(
		labels
			? ready
				? labels.open
				: labels.get
			: mode === 'pair'
				? ready
					? msg.reading.openPair
					: msg.reading.getPair
				: who
					? ready
						? msg.people.openReading(who)
						: msg.people.getReading(who)
					: ready
						? msg.reading.open
						: msg.reading.get
	);

	function read(e: MouseEvent) {
		reading.start(topic, place);
		openReadingView(e.currentTarget as HTMLElement);
	}
</script>

<svelte:window
	onpointerdown={(e) => open && !picker?.contains(e.target as Node) && (open = false)}
	onfocusin={(e) => open && !picker?.contains(e.target as Node) && (open = false)}
/>

{#if focus}
	<div class="picker" bind:this={picker}>
		<span id="{id}-label">{msg.result.readingFocus}</span>
		<button
			class="trigger"
			bind:this={trigger}
			aria-haspopup="menu"
			aria-expanded={open}
			aria-labelledby="{id}-label {id}-value"
			onclick={toggle}
			onkeydown={(e) => {
				if (e.key === 'ArrowDown' && !open) {
					e.preventDefault();
					toggle();
				}
			}}
		>
			<span id="{id}-value">{topicName(topic)}</span><span class="caret" aria-hidden="true"></span>
		</button>
		{#if open}
			<div class="menu" role="menu" tabindex="-1" aria-labelledby="{id}-label" onkeydown={navigate}>
				{#each topics as v}
					<button
						role="menuitemradio"
						aria-checked={topic === v}
						tabindex="-1"
						onclick={() => {
							topic = v;
							close();
						}}
					>
						{topicName(v)}
						{#if topic === v}<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M5 12.5l4.5 4.5L19 7.5" />
							</svg>{/if}
					</button>
				{/each}
			</div>
		{/if}
	</div>
{/if}
<button type="button" class="primary" onclick={read}>
	<span>
		{labels || mode === 'pair' || ready || who || sub ? label : msg.actions.free}{#if sub}<small>{sub}</small>{/if}
	</span>
	<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6" /></svg>
</button>
<ReadingPrivacy text={privacy ?? msg.reading.privacy} />

<style>
	.picker {
		position: relative;
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.375rem 0.625rem;
		color: var(--dim);
		font-size: 0.875rem;
		margin-bottom: 0.875rem;
	}
	/* Words stay whole. The focus takes the room it needs and the title beside it wraps; where their longest words
	   don't fit side by side (larger text in the browser), the focus goes under the title. */
	.picker > span {
		flex: 1 1 min-content;
	}
	.trigger {
		flex: 999 1 min-content;
		min-width: 0;
		max-width: max-content;
		overflow-wrap: break-word;
	}
	/* Chinese and Japanese, which otherwise break anywhere (Japanese marks its breaks, see ja.ts). */
	.picker,
	.primary {
		word-break: keep-all;
	}
	.trigger {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		padding: 0.5rem 1rem;
		min-height: 2.75rem;
		border: 1px solid var(--line);
		border-radius: var(--control-radius);
		background: transparent;
		color: var(--ink);
	}
	.trigger:hover,
	.trigger[aria-expanded='true'] {
		border-color: var(--metal);
		transform: none;
	}
	.caret {
		flex: none;
		width: 0.4375rem;
		height: 0.4375rem;
		margin-top: -0.15rem;
		border-right: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		transform: rotate(45deg);
		opacity: 0.7;
		transition: transform 0.2s ease;
	}
	.trigger[aria-expanded='true'] .caret {
		transform: translateY(0.18rem) rotate(225deg);
	}
	.menu {
		position: absolute;
		top: calc(100% + 0.5rem);
		right: 0;
		z-index: 5;
		width: max-content;
		min-width: min(100%, 15rem);
		max-width: 100%;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--menu-radius);
		padding: 0.375rem;
		box-shadow: 0 1.25rem 3rem -0.75rem #03061366;
	}
	.menu button {
		display: flex;
		width: 100%;
		min-height: 2.75rem;
		align-items: center;
		justify-content: space-between;
		gap: 0.875rem;
		background: transparent;
		border: 0;
		border-radius: 0.625rem;
		text-align: left;
		padding: 0.625rem 0.875rem;
		font: 400 0.9375rem var(--sans);
		color: var(--ink);
	}
	.menu button:hover,
	.menu button:focus-visible {
		transform: none;
		background: color-mix(in srgb, var(--metal) 14%, transparent);
	}
	.menu [aria-checked='true'] {
		color: var(--metal);
		font-weight: 600;
	}
	svg {
		width: 1.125rem;
		height: 1.125rem;
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.primary {
		display: flex;
		align-items: center;
		width: 100%;
		background: var(--metal);
		border: 1px solid var(--metal);
		color: var(--btn-ink);
		justify-content: center;
		gap: 0.75rem;
		min-height: 3.125rem;
		border-radius: var(--control-radius);
		padding: 0.75rem;
	}
	.primary span {
		font: 600 1rem var(--sans);
		overflow-wrap: anywhere;
	}
	small {
		display: block;
		font-weight: 400;
	}
	@container (max-width: 20rem) {
		.trigger,
		.picker {
			font-size: 0.8125rem;
		}
		.trigger {
			padding-inline: 0.75rem;
		}
	}
</style>

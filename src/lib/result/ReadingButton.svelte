<script lang="ts" generics="T extends AnyTopic">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { AnyTopic } from '$lib/reading/session.svelte';
	import { getReadingSession, openReadingView } from '$lib/reading/view';

	/**
	 * The reading focus and the button that writes the reading on the site. Shown twice on the page (the panel and
	 * under the chart data); both open the same reading view.
	 */
	let {
		mode, topics, topic = $bindable(), topicName, place, sub
	}: {
		mode: 'single' | 'pair';
		/** Replaces the sub-line under the button (the sky reading names its day there). */
		sub?: string;
		topics: readonly T[];
		topic: T;
		topicName: (t: T) => string;
		place: 'top' | 'bottom';
	} = $props();

	const msg = $derived(i18n.m);
	const reading = getReadingSession();
	const ready = $derived(reading.has(topic));
	const label = $derived(
		mode === 'pair' ? (ready ? msg.reading.openPair : msg.reading.getPair) : ready ? msg.reading.open : msg.reading.get
	);

	function read(e: MouseEvent) {
		reading.start(topic, place);
		openReadingView(e.currentTarget as HTMLElement);
	}
</script>

<label class="topic">{msg.result.readingFocus}
	<select bind:value={topic}>
		{#each topics as v}<option value={v}>{topicName(v)}</option>{/each}
	</select>
</label>
<button type="button" class="primary" onclick={read}>
	{label}<span>{sub ?? msg.reading.sub(topicName(topic))}</span>
</button>
<p class="privacy">{msg.reading.privacy}</p>

<style>
	.topic { display: flex; align-items: center; justify-content: space-between; gap: 0.625rem; font-size: 0.75rem; color: var(--dim); margin-bottom: 0.75rem; }
	.topic select { background-color: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: 0.1875rem; padding: 0.375rem 0.625rem; font: 500 0.8125rem var(--sans); }
	.primary { width: 100%; padding: 0.9375rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); display: flex; flex-direction: column; gap: 2px; align-items: center; font: 600 0.875rem var(--sans); text-align: center; }
	.primary span { font-weight: 400; font-size: 0.6875rem; opacity: 0.8; }
	/* What is sent and to whom: quiet, right under the button. More air below, before the next group. */
	.privacy { margin: 0.5rem 0 1rem; color: var(--faint); font-size: 0.6875rem; line-height: 1.45; text-align: center; }
	@media (pointer: coarse) {
		.topic select { min-height: 2.75rem; font-size: 1rem; }
		.privacy { font-size: 0.75rem; }
	}
</style>

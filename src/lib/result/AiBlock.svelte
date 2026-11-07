<script lang="ts" generics="T extends string">
	import { track } from '$lib/analytics';
	import { aiUrl, type AiTarget } from '$lib/export/aiLinks';
	import { copyText } from '$lib/ui/clipboard';
	import { i18n } from '$lib/i18n/locale.svelte';

	/**
	 * The reading focus and the ways to hand the text to an AI: ChatGPT as the main button, Perplexity, Gemini
	 * and a plain copy. The chart (or the pair) is already in `text`; the topics are the caller's own.
	 */
	let {
		text, linkText, topics, topic = $bindable(), topicName, label, sub, place, mode
	}: {
		/** The full text: copied, and pasted into Gemini. */
		text: string;
		/** The text in ChatGPT's and Perplexity's `?q=` links when the full one may be too long for a link. */
		linkText?: string;
		topics: readonly T[];
		topic: T;
		topicName: (t: T) => string;
		/** The main button's label. */
		label: string;
		/** The small line under it, from the topic's name. */
		sub: (topicName: string) => string;
		place: 'top' | 'bottom';
		/** Added to the analytics events when given. */
		mode?: 'single' | 'pair';
	} = $props();

	const msg = $derived(i18n.m);
	let copied = $state('');

	let flashTimer: ReturnType<typeof setTimeout> | undefined;
	const flash = (what: string, ms = 2200) => {
		copied = what;
		clearTimeout(flashTimer);
		flashTimer = setTimeout(() => (copied = ''), ms);
	};

	const extra = $derived<Record<string, string>>(mode ? { mode } : {});
	async function copyAi() {
		if (await copyText(text)) flash('ai');
		track('copy_ai', { topic, place, ...extra });
	}
	/**
	 * The text is also copied on the same tap: Gemini takes nothing from a link, and ChatGPT does not always
	 * send it either (for visitors who are not signed in it sometimes opens an empty chat). A note says to paste.
	 */
	function askAi(target: AiTarget) {
		void copyText(text).then((ok) => ok && flash('paste', 10000));
		track('ask_ai', { topic, target, place, ...extra });
	}
</script>

<label class="topic">{msg.result.readingFocus}
	<select bind:value={topic}>
		{#each topics as v}<option value={v}>{topicName(v)}</option>{/each}
	</select>
</label>
<a class="primary" href={aiUrl('chatgpt', linkText ?? text)} target="_blank" rel="noopener noreferrer" onclick={() => askAi('chatgpt')}>
	{label}<span>{sub(topicName(topic))}</span>
</a>
<p class="other-ai">
	<span>{msg.buttons.aiOr}</span>
	<a href={aiUrl('perplexity', linkText ?? text)} target="_blank" rel="noopener noreferrer" onclick={() => askAi('perplexity')}>Perplexity</a>
	<a href={aiUrl('gemini', text)} target="_blank" rel="noopener noreferrer" onclick={() => askAi('gemini')}>Gemini</a>
	<button type="button" onclick={copyAi}>{msg.buttons.copyText}</button>
</p>
{#if copied === 'ai' || copied === 'paste'}
	<p class="note ai-note" role="status">{copied === 'paste' ? msg.buttons.aiPaste : msg.buttons.copiedAi}</p>
{/if}

<style>
	.note { color: var(--metal); font-size: 0.75rem; margin: 0 0 0.625rem; }
	.topic { display: flex; align-items: center; justify-content: space-between; gap: 0.625rem; font-size: 0.75rem; color: var(--dim); margin-bottom: 0.75rem; }
	.topic select { background-color: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: 0.1875rem; padding: 0.375rem 0.625rem; font: 500 0.8125rem var(--sans); }
	.primary { width: 100%; padding: 0.9375rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); display: flex; flex-direction: column; gap: 2px; align-items: center; }
	.primary span { font-weight: 400; font-size: 0.6875rem; opacity: 0.8; }
	a.primary { box-sizing: border-box; border-radius: 0.1875rem; font: 600 0.875rem var(--sans); text-decoration: none; text-align: center; transition: transform 0.15s; }
	a.primary:hover { transform: translateY(-1px); }
	/* The other AIs: one quiet line under the main button. */
	/* Spacing: more air between groups (AI · download/share · paid reading · edit) than inside one. */
	.other-ai { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.25rem 0.5rem; margin: 0.5rem 0 1rem; font-size: 0.75rem; color: var(--faint); }
	.other-ai a, .other-ai button { padding: 0.5rem 0.625rem; background: none; border: 0; color: var(--dim); font: 500 0.75rem var(--sans); text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 0.1875rem; }
	.other-ai a:hover, .other-ai button:hover { color: var(--metal); transform: none; }
	.ai-note { text-align: center; margin: -0.5rem 0 1rem; }
	/* Touch: 44px targets and 16px text in the select. */
	@media (pointer: coarse) {
		.topic select { min-height: 2.75rem; font-size: 1rem; }
		/* Each AI link a full 44px target, with a gap so a thumb does not hit the neighbour. */
		.other-ai { gap: 0.25rem 0.75rem; margin: 0.375rem 0 0.875rem; font-size: 0.875rem; }
		.other-ai a, .other-ai button { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0 0.5rem; font-size: 0.875rem; }
	}
</style>

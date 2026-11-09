<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import ReadingLoader from '$lib/result/ReadingLoader.svelte';

	// Local preview of the reading loader (npm run dev → /dev/loader). Makes no requests at all.
	let run = $state(0);
	let theme = $state<'dark' | 'light'>('dark');
	$effect(() => {
		document.documentElement.dataset.theme = theme;
	});
</script>

<main class="demo">
	<div class="controls">
		<button type="button" onclick={() => run++}>Replay the lines</button>
		<button type="button" onclick={() => (theme = theme === 'dark' ? 'light' : 'dark')}>Switch to {theme === 'dark' ? 'light' : 'dark'}</button>
	</div>

	<section class="sheet">
		<p class="label">Before the first section</p>
		{#key run}<ReadingLoader size="big" steps={i18n.m.reading.steps} />{/key}
	</section>

	<section class="sheet">
		<p class="label">While the rest is written, under the newest section</p>
		<p class="writing"><ReadingLoader size="small" />{i18n.m.reading.writing}</p>
	</section>
</main>

<style>
	.demo { box-sizing: border-box; width: min(40rem, 100%); margin: 0 auto; padding: 1.5rem 1rem 3rem; display: grid; gap: 1.5rem; }
	.controls { display: flex; flex-wrap: wrap; gap: 0.5rem; }
	.controls button { padding: 0.625rem 1rem; background: none; border: 1px solid var(--line); color: var(--ink); font: 500 0.875rem var(--sans); }
	.sheet { background: var(--panel); border: 1px solid var(--line); border-radius: 0.5rem; padding: 1.25rem 1.5rem; }
	.label { margin: 0; color: var(--faint); font-size: 0.75rem; letter-spacing: 0.06em; text-transform: uppercase; }
	.writing { display: flex; align-items: center; gap: 0.625rem; margin: 1rem 0 0; color: var(--dim); font-size: 0.9375rem; }
</style>

<script lang="ts">
	import { fitTip, type Tip } from './tip';

	/**
	 * The chart tables' speech-bubble tooltip. Closes on a click elsewhere, a scroll, a resize or Escape; a click on
	 * one of the table's tip buttons (`openers`) is left to that button, which opens its own tip or closes this one.
	 */
	let { tip = $bindable(null), openers }: { tip: Tip | null; openers: string } = $props();
	let bubble = $state<HTMLElement | null>(null);

	// Where it opens is a guess at its height; once drawn, a bubble that runs off the screen moves to the other side
	// of the name (long translations make it taller than the guess).
	$effect(() => {
		if (!tip || !bubble) return;
		const fitted = fitTip(tip, bubble.offsetHeight, window.innerHeight);
		if (fitted !== tip) tip = fitted;
	});

	/**
	 * Moves the tooltip to <body>. Inside the table it would be positioned against any ancestor with a transform
	 * (the section's entrance animation leaves one), which pushed it far below the clicked name.
	 */
	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return { destroy: () => node.remove() };
	}

	function close(e?: Event) {
		if (!tip) return;
		if (e && e.type === 'click' && bubble?.contains(e.target as Node)) return;
		if (e && e.type === 'click' && (e.target as HTMLElement).closest?.(openers)) return;
		tip = null;
	}

	/** Keyboard: focus moving on to anything but the open tip's own name closes it. */
	function blurClose(e: FocusEvent) {
		if (!tip) return;
		const el = e.target as HTMLElement;
		if (bubble?.contains(el) || el.getAttribute?.('aria-expanded') === 'true') return;
		tip = null;
	}
</script>

<svelte:window onclick={close} onfocusin={blurClose} onscroll={() => close()} onresize={() => close()} onkeydown={(e) => e.key === 'Escape' && close()} />

{#if tip}
	<div class="tip" class:above={tip.above} class:loose={tip.loose} id="placement-tip" role="tooltip" use:portal bind:this={bubble} style="left: {tip.x}px; top: {tip.y}px; --ax: {tip.ax}px">
		<b>{tip.title}</b>
		{#if tip.kicker}<small class="kicker">{tip.kicker}</small>{/if}
		{#if tip.text}<p>{tip.text}</p>{/if}
		{#each tip.subs ?? [] as sub, i}
			<!-- No line over a part that comes straight under the title. -->
			<b class="sub" class:lead={i === 0 && !tip.text}>{sub.title}</b>
			<p>{sub.text}</p>
		{/each}
		{#if tip.note}<p class="note">{tip.note}</p>{/if}
	</div>
{/if}

<style>
	.tip { position: fixed; z-index: 40; width: min(18rem, calc(100vw - 2rem)); padding: 0.75rem 0.875rem 0.8125rem; background: var(--panel); color: var(--ink); border: 1px solid color-mix(in srgb, var(--metal) 55%, var(--line)); border-radius: 0.75rem; box-shadow: 0 1rem 2.5rem color-mix(in srgb, var(--bg) 85%, transparent), 0 0 1.25rem color-mix(in srgb, var(--metal) 14%, transparent); animation: tip-in 0.18s cubic-bezier(0.22, 1, 0.36, 1) both; }
	/* Phones (under tip.ts's PHONE): the full width, less the margins. */
	@media (max-width: 479.98px) { .tip { width: calc(100vw - 2rem); } }
	.tip.above { transform: translateY(-100%); animation-name: tip-in-above; }
	.tip::before { content: ''; position: absolute; left: var(--ax, 1.25rem); width: 0.75rem; height: 0.75rem; background: var(--panel); border: 1px solid color-mix(in srgb, var(--metal) 55%, var(--line)); transform: rotate(45deg); }
	.tip:not(.above)::before { top: -0.4375rem; border-right: 0; border-bottom: 0; }
	.tip.above::before { bottom: -0.4375rem; border-left: 0; border-top: 0; }
	.tip.loose::before { display: none; }
	.tip b { display: block; font: 400 1.125rem/1.2 var(--serif); color: var(--metal); margin-bottom: 0.25rem; }
	.tip p { margin: 0; font-size: 0.8125rem; line-height: 1.45; color: var(--dim); }
	.tip .kicker { display: block; font: 500 0.6875rem/1.3 var(--mono); color: var(--faint); margin: -0.125rem 0 0.375rem; }
	.tip b.sub { font-size: 1rem; margin: 0.625rem 0 0.25rem; padding-top: 0.625rem; border-top: 1px solid var(--line); }
	.tip b.sub.lead { margin-top: 0.25rem; padding-top: 0; border-top: 0; }
	.tip .note { margin-top: 0.5rem; font-size: 0.75rem; color: var(--faint); }
	@keyframes tip-in { from { opacity: 0; transform: translateY(-0.25rem) scale(0.97); } to { opacity: 1; transform: none; } }
	@keyframes tip-in-above { from { opacity: 0; transform: translateY(calc(-100% + 0.25rem)) scale(0.97); } to { opacity: 1; transform: translateY(-100%); } }
</style>

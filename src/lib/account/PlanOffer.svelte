<script lang="ts">
	import { onMount } from 'svelte';
	import { track } from '$lib/analytics';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { termsPath } from '$lib/content/siteTerms';
	import type { PlanWhere } from './plan';
	import { account } from './store.svelte';

	/**
	 * The monthly plan, offered: what it gives, the price and "Get the plan". Signed out, the button opens the sign-in
	 * sheet first and goes on to Checkout once signed in. `reason` is what sent the visitor here: a reading that needs
	 * the plan, or the day's readings used up.
	 */
	let { where, reason = null }: { where: PlanWhere; reason?: 'plan' | 'limit' | null } = $props();
	const m = $derived(i18n.m.account.plan);
	let busy = $state(false);
	let problem = $state<'unavailable' | 'failed' | null>(null);

	onMount(() => track('plan_offer', { where }));

	async function checkout() {
		if (busy) return;
		busy = true;
		problem = null;
		const r = await account.checkout(where);
		// Redirected: the page is going away, so the button stays busy. has_plan: the plan is read again, the page shows it.
		if (r === 'unavailable' || r === 'failed') problem = r;
		if (r !== 'redirected') busy = false;
	}
	function get() {
		if (account.status === 'in') void checkout();
		else account.openSignIn('plan', () => void checkout(), null, { kind: 'checkout', where });
	}
</script>

<section class="offer" aria-labelledby="plan-offer-title">
	{#if reason}<p class="why">{reason === 'limit' ? m.reasonLimit : m.reasonPlan}</p>{/if}
	<h3 id="plan-offer-title">{m.title}</h3>
	<p class="price">{m.price}</p>
	<ul>
		<li>{m.line1}</li>
		<li>{m.line2}</li>
		<li>{m.line3}</li>
	</ul>
	<button type="button" class="solid" aria-busy={busy} onclick={get}>{m.get}</button>
	{#if problem}<p class="problem" role="alert">{problem === 'unavailable' ? m.unavailable : m.failed}</p>{/if}
	<p class="fine">{m.fine} <a href={termsPath(i18n.locale)} target="_blank" rel="noopener">{m.terms}</a></p>
</section>

<style>
	.offer { margin: 1.5rem 0; padding: 1.25rem; border: 1px solid color-mix(in srgb, var(--metal) 45%, transparent); border-radius: 0.375rem; background: color-mix(in srgb, var(--metal) 8%, transparent); }
	.why { margin: 0 0 1rem; font-size: 0.875rem; color: var(--dim); }
	/* CJK headings keep whole words together; other scripts balance their lines. */
	h3 { margin: 0; font: 400 1.5rem var(--serif); text-wrap: balance; word-break: keep-all; line-break: strict; }
	.price { margin: 0.25rem 0 1rem; font: 600 1rem var(--sans); color: var(--metal); }
	ul { margin: 0 0 1.25rem; padding: 0; list-style: none; display: grid; gap: 0.5rem; font-size: 0.9375rem; }
	li { padding-left: 1.125rem; position: relative; }
	li::before { content: ''; position: absolute; left: 0.125rem; top: 0.55em; width: 0.375rem; height: 0.375rem; border-radius: 50%; background: var(--metal); }
	.solid { width: 100%; padding: 0.75rem; min-height: 2.75rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
	[aria-busy='true'] { opacity: 0.65; cursor: progress; }
	.problem { margin: 0.75rem 0 0; font-size: 0.8125rem; color: var(--hard); }
	/* --dim, not --faint: the small print stays above 4.5:1 on the card in both themes. */
	.fine { margin: 1rem 0 0; font-size: 0.75rem; line-height: 1.4; color: var(--dim); }
	.fine a { position: relative; color: var(--dim); text-decoration: underline dotted; text-underline-offset: 0.1875rem; }
	.fine a:hover { color: var(--metal); }
	@media (pointer: coarse) {
		.solid { min-height: 3rem; }
		/* A 44px target that does not stretch the lines: the hit area is a pseudo-element around the link. */
		.fine a::after { content: ''; position: absolute; inset: -0.875rem -0.5rem; }
	}
</style>

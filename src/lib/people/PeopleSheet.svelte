<script lang="ts">
	import { flushSync, tick, untrack } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { planDate } from '$lib/account/plan';
	import { account } from '$lib/account/store.svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { lockScroll } from '$lib/ui/scrollLock';
	import { mayFocusOnOpen, returnFocus } from '$lib/ui/sheetFocus';
	import type { Person } from './people';
	import PeopleList from './PeopleList.svelte';
	import { people } from './store.svelte';

	/**
	 * The People sheet: from the bottom on a phone, a panel on the right on a computer. Layout B opens it from the
	 * header; every layout opens it from Edit. Tapping a person opens their chart; "New chart" an empty form.
	 * Over the list: who is signed in and Sign out, or (signed out, people in this browser) Sign in to keep them. Signed
	 * in, "Delete account" at the bottom.
	 */
	let { onopen, onnew, signsOf }: {
		onopen: (p: Person) => void;
		onnew: () => void;
		/** The three signs to show per person instead of the stored Western ones (the Vedic page's). */
		signsOf?: (p: Person) => Person['signs'] | null;
	} = $props();
	const m = $derived(i18n.m.people);
	const a = $derived(i18n.m.account);
	const pm = $derived(a.plan);
	let closeBtn = $state<HTMLButtonElement | null>(null);
	let sheetEl = $state<HTMLElement | null>(null);
	let deleteBtn = $state<HTMLButtonElement | null>(null);
	let cancelBtn = $state<HTMLButtonElement | null>(null);
	/** Delete account: the inline question, the request on its way, or a request that failed. */
	let deleting = $state<'ask' | 'busy' | 'failed' | null>(null);
	/** Sign out: on its way, or not confirmed by the server (still signed in, with the message). */
	let signingOut = $state<'busy' | 'failed' | null>(null);
	const isOpen = $derived(people.sheet.open);
	/** Counts openings: a focus meant for one opening never lands in a later one. */
	let openings = 0;
	// Opening: focus moves into the sheet once (not again on Edit / Done, nor on anything else that changes while it
	// is open, and never over a field the visitor is in), the page behind stops scrolling, and on closing focus goes
	// back to what opened it (the People button, or Edit by the chips). When that is gone (signing out or deleting the
	// account swapped the header's My people for Sign in), to the header's account button.
	$effect(() => {
		if (!isOpen) return;
		return untrack(() => {
			const opener = document.activeElement as HTMLElement | null;
			const opening = ++openings;
			const release = lockScroll();
			deleting = null;
			signingOut = null;
			// After this update: the close button is bound only once the sheet's own effects have run, after this one.
			void tick().then(() => {
				if (opening === openings && people.sheet.open && mayFocusOnOpen(sheetEl, document.activeElement)) closeBtn?.focus();
			});
			return () => {
				release();
				returnFocus(opener, sheetEl, document);
			};
		});
	});
	// With the keyboard open (Rename), the sheet sits on it and is only as tall as what's visible: fixed to the bottom
	// of the screen, the keyboard would cover it.
	$effect(() => {
		const vv = window.visualViewport;
		const el = sheetEl;
		if (!isOpen || !vv || !el) return;
		const fit = () => {
			el.style.setProperty('--kb', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
			el.style.setProperty('--vvh', `${vv.height}px`);
		};
		fit();
		vv.addEventListener('resize', fit);
		vv.addEventListener('scroll', fit);
		return () => {
			vv.removeEventListener('resize', fit);
			vv.removeEventListener('scroll', fit);
		};
	});
	/** Tab stays inside the open sheet (it is modal), also from the sheet itself (focused by a click on its text). */
	function trap(e: KeyboardEvent) {
		if (e.key !== 'Tab' || !sheetEl) return;
		const all = [...sheetEl.querySelectorAll<HTMLElement>('button, input, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.hasAttribute('disabled'));
		if (!all.length) return;
		const first = all[0];
		const last = all[all.length - 1];
		if (document.activeElement === sheetEl) {
			e.preventDefault();
			(e.shiftKey ? last : first).focus();
		} else if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	}
	$effect(() => {
		// Signed out with nobody left ("Forget everyone", Sign out, Delete account): nothing to show. Signed in, the
		// sheet stays, empty, out of edit mode: it holds the account.
		if (!people.sheet.open || !people.ready || people.list.length > 0) return;
		if (account.status === 'out') people.closeSheet();
		else if (people.sheet.edit) people.sheet = { open: true, edit: false };
	});

	async function signOut() {
		if (signingOut === 'busy') return;
		signingOut = 'busy';
		const done = await account.signOut();
		// Not confirmed: still signed in (the session may still be good), so say so; Sign out stays for another try.
		signingOut = done ? null : 'failed';
		// Still open (people saved in this browser): Sign out is gone, focus stays in the sheet.
		if (done && people.sheet.open) closeBtn?.focus();
	}
	/** The plan line's button (Get the monthly plan, or Manage): on its way, or what stopped it. */
	let planBusy = $state(false);
	let planProblem = $state<'unavailable' | 'failed' | null>(null);
	async function planAction() {
		if (planBusy) return;
		planBusy = true;
		planProblem = null;
		const r = account.plan?.active ? await account.portal() : await account.checkout('account');
		// Redirected: the page is going away. has_plan: the plan is read again and the line changes.
		if (r === 'unavailable' || r === 'failed') planProblem = r;
		if (r !== 'redirected') planBusy = false;
	}
	/** The question replaces the link; focus goes to Cancel, the safe answer. */
	function askDelete() {
		flushSync(() => (deleting = 'ask'));
		cancelBtn?.focus();
	}
	/** The question goes away and the link comes back, with focus on it (not on the page behind the sheet). */
	function backToLink(next: 'failed' | null) {
		flushSync(() => (deleting = next));
		deleteBtn?.focus();
	}
	/** Cancel. Inert while the request is on its way: it can't be called back, so it must not look cancelled. */
	function keepAccount() {
		if (deleting !== 'busy') backToLink(null);
	}
	async function deleteAccount() {
		if (deleting === 'busy') return;
		deleting = 'busy';
		const r = await account.deleteAccount();
		// Done: signed out, and the sheet closes with nobody left. A session too old to delete with: sign in again
		// (the sign-in sheet opens over this one and says why, and gives focus back to Delete account), then Delete
		// account again. Failed: the link again, with the message under it.
		if (r === 'sign-in-again') {
			backToLink(null);
			account.openSignIn('people', undefined, 'again');
		} else if (r === 'failed') backToLink('failed');
		else deleting = null;
	}
</script>

<!-- Escape with the sign-in sheet over this one is that sheet's. -->
<svelte:window onkeydown={(e) => e.key === 'Escape' && !e.isComposing && people.sheet.open && !account.sheet.open && people.closeSheet()} />

{#if people.sheet.open}
	<div class="scrim" transition:fade={{ duration: 180 }} onclick={() => people.closeSheet()} aria-hidden="true"></div>
	<div class="sheet" bind:this={sheetEl} role="dialog" aria-modal="true" aria-labelledby="people-title" tabindex="-1" onkeydown={trap} transition:fly={{ y: 40, duration: 240 }}>
		<div class="grab" aria-hidden="true"></div>
		<div class="head">
			<h2 id="people-title">{m.title}</h2>
			{#if people.list.length > 0}
				<button type="button" class="link" onclick={() => (people.sheet = { open: true, edit: !people.sheet.edit })}>{people.sheet.edit ? m.done : m.edit}</button>
			{/if}
			<button type="button" class="x" bind:this={closeBtn} onclick={() => people.closeSheet()} aria-label={m.close}>×</button>
		</div>
		<div class="body">
			{#if account.status === 'in'}
				<p class="acct">
					{#if account.email}<span class="who">{a.signedInAs(account.email)}</span>{/if}
					<button type="button" class="link" aria-busy={signingOut === 'busy'} onclick={signOut}>{a.signOut}</button>
				</p>
				{#if signingOut === 'failed'}<p class="unread" role="alert">{a.signOutFailed}</p>{/if}
				{#if account.plan}
					<div class="plan">
						<span class="what">{account.plan.active ? (account.plan.renews ? pm.renews : pm.ends)(planDate(account.plan.until, i18n.locale)) : pm.free}</span>
						<button type="button" aria-busy={planBusy} onclick={planAction}>{account.plan.active ? pm.manage : pm.getMonthly}</button>
					</div>
					{#if planProblem}<p class="unread" role="alert">{planProblem === 'unavailable' ? pm.unavailable : pm.failed}</p>{/if}
				{/if}
			{:else if account.status === 'out' && people.list.length > 0}
				<div class="keep">
					<p>{a.keepBanner}</p>
					<button type="button" aria-haspopup="dialog" onclick={() => account.openSignIn('people')}>{a.signIn}</button>
				</div>
			{/if}
			{#if people.listFailed}<p class="unread" role="alert">{a.listFailed}</p>{/if}
			{#if account.status === 'in' && people.loaded && people.list.length === 0}
				<!-- Signed in with nobody yet: a line where the list would be, between its rules. -->
				<p class="empty">{a.empty}</p>
			{:else}
				<PeopleList edit={people.sheet.edit} {signsOf} onopen={(p) => { people.closeSheet(); onopen(p); }} />
			{/if}
			{#if !people.sheet.edit}
				<button type="button" class="new" onclick={() => { people.closeSheet(); onnew(); }}>+ {m.newChart}</button>
				{#if account.status === 'in'}
					{#if deleting === 'ask' || deleting === 'busy'}
						<div class="confirm" role="group" aria-label={a.deleteAccount} aria-describedby="delete-ask">
							<p id="delete-ask">{a.deleteAsk}</p>
							<div class="two">
								<button type="button" bind:this={cancelBtn} disabled={deleting === 'busy'} onclick={keepAccount}>{m.cancel}</button>
								<button type="button" class="del" aria-busy={deleting === 'busy'} onclick={deleteAccount}>{a.deleteConfirm}</button>
							</div>
						</div>
					{:else}
						<button type="button" class="quiet" bind:this={deleteBtn} onclick={askDelete}>{a.deleteAccount}</button>
					{/if}
					{#if deleting === 'failed'}<p class="failed" role="alert">{a.errors.network}</p>{/if}
				{/if}
			{/if}
		</div>
	</div>
{/if}

<style>
	.scrim { position: fixed; inset: 0; z-index: 60; background: color-mix(in srgb, var(--bg) 40%, #000 35%); opacity: 0.6; }
	.sheet { position: fixed; z-index: 61; right: 0; bottom: var(--kb, 0px); left: 0; max-height: calc(var(--vvh, 100svh) * 0.85); display: flex; flex-direction: column; background: var(--panel); border-top: 1px solid var(--metal2); border-radius: 1.125rem 1.125rem 0 0; box-shadow: 0 -1rem 3rem rgba(0, 0, 0, 0.3); padding: 0.5rem max(1.125rem, env(safe-area-inset-right, 0px)) max(1.125rem, env(safe-area-inset-bottom, 0px)) max(1.125rem, env(safe-area-inset-left, 0px)); }
	.grab { width: 2.5rem; height: 0.25rem; border-radius: 0.125rem; background: var(--line); margin: 0 auto 0.5rem; }
	.head { display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem; }
	h2 { flex: 1; margin: 0; font: 400 1.625rem var(--serif); }
	.link { background: none; border: 0; padding: 0; color: var(--metal); font: 500 0.875rem var(--sans); }
	.link:hover { transform: none; text-decoration: underline; }
	.x { background: none; border: 0; padding: 0 0.25rem; color: var(--dim); font: 300 1.75rem/1 var(--sans); }
	.x:hover { color: var(--ink); transform: none; }
	.body { overflow-y: auto; min-height: 0; }
	.empty { margin: 0; padding: 1.25rem 0.25rem; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); font-size: 0.875rem; color: var(--dim); text-align: center; }
	.new { width: 100%; margin-top: 0.875rem; padding: 0.75rem; background: none; border: 1px solid var(--line); color: var(--ink); }
	.new:hover { border-color: var(--metal); }
	/* Signed in: the address and Sign out on one line; a long address gives way, Sign out stays whole. */
	.acct { display: flex; align-items: center; gap: 1rem; margin: 0 0 0.75rem; font-size: 0.8125rem; color: var(--dim); }
	.who { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.acct .link { flex: none; margin-left: auto; }
	/* The plan: what the account has, and the button that gets or manages it. */
	.plan { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; margin: 0 0 1rem; padding: 0.75rem 0.875rem; border: 1px solid var(--line); border-radius: 0.375rem; }
	.plan .what { flex: 1 1 10rem; min-width: 0; font-size: 0.875rem; }
	.plan button { flex: none; min-height: 2.75rem; padding: 0.5rem 1rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
	/* Signed out with people in this browser: why to sign in, and the button. */
	.keep { display: flex; flex-wrap: wrap; align-items: center; gap: 0.625rem 1rem; margin: 0 0 1rem; padding: 0.75rem 0.875rem; border: 1px solid color-mix(in srgb, var(--metal) 45%, transparent); border-radius: 0.375rem; background: color-mix(in srgb, var(--metal) 8%, transparent); }
	.keep p { flex: 1 1 12rem; margin: 0; font-size: 0.875rem; }
	.keep button { flex: none; padding: 0.5rem 1rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
	/* Delete account: quiet, apart from New chart; asking first, in red. */
	.quiet { display: block; margin: 1.5rem auto 0; background: none; border: 0; padding: 0; color: var(--dim); font: 500 0.8125rem var(--sans); text-decoration: underline dotted; text-underline-offset: 0.1875rem; }
	.quiet:hover { color: var(--hard); transform: none; }
	.confirm { margin-top: 1.5rem; padding: 0.75rem; border: 1px solid var(--hard); border-radius: 0.25rem; font-size: 0.875rem; }
	.confirm p { margin: 0; }
	.two { display: flex; justify-content: flex-end; gap: 1.25rem; margin-top: 0.5rem; }
	.two button { background: none; border: 0; padding: 0; color: var(--dim); font: 500 0.8125rem var(--sans); text-decoration: underline dotted; text-underline-offset: 0.1875rem; }
	.two button:hover { color: var(--metal); transform: none; }
	.two .del { color: var(--hard); font-weight: 600; }
	.two .del:hover { color: var(--hard); }
	.two button:disabled { opacity: 0.45; cursor: default; }
	[aria-busy='true'] { opacity: 0.65; cursor: progress; }
	.failed { margin: 0.75rem 0 0; font-size: 0.8125rem; color: var(--hard); text-align: center; }
	/* Over the list: the account's list couldn't be read, or Sign out didn't go through (closer to its line). */
	.unread { margin: 0 0 0.75rem; font-size: 0.8125rem; color: var(--hard); }
	.acct + .unread { margin-top: -0.375rem; }
	/* A computer: a panel on the right, full height. */
	@media (min-width: 53.8125em) and (pointer: fine) {
		.sheet { left: auto; top: 0; width: 26rem; max-height: none; border-top: 0; border-left: 1px solid var(--metal2); border-radius: 0; padding-top: 1.5rem; }
		.grab { display: none; }
	}
	@media (pointer: coarse) {
		.link, .x { min-height: 2.75rem; min-width: 2.75rem; }
		.new { min-height: 3rem; }
		.keep button, .quiet { min-height: 2.75rem; }
		.two button { min-height: 2.75rem; min-width: 2.75rem; }
	}
</style>

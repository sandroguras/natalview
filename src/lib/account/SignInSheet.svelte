<script lang="ts">
	import { flushSync, tick, untrack } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { privacyPath } from '$lib/content/sitePrivacy';
	import { termsPath } from '$lib/content/siteTerms';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { focusField } from '$lib/people/focusField';
	import { lockScroll } from '$lib/ui/scrollLock';
	import { mayFocusOnOpen, returnFocus } from '$lib/ui/sheetFocus';
	import { normalizeCode } from './input';
	import { account, type SignInError, type SignInWhy } from './store.svelte';

	/**
	 * Sign in: a 6-digit code by email, or Google when the server has it set up. The same frame as the People sheet
	 * (from the bottom on a phone, a panel on the right on a computer), one layer above it: Sign in in My people opens
	 * this over the list, which is still there after.
	 */
	const m = $derived(i18n.m.account);
	const isOpen = $derived(account.sheet.open);
	/** Only Russian and Ukrainian have their own privacy and terms pages; every other language reads the English ones. */
	const privacyHref = $derived(privacyPath(i18n.locale));
	/** Signing in means agreeing to the terms (they say so), so they sit beside the privacy page. */
	const termsHref = $derived(termsPath(i18n.locale));
	/** Seconds before "Send a new code" is offered. */
	const RESEND_AFTER = 30;

	/**
	 * What the sheet shows, held while it slides away: a good code resets the store at once, and the closing sheet
	 * flipped back to the email step on its way out.
	 */
	let view = $state<{ step: 'email' | 'code'; email: string; why: SignInWhy | null; error: SignInError | null }>({ step: 'email', email: '', why: null, error: null });
	$effect.pre(() => {
		if (account.sheet.open) view = { step: account.sheet.step, email: account.sheet.email, why: account.why, error: account.sheet.error };
	});

	let email = $state('');
	let code = $state('');
	/** A request is on its way: a second tap or Enter waits for it (the fields stay enabled, so focus stays put). */
	let busy = $state(false);
	/** Which button the error answers: under the field for the code steps, beside Google for Google. */
	let errorAt = $state<'field' | 'google'>('field');
	let sentAt = $state(0);
	let now = $state(0);
	const left = $derived(Math.max(0, RESEND_AFTER - Math.floor((now - sentAt) / 1000)));

	let sheetEl = $state<HTMLElement | null>(null);
	let emailInput = $state<HTMLInputElement | null>(null);
	let codeInput = $state<HTMLInputElement | null>(null);

	/** Counts openings: a focus meant for one opening never lands in a later one. */
	let openings = 0;
	// Opening: fresh fields, the page behind stops scrolling, and focus moves in, once. On closing, focus goes back to
	// what opened the sheet; when that is gone (signing in swapped it), to the sheet still open below, else to the
	// header's account button. Only opening and closing count: the fields that come and go with the steps, or anything
	// else that changes while the sheet is open, must not run this again.
	$effect(() => {
		if (!isOpen) return;
		return untrack(() => {
			const opener = document.activeElement as HTMLElement | null;
			const opening = ++openings;
			const release = lockScroll();
			// A fresh sign-in before a delete is for the same account: its address is already filled in.
			email = account.why === 'again' ? (account.email ?? '') : '';
			code = '';
			busy = false;
			errorAt = 'field';
			// A computer goes straight to the email field. A phone gets the sheet itself (screen readers read its title):
			// the keyboard would cover Google and the fine print, and iOS opens it only for a focus the tap itself made.
			// Not the close button: typing before tapping the field went to it, and Enter then closed the sheet.
			// After this update: the sheet's fields are bound only once its own effects have run, after this one. And
			// never over a field the visitor is in already.
			void tick().then(() => {
				if (opening !== openings || !account.sheet.open || !mayFocusOnOpen(sheetEl, document.activeElement)) return;
				if (matchMedia('(pointer: fine)').matches) emailInput?.focus();
				else sheetEl?.focus();
			});
			return () => {
				release();
				// This sheet is still in the page while it slides away (and still bound): returnFocus skips it.
				returnFocus(opener, sheetEl, document);
			};
		});
	});
	// With the keyboard open, the sheet sits on it and is only as tall as what's visible: fixed to the bottom of the
	// screen, the keyboard would cover the field and the button.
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
	// The countdown to "Send a new code", while the code step is on screen.
	$effect(() => {
		if (!isOpen || view.step !== 'code') return;
		now = Date.now();
		const t = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(t);
	});

	/**
	 * Tab stays inside the open sheet (it is modal), also from the sheet itself (focused by a click on its text); the
	 * privacy and terms links are part of the round.
	 */
	function trap(e: KeyboardEvent) {
		if (e.key !== 'Tab' || !sheetEl) return;
		const all = [...sheetEl.querySelectorAll<HTMLElement>('button, input, a[href], [tabindex]:not([tabindex="-1"])')].filter((x) => !x.hasAttribute('disabled'));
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
	/** Escape closes this sheet only: it stops here, so My people below stays open. */
	function keydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && !e.isComposing) {
			e.stopPropagation();
			account.closeSignIn();
		} else trap(e);
	}
	/** Enter sends the step; Enter that confirms a Japanese or Chinese conversion (IME) does not. */
	function enter(e: KeyboardEvent, go: () => void) {
		if (e.isComposing || e.keyCode === 229) return;
		if (e.key === 'Enter') {
			e.preventDefault();
			go();
		}
	}

	async function sendCode() {
		if (busy) return;
		busy = true;
		errorAt = 'field';
		const ok = await account.sendCode(email);
		busy = false;
		if (!account.sheet.open) return;
		if (!ok) return emailInput?.focus();
		code = '';
		sentAt = now = Date.now();
		// The code field takes the email field's place in this same task, so a keyboard that is up (Enter on the
		// email) stays up and moves to it. After a tap on the button iOS has let the keyboard go: the field waits.
		flushSync();
		focusField(codeInput);
	}
	async function resend() {
		if (busy) return;
		busy = true;
		errorAt = 'field';
		const ok = await account.sendCode(view.email, true);
		busy = false;
		if (!ok || !account.sheet.open) return;
		code = '';
		sentAt = now = Date.now();
		codeInput?.focus();
	}
	async function verify() {
		// Before all six digits Enter does nothing (the field is still being filled), and Sign in goes to the field.
		if (busy || code.length !== 6) return codeInput?.focus();
		busy = true;
		errorAt = 'field';
		const ok = await account.verify(code);
		busy = false;
		if (ok || !account.sheet.open) return;
		// A code that can't work any more is cleared for the next one; on a lost connection it stays, to send again.
		if (account.sheet.error !== 'network' && account.sheet.error !== 'unavailable') code = '';
		codeInput?.focus();
	}
	/** Typed, pasted or filled in from the mail: the field keeps the digits only, and six of them send it. */
	function onCode(e: Event & { currentTarget: HTMLInputElement }) {
		// Mid-conversion (IME) the field is left alone; the conversion's end comes back here with the result.
		if ('isComposing' in e && e.isComposing) return;
		const digits = normalizeCode(e.currentTarget.value);
		code = digits;
		if (e.currentTarget.value !== digits) e.currentTarget.value = digits;
		if (digits.length === 6) void verify();
	}
	/** Back to the email step with the address as typed. Called inside the tap, so iOS opens the keyboard. */
	function otherEmail() {
		account.sheet.step = 'email';
		account.sheet.error = null;
		flushSync();
		focusField(emailInput);
	}
	async function google() {
		if (busy) return;
		busy = true;
		errorAt = 'google';
		await account.google();
		busy = false;
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && !e.isComposing && account.sheet.open && account.closeSignIn()} />

{#if account.sheet.open}
	<div class="scrim" transition:fade={{ duration: 180 }} onclick={() => account.closeSignIn()} aria-hidden="true"></div>
	<div class="sheet" bind:this={sheetEl} role="dialog" aria-modal="true" aria-labelledby="signin-title" aria-describedby="signin-lede" tabindex="-1" onkeydown={keydown} transition:fly={{ y: 40, duration: 240 }}>
		<div class="grab" aria-hidden="true"></div>
		<div class="head">
			<h2 id="signin-title">{view.step === 'code' ? m.codeTitle : m.title}</h2>
			<button type="button" class="x" onclick={() => account.closeSignIn()} aria-label={i18n.m.people.close}>×</button>
		</div>
		<div class="body">
			{#if view.step === 'email'}
				<p class="lede" id="signin-lede">{view.why === 'save' ? m.saveNeedsAccount : view.why === 'again' ? m.deleteAgain : view.why === 'read' ? m.readNeedsAccount : view.why === 'read_plan' ? m.readPlanNeedsAccount : view.why === 'text' ? m.textNeedsAccount : m.lede}</p>
				<label class="label" for="signin-email">{m.email}</label>
				<!-- A real email field: the phone offers the visitor's own address, which is the point here. -->
				<input id="signin-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" enterkeyhint="send" bind:this={emailInput} bind:value={email} onkeydown={(e) => enter(e, sendCode)} aria-invalid={view.error === 'email'} aria-describedby={view.error && errorAt === 'field' ? 'signin-error' : undefined} />
				{#if view.error && errorAt === 'field'}<p class="error" id="signin-error" role="alert">{m.errors[view.error]}</p>{/if}
				<button type="button" class="solid" aria-busy={busy} onclick={sendCode}>{m.sendCode}</button>
				{#if account.googleAvailable}
					<p class="or"><span>{m.or}</span></p>
					<button type="button" class="google" aria-busy={busy} onclick={google}>
						<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" /></svg>
						{m.google}
					</button>
					{#if view.error && errorAt === 'google'}<p class="error" role="alert">{m.errors[view.error]}</p>{/if}
				{/if}
				<!-- A new tab: following a link must not lose the chart on this page or the sign-in under way. -->
				<p class="fine">{m.fine} <span class="links"><a href={privacyHref} target="_blank" rel="noopener">{m.privacy}</a> <a href={termsHref} target="_blank" rel="noopener">{m.plan.terms}</a></span></p>
			{:else}
				<p class="lede" id="signin-lede">{m.codeSent(view.email)}</p>
				<label class="label" for="signin-code">{m.code}</label>
				<input id="signin-code" class="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" enterkeyhint="go" spellcheck="false" bind:this={codeInput} value={code} oninput={onCode} oncompositionend={onCode} onkeydown={(e) => enter(e, verify)} aria-invalid={view.error === 'code' || view.error === 'expired'} aria-describedby={view.error ? 'signin-error' : undefined} />
				{#if view.error}<p class="error" id="signin-error" role="alert">{m.errors[view.error]}</p>{/if}
				<button type="button" class="solid" aria-busy={busy} onclick={verify}>{m.verify}</button>
				<div class="again">
					{#if left > 0}
						<span class="wait">{m.resendIn(left)}</span>
					{:else}
						<button type="button" class="link" onclick={resend}>{m.resend}</button>
					{/if}
					<button type="button" class="link" onclick={otherEmail}>{m.otherEmail}</button>
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	/* One layer above the People sheet (60 and 61), which can stay open under this one. */
	.scrim { position: fixed; inset: 0; z-index: 62; background: color-mix(in srgb, var(--bg) 40%, #000 35%); opacity: 0.6; }
	/* Focused itself on a phone when it opens (see above): no ring around the whole sheet. */
	.sheet:focus { outline: none; }
	.sheet { position: fixed; z-index: 63; right: 0; bottom: var(--kb, 0px); left: 0; max-height: calc(var(--vvh, 100svh) * 0.85); display: flex; flex-direction: column; background: var(--panel); border-top: 1px solid var(--metal2); border-radius: 1.125rem 1.125rem 0 0; box-shadow: 0 -1rem 3rem rgba(0, 0, 0, 0.3); padding: 0.5rem max(1.125rem, env(safe-area-inset-right, 0px)) max(1.125rem, env(safe-area-inset-bottom, 0px)) max(1.125rem, env(safe-area-inset-left, 0px)); }
	.grab { width: 2.5rem; height: 0.25rem; border-radius: 0.125rem; background: var(--line); margin: 0 auto 0.5rem; }
	.head { display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem; }
	h2 { flex: 1; margin: 0; font: 400 1.625rem var(--serif); }
	.x { background: none; border: 0; padding: 0 0.25rem; color: var(--dim); font: 300 1.75rem/1 var(--sans); }
	.x:hover { color: var(--ink); transform: none; }
	.body { overflow-y: auto; min-height: 0; }
	.lede { margin: 0 0 1.25rem; color: var(--dim); overflow-wrap: anywhere; }
	.label { display: block; font: 600 0.6875rem var(--sans); letter-spacing: 0.1em; text-transform: uppercase; color: var(--dim); margin-bottom: 0.25rem; }
	/* 16px text at least: iOS zooms the page into a smaller field on focus. */
	input { width: 100%; padding: 0.5rem 0; border: 0; border-bottom: 1px solid var(--metal2); border-radius: 0; caret-color: var(--metal); background: none; color: var(--ink); font: 400 1rem var(--sans); outline: none; }
	/* Focused: a clear gold line (2px, the same height, so nothing moves). */
	input:focus { border-bottom-color: var(--metal); box-shadow: 0 1px 0 var(--metal); }
	.code { font: 500 1.375rem var(--mono); letter-spacing: 0.3em; }
	.error { margin: 0.5rem 0 0; font-size: 0.8125rem; color: var(--hard); }
	.solid { width: 100%; margin-top: 1rem; padding: 0.75rem; background: var(--metal); border: 1px solid var(--metal); color: var(--btn-ink); }
	.or { display: flex; align-items: center; gap: 0.75rem; margin: 1rem 0; font-size: 0.75rem; color: var(--faint); }
	.or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--line); }
	.google { width: 100%; padding: 0.75rem; display: flex; align-items: center; justify-content: center; gap: 0.625rem; background: transparent; border: 1px solid var(--line); color: var(--ink); }
	.google:hover { border-color: var(--metal); }
	.google svg { width: 1.125rem; height: 1.125rem; flex: none; }
	[aria-busy='true'] { opacity: 0.65; cursor: progress; }
	.fine { margin: 1.25rem 0 0; font-size: 0.75rem; color: var(--faint); }
	.fine a { color: var(--dim); text-decoration: underline dotted; text-underline-offset: 0.1875rem; }
	.fine a + a { margin-left: 0.75rem; }
	.fine a:hover { color: var(--metal); }
	.again { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1.25rem; margin-top: 1rem; }
	.wait { font-size: 0.8125rem; color: var(--faint); font-variant-numeric: tabular-nums; }
	.link { background: none; border: 0; padding: 0; color: var(--metal); font: 500 0.875rem var(--sans); }
	.link:hover { transform: none; text-decoration: underline; }
	/* A computer: a panel on the right, full height (the People sheet's frame). */
	@media (min-width: 53.8125em) and (pointer: fine) {
		.sheet { left: auto; top: 0; width: 26rem; max-height: none; border-top: 0; border-left: 1px solid var(--metal2); border-radius: 0; padding-top: 1.5rem; }
		.grab { display: none; }
	}
	@media (pointer: coarse) {
		.x, .link { min-height: 2.75rem; min-width: 2.75rem; }
		input { min-height: 2.75rem; }
		.solid, .google { min-height: 3rem; }
		/* The countdown sits where "Send a new code" comes, at its height, so nothing moves when it does. */
		.wait { display: inline-flex; align-items: center; min-height: 2.75rem; }
		/* The links after the fine print get a row of their own, 44 px tall, with room between them: padding on an inline
		   link would stick out below the sheet's scrolling box and make it scroll. */
		.fine .links { display: flex; flex-wrap: wrap; gap: 0 1rem; }
		.fine a { display: flex; align-items: center; justify-content: center; min-height: 2.75rem; min-width: 2.75rem; }
		.fine a + a { margin-left: 0; }
	}
</style>

<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Person } from './people';
	import PeopleList from './PeopleList.svelte';
	import { people } from './store.svelte';

	/**
	 * The People sheet: from the bottom on a phone, a panel on the right on a computer. Layout B opens it from the
	 * header; every layout opens it from Edit. Tapping a person opens their chart; "New chart" an empty form.
	 */
	let { onopen, onnew, signsOf }: {
		onopen: (p: Person) => void;
		onnew: () => void;
		/** The three signs to show per person instead of the stored Western ones (the Vedic page's). */
		signsOf?: (p: Person) => Person['signs'] | null;
	} = $props();
	const m = $derived(i18n.m.people);
	let closeBtn = $state<HTMLButtonElement | null>(null);
	let sheetEl = $state<HTMLElement | null>(null);
	const isOpen = $derived(people.sheet.open);
	// Opening: focus moves into the sheet once (not again on Edit / Done), the page behind stops scrolling, and on
	// closing focus goes back to what opened it (the People button, or Edit by the chips).
	$effect(() => {
		if (!isOpen) return;
		const opener = document.activeElement as HTMLElement | null;
		const root = document.documentElement;
		const overflow = root.style.overflow;
		root.style.overflow = 'hidden';
		closeBtn?.focus();
		return () => {
			root.style.overflow = overflow;
			if (opener?.isConnected) opener.focus();
		};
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
	/** Tab stays inside the open sheet (it is modal). */
	function trap(e: KeyboardEvent) {
		if (e.key !== 'Tab' || !sheetEl) return;
		const all = [...sheetEl.querySelectorAll<HTMLElement>('button, input, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.hasAttribute('disabled'));
		if (!all.length) return;
		const first = all[0];
		const last = all[all.length - 1];
		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	}
	$effect(() => {
		// Nobody left after "Forget everyone": nothing to show.
		if (people.sheet.open && people.ready && people.list.length === 0) people.closeSheet();
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && people.sheet.open && people.closeSheet()} />

{#if people.sheet.open}
	<div class="scrim" transition:fade={{ duration: 180 }} onclick={() => people.closeSheet()} aria-hidden="true"></div>
	<div class="sheet" bind:this={sheetEl} role="dialog" aria-modal="true" aria-labelledby="people-title" tabindex="-1" onkeydown={trap} transition:fly={{ y: 40, duration: 240 }}>
		<div class="grab" aria-hidden="true"></div>
		<div class="head">
			<h2 id="people-title">{m.title}</h2>
			<button type="button" class="link" onclick={() => (people.sheet = { open: true, edit: !people.sheet.edit })}>{people.sheet.edit ? m.done : m.edit}</button>
			<button type="button" class="x" bind:this={closeBtn} onclick={() => people.closeSheet()} aria-label={m.close}>×</button>
		</div>
		<div class="body">
			<PeopleList edit={people.sheet.edit} {signsOf} onopen={(p) => { people.closeSheet(); onopen(p); }} />
			{#if !people.sheet.edit}
				<button type="button" class="new" onclick={() => { people.closeSheet(); onnew(); }}>+ {m.newChart}</button>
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
	.new { width: 100%; margin-top: 0.875rem; padding: 0.75rem; background: none; border: 1px solid var(--line); color: var(--ink); }
	.new:hover { border-color: var(--metal); }
	/* A computer: a panel on the right, full height. */
	@media (min-width: 53.8125em) and (pointer: fine) {
		.sheet { left: auto; top: 0; width: 26rem; max-height: none; border-top: 0; border-left: 1px solid var(--metal2); border-radius: 0; padding-top: 1.5rem; }
		.grab { display: none; }
	}
	@media (pointer: coarse) {
		.link, .x { min-height: 2.75rem; min-width: 2.75rem; }
		.new { min-height: 3rem; }
	}
</style>

<script lang="ts">
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Pictures } from '$lib/share/prepared';
	import ShareDrawer from '$lib/share/ShareDrawer.svelte';
	import Drawer from '$lib/ui/Drawer.svelte';
	import IncognitoTick from '$lib/share/IncognitoTick.svelte';

	/**
	 * The Download and Share buttons and the menus they open, for a chart (ResultActions) and for a pair
	 * (PairActions). Each side brings its own content: the ids, the lines under the two downloads, what the
	 * downloads make and the Share drawer's pictures and link. Only one menu is open at a time.
	 */
	let {
		ids,
		place,
		save,
		open = $bindable(null),
		imageSub,
		textSub,
		textLabel,
		onimage,
		ontext,
		share,
		spaced = false,
		onexpand,
		onsettle
	}: {
		/** Prefix of the two drawers' ids, so the four on a page stay unique. */
		ids: string;
		save?: import('svelte').Snippet;
		place: 'top' | 'bottom';
		/** The open menu. */
		open?: 'download' | 'share' | null;
		/** The lines under "Picture" and "Text" in the Download menu. */
		imageSub: string;
		textSub: string;
		/** The Text download's name, where it is not the text for AI. */
		textLabel?: string;
		/**
		 * Makes and downloads the picture. Gets `close` to shut the menu at the right moment; a throw shows the
		 * picture error.
		 */
		onimage: (close: () => void) => Promise<void>;
		/** Downloads the text; the menu is already shut. */
		ontext: () => void;
		/** What the Share drawer shows. */
		share: {
			buildPictures: () => Promise<Pictures>;
			link: () => string;
			nativeTitle: string;
			privacy: string;
			warn?: boolean;
			event?: 'share_image' | 'share_pair';
			mode?: 'vedic' | 'map';
		};
		/** Room above the picture error. */
		spaced?: boolean;
		/** true just before a drawer opens, false once the last one has finished closing. */
		onexpand?: (open: boolean) => void;
		/** Called when a menu opens or switches to the other one. */
		onsettle?: () => void;
	} = $props();

	const msg = $derived(i18n.m);

	let imageBusy = $state(false);
	let imageError = $state('');
	const toggle = (m: 'download' | 'share') => {
		if (open === null) onexpand?.(true);
		// Both menus make a picture of the wheel: it must not be caught halfway through drawing.
		if (open !== m) onsettle?.();
		open = open === m ? null : m;
	};
	const close = () => (open = null);
	const closed = () => open === null && onexpand?.(false);

	async function downloadImage() {
		imageError = '';
		imageBusy = true;
		try {
			await onimage(close);
		} catch {
			imageError = msg.result.imageError;
		} finally {
			imageBusy = false;
		}
	}

	function download() {
		open = null;
		ontext();
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = null)} />

<div class="room">
	<div class="tools">
		{@render save?.()}
		<button
			class="menu-btn"
			class:on={open === 'download'}
			aria-expanded={open === 'download'}
			aria-controls="{ids}-download-{place}"
			onclick={() => toggle('download')}
			disabled={imageBusy}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" /></svg>
			{imageBusy ? msg.buttons.preparingImage : msg.buttons.download}
		</button>
		<button
			class="menu-btn"
			class:on={open === 'share'}
			aria-expanded={open === 'share'}
			aria-controls="{ids}-share-{place}"
			onclick={() => toggle('share')}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M7 10H4v11h16V10h-3" /></svg>
			{msg.buttons.share}
		</button>
	</div>
</div>
{#if open === 'download'}
	<Drawer id="{ids}-download-{place}" onclosed={closed}>
		<IncognitoTick />
		<div class="choices">
			<button onclick={downloadImage}><b>{msg.download.image}</b><span>{imageSub}</span></button>
			<button onclick={download}><b>{textLabel ?? msg.download.text}</b><span>{textSub}</span></button>
		</div>
	</Drawer>
{/if}
{#if open === 'share'}
	<ShareDrawer id="{ids}-share-{place}" {place} {...share} onclosed={closed} />
{/if}
{#if imageError}<p class="warn" class:spaced>{imageError}</p>{/if}

<style>
	.warn {
		color: var(--hard);
		font-size: 0.8125rem;
		margin: 0 0 0.625rem;
	}
	.warn.spaced {
		margin-top: 0.5rem;
	}
	.choices {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.25rem;
	}
	.choices b {
		font-weight: 600;
	}
	.choices span {
		font-size: 0.75rem;
		color: var(--dim);
	}
	@media (pointer: coarse) {
		.choices button {
			min-height: 2.75rem;
		}
	}
	/* The row measures the room it has itself, in the panel and under the chart data alike. */
	.room {
		container-type: inline-size;
		margin-top: 1rem;
	}
	/* 1fr, not minmax(0, 1fr): equal columns, but none narrower than its longest word. The --tool sizes
	   are shared with Save (SavePerson), so the three stay alike. */
	.tools {
		--tool-size: 0.8125rem;
		--tool-pad: 0.25rem;
		--tool-height: 3.5rem;
		--tool-flow: column;
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		padding: 0.75rem 0;
		border-block: 1px solid var(--line);
	}
	.tools:has(:global(.save)) {
		grid-template-columns: repeat(3, 1fr);
	}
	.menu-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		background: transparent;
		color: var(--ink);
		min-height: var(--tool-height);
		flex-direction: var(--tool-flow);
		padding: 0.25rem var(--tool-pad);
		border: 0;
		border-radius: 0;
		font: 600 var(--tool-size) var(--sans);
		word-break: keep-all;
	}
	.menu-btn:not(:first-child) {
		border-left: 1px solid var(--line);
	}
	.tools .menu-btn.on,
	.tools .menu-btn:hover {
		color: var(--metal);
	}
	.tools svg {
		width: 1.25rem;
		height: 1.25rem;
		stroke: var(--metal);
		fill: none;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	/* Phones: a long word ("Herunterladen") takes room from the short ones before it comes near the dividers. With
	   "Rename" in the row, Russian and Ukrainian ("Перейменувати", "Завантажити", "Поділитися") are the longest three:
	   each gets smaller letters just before they would leave the row. Change a word or a size here, and measure every
	   width from 320px up: between two steps the row can stick out while every word stays whole. */
	@container (max-width: 20rem) {
		.tools {
			--tool-pad: 0.375rem;
		}
	}
	@container (min-width: 15.5rem) and (max-width: 19.5rem) {
		.tools:has(:global(.saved)):lang(uk) {
			--tool-size: 0.75rem;
			--tool-pad: 0.3125rem;
		}
	}
	@container (min-width: 15.5rem) and (max-width: 18.25rem) {
		.tools:has(:global(.saved)):lang(ru) {
			--tool-size: 0.75rem;
		}
	}
	@container (min-width: 15.5rem) and (max-width: 17.5rem) {
		.tools:has(:global(.save)) {
			--tool-size: 0.75rem;
		}
		.tools:has(:global(.saved)):lang(ru) {
			--tool-size: 0.6875rem;
		}
		.tools:has(:global(.saved)):lang(uk) {
			--tool-size: 0.6875rem;
			--tool-pad: 0.1875rem;
		}
	}
	/* Larger text in the browser, or a screen under 320px: one under another, the icon beside the word, and the same
	   for the two buttons of the open Save form. */
	@container (max-width: 15.5rem) {
		.tools:has(:global(.save)) {
			--tool-flow: row;
			--tool-height: 2.75rem;
			--tool-after: 0.75rem;
			--tool-two: 1fr;
			grid-template-columns: minmax(0, 1fr);
		}
		.tools:has(:global(.save)) .menu-btn {
			border-left: 0;
			border-top: 1px solid var(--line);
		}
	}
	@container (max-width: 12.5rem) {
		.tools {
			--tool-flow: row;
			--tool-height: 2.75rem;
			grid-template-columns: minmax(0, 1fr);
		}
		.menu-btn:not(:first-child) {
			border-left: 0;
			border-top: 1px solid var(--line);
		}
	}
</style>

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
	.tools {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		padding: 0.75rem 0;
		margin-top: 1rem;
		border-block: 1px solid var(--line);
	}
	.tools:has(:global(.save)) {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.menu-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		background: transparent;
		color: var(--ink);
		min-width: 0;
		min-height: 3.5rem;
		flex-direction: column;
		padding: 0.25rem;
		border: 0;
		border-radius: 0;
		font: 600 0.8125rem var(--sans);
		overflow-wrap: anywhere;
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
</style>

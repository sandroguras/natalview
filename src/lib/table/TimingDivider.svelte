<script lang="ts">
	import { onDestroy } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import { LOCALE_INFO } from '$lib/i18n/locales';

	/** A separator that resizes the panes on either side of it. It fills the wrapper placed in the gap between them. */
	interface Props {
		/** What the value measures: the width of the left pane, or the height of the upper one. */
		axis: 'width' | 'height';
		/** Share of the first pane. This and the three limits below are whole percentages. */
		value: number;
		/** User preference before a narrow viewport temporarily limited the rendered size. */
		preferred: number;
		min: number;
		max: number;
		/** The share that a double-click or Enter returns to. */
		initial: number;
		/** Pixels shared by both panes, without the gap. */
		span: number;
		/** Commit is false while dragging and when a drag is reverted, true for a finished choice. */
		change: (value: number, commit: boolean) => void;
	}
	let { axis, value, preferred, min, max, initial, span, change }: Props = $props();

	interface Drag {
		target: HTMLElement;
		pointer: number;
		/** Pointer position, share and span when the drag began. */
		origin: number;
		start: number;
		restore: number;
		span: number;
		/** The share last reported, and whether any was. */
		last: number;
		moved: boolean;
	}
	type DividerPointerEvent = PointerEvent & { currentTarget: HTMLElement };

	const label = $derived(axis === 'width' ? i18n.m.timingTools.paneWidth : i18n.m.timingTools.paneHeight);
	const percent = $derived(new Intl.NumberFormat(LOCALE_INFO[i18n.locale].intl, { style: 'percent' }));

	let drag: Drag | null = null;
	let dragging = $state(false);

	const clamp = (next: number) => Math.min(max, Math.max(min, Math.round(next)));
	const positionOf = (event: PointerEvent) => (axis === 'width' ? event.clientX : event.clientY);

	/** Ends the drag before releasing the pointer, so the lost capture that follows finds nothing to revert. */
	function finish(): Drag | null {
		const ended = drag;
		drag = null;
		dragging = false;
		if (ended?.target.hasPointerCapture(ended.pointer)) ended.target.releasePointerCapture(ended.pointer);
		return ended;
	}

	function revert() {
		const ended = finish();
		if (ended?.moved) change(ended.restore, false);
	}

	function track(event: PointerEvent) {
		if (!drag) return;
		const next = clamp(drag.start + ((positionOf(event) - drag.origin) / drag.span) * 100);
		if (next === drag.last) return;
		drag.last = next;
		drag.moved = true;
		change(next, false);
	}

	function down(event: DividerPointerEvent) {
		if (drag || event.button !== 0 || !event.isPrimary || !(span > 0)) return;
		const target = event.currentTarget;
		target.setPointerCapture(event.pointerId);
		// A touch would not focus it until the finger lifts, and Escape needs the focus.
		target.focus({ preventScroll: true });
		drag = {
			target,
			pointer: event.pointerId,
			origin: positionOf(event),
			start: value,
			restore: preferred,
			span,
			last: value,
			moved: false
		};
		dragging = true;
	}

	function move(event: DividerPointerEvent) {
		if (drag?.pointer === event.pointerId) track(event);
	}

	function up(event: DividerPointerEvent) {
		if (drag?.pointer !== event.pointerId) return;
		track(event);
		const ended = finish();
		// A click without movement chooses nothing.
		if (ended?.moved) change(ended.last, true);
	}

	function cancel(event: DividerPointerEvent) {
		if (drag?.pointer === event.pointerId) revert();
	}

	function reset() {
		change(clamp(initial), true);
	}

	function key(event: KeyboardEvent) {
		if (drag) {
			// The pointer has the divider: only Escape acts, and only on the drag.
			event.preventDefault();
			if (event.key === 'Escape') revert();
			return;
		}
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const step = event.shiftKey ? 5 : 1;
		if (event.key === (axis === 'width' ? 'ArrowLeft' : 'ArrowUp')) change(clamp(value - step), true);
		else if (event.key === (axis === 'width' ? 'ArrowRight' : 'ArrowDown')) change(clamp(value + step), true);
		else if (event.key === 'Home') change(min, true);
		else if (event.key === 'End') change(max, true);
		else if (event.key === 'Enter') reset();
		else return;
		event.preventDefault();
	}

	// Leaving the focused layout in the middle of a drag must not keep an unfinished size.
	onDestroy(revert);
</script>

<!-- A focusable separator is a widget in ARIA, but Svelte counts every separator as static. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	class="separator"
	class:dragging
	data-axis={axis}
	role="separator"
	tabindex="0"
	aria-orientation={axis === 'width' ? 'vertical' : 'horizontal'}
	aria-label={label}
	aria-valuemin={min}
	aria-valuemax={max}
	aria-valuenow={value}
	aria-valuetext={percent.format(value / 100)}
	title={i18n.m.timingTools.paneReset}
	onpointerdown={down}
	onpointermove={move}
	onpointerup={up}
	onpointercancel={cancel}
	onlostpointercapture={cancel}
	ondblclick={reset}
	onkeydown={key}
>
	<span class="grip"></span>
</div>

<style>
	.separator {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		border-radius: var(--chip-radius);
		cursor: col-resize;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.separator[data-axis='height'] {
		cursor: row-resize;
	}
	.grip {
		width: 3px;
		height: 2.75rem;
		max-height: 100%;
		background: var(--faint);
		border-radius: var(--chip-radius);
		pointer-events: none;
	}
	.separator[data-axis='height'] .grip {
		width: 2.75rem;
		max-width: 100%;
		height: 3px;
	}
	.separator:hover .grip,
	.separator:focus-visible .grip,
	.separator.dragging .grip {
		background: var(--metal);
	}
	.separator:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: -1px;
	}
	/* A finger needs more than the gap, so the target reaches a little over both panes. */
	@media (pointer: coarse) {
		.separator::before {
			position: absolute;
			inset: 0 -0.5rem;
			content: '';
		}
		.separator[data-axis='height']::before {
			inset: -0.5rem 0;
		}
	}
	@media (forced-colors: active) {
		.grip {
			background: CanvasText;
		}
		.separator:is(:hover, :focus-visible, .dragging) .grip {
			background: Highlight;
		}
	}
</style>

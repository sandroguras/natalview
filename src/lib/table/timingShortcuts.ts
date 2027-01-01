import type { TimingTool } from './timingPins';

/** Keep the same number when tools are unavailable, reordered or pinned. */
export const TOOL_KEYS = {
	search: '1',
	dashboard: '2',
	bands: '3',
	tunnel: '4',
	wheel: '5',
	angles: '6',
	cycle: '7',
	months: '8',
	firdaria: '9',
	releasing: '0'
} as const satisfies Record<TimingTool, string>;

export function toolIndex(key: string, index: number, count: number): number | null {
	if (!count) return null;
	switch (key) {
		case 'Home':
			return 0;
		case 'End':
			return count - 1;
		case 'ArrowDown':
			return (index + 1) % count;
		case 'ArrowUp':
			return index <= 0 ? count - 1 : index - 1;
		default:
			return null;
	}
}

/** Scoped to buttons inside the tool tray or rail, including the initially focused header. */
export function toolKeydown(event: KeyboardEvent) {
	const panel = event.currentTarget;
	const target = event.target;
	if (!(panel instanceof HTMLElement) || !(target instanceof HTMLButtonElement)) return;
	if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
		return;
	const key = event.key;
	if (/^[0-9]$/.test(key)) {
		const tool = panel.querySelector<HTMLButtonElement>(`button[data-tool][aria-keyshortcuts="${key}"]`);
		if (!tool) return;
		event.preventDefault();
		if (!event.repeat) tool.click();
		return;
	}
	const buttons = [...panel.querySelectorAll<HTMLButtonElement>('button[data-tool]')];
	const row = target.closest('.row')?.querySelector<HTMLButtonElement>('button[data-tool]');
	const next = toolIndex(key, buttons.indexOf(row ?? target), buttons.length);
	if (next === null) return;
	event.preventDefault();
	buttons[next].focus();
}

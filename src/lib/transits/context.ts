// The page's sky state for the components inside the result panel. It changes with every chart, so the page hands
// over a getter; components call useSky() while they initialise and read the returned function reactively.
import { getContext, setContext } from 'svelte';
import type { SkyState } from './skyState.svelte';

const KEY = Symbol('sky-state');

export const setSkyState = (get: () => SkyState | null) => setContext(KEY, get);
export function useSky(): () => SkyState | null {
	const get = getContext<(() => SkyState | null) | undefined>(KEY);
	return () => get?.() ?? null;
}

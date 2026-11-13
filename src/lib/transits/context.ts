// The page's sky state for the components inside the result panel (it changes with every chart, hence a getter).
import { getContext, setContext } from 'svelte';
import type { SkyState } from './skyState.svelte';

const KEY = Symbol('sky-state');

export const setSkyState = (get: () => SkyState | null) => setContext(KEY, get);
export const getSkyState = (): SkyState | null => getContext<(() => SkyState | null) | undefined>(KEY)?.() ?? null;

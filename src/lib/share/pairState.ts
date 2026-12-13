import type { ChartSettings } from '$lib/astro/types';
import type { HomeTab } from '$lib/form/homeTabs';
import type { PairOrigin } from './ownPairs';

/**
 * What the panel shows: one chart, the second person's form over it, or the pair. Pure, so the page's few
 * transitions are written (and tested) in one place.
 */
export type View = 'single' | 'second' | 'pair';
export type ViewEvent = 'add' | 'cancel' | 'cancel-change' | 'cast-b' | 'back' | 'edit-a' | 'new-single' | 'make-own';

/**
 * "add" opens the second form (also "Change second person" from the pair, the form still filled in); "cast-b"
 * shows the pair (also straight from a pair link), and so does "cancel-change" (Cancel on a form opened by
 * "Change second person": the pair comes back unchanged); everything else goes back to one chart and drops
 * the second.
 */
export function nextView(_view: View, event: ViewEvent): View {
	if (event === 'add') return 'second';
	if (event === 'cast-b' || event === 'cancel-change') return 'pair';
	return 'single';
}

/** Analytics props for the second form opening: which copy of the button, or step 2 of the Compatibility tab. */
export const pairStartProps = (place: 'top' | 'bottom' | 'tab') => ({ place });

/** Analytics props for a pill of the switch opening: which tab (or the Vedic page), and whether by a click or by its link. */
export const tabSwitchProps = (tab: HomeTab | 'vedic' | 'map', via: 'click' | 'link') => ({ tab, via });

/** Analytics props for a cast pair: the shared settings only, never anything about the two people. */
export const pairCastProps = (s: ChartSettings) => ({ zodiac: s.zodiac, houseSystem: s.houseSystem });

/**
 * How a pair link in the address opens. A pair the visitor made (here, or on their map for two) opens finished but as
 * one made here: not marked as shared, and not counted as an opened link; a first chart that was shared with them
 * stays marked as such. Someone else's pair is marked as shared and counted: as a pair, or as one shared chart when
 * the second could not be opened (`partly`).
 */
export const pairLinkOpening = (origin: PairOrigin) =>
	origin === 'shared'
		? ({
				first: { instant: true },
				second: { instant: true },
				opened: 'open_shared_pair',
				partly: 'open_shared'
			} as const)
		: ({
				first: origin === 'own' ? { still: true, crossed: true } : { instant: true, crossed: true },
				second: { still: true },
				opened: null,
				partly: null
			} as const);

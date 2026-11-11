import type { Messages } from '$lib/i18n';
import type { GrahaId } from './types';

/** The name a graha goes by in the page's language: familiar for the seven visible ones, Sanskrit for Rahu and Ketu. */
export function grahaName(id: GrahaId, m: Messages): string {
	return id === 'rahu' || id === 'ketu' ? m.vedic.sanskrit[id] : m.bodies[id];
}

import type { HomeDraft } from '$lib/form/draft';
import type { BirthFormValue } from '$lib/form/types';

/**
 * What is on screen, for the language switcher to take along: the chart's short "#…" while a chart is
 * shown, and the form while it is being filled in.
 */
export const onScreen = $state<{ mode: 'chart' | 'form'; fragment: string | null; form: BirthFormValue | null; home: HomeDraft | null }>({
	mode: 'form',
	fragment: null,
	form: null,
	home: null
});

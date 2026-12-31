/** In the order the choices are shown. The first is the default. */
export const APPEARANCES = ['classic', 'luminous', 'contrast'] as const;
export type WheelAppearance = (typeof APPEARANCES)[number];

/** Only the name of the look, never the chart, time or place. */
const key = 'natalview.timing.appearance';

const known = (value: unknown): WheelAppearance => APPEARANCES.find((name) => name === value) ?? 'classic';

/** The saved look, or the classic one when nothing usable is saved. */
export function readAppearance(): WheelAppearance {
	try {
		return known(localStorage.getItem(key));
	} catch {
		return 'classic';
	}
}

/** Going back to the classic look removes the entry. */
export function saveAppearance(value: WheelAppearance): void {
	const name = known(value);
	try {
		if (name === 'classic') localStorage.removeItem(key);
		else localStorage.setItem(key, name);
	} catch {
		/* Site storage can be disabled. The look still changes for the open chart. */
	}
}

import { bodyPosition } from '$lib/astro/ephemeris';
import type { Zodiac } from '$lib/astro/types';
import { signLabel } from '$lib/content/pair';
import type { Messages } from '$lib/i18n';
import { isAllowedBirthDate, todayIso } from '$lib/time/dates';
import { resolveBirthTime } from '$lib/time/resolve';
import { castForm, type CastResult } from './castForm';
import type { BirthFormValue } from './types';

/** The two tabs over the home form: one chart, or two people for compatibility. */
export type HomeTab = 'single' | 'pair';
/** A pill over the form: the two home tabs, and the Vedic and Map pages. */
export type Pill = HomeTab | 'vedic' | 'map';
/** Compatibility asks for the first person, then the second. */
export type PairStep = 1 | 2;

/** The Compatibility tab's old address, `/#compatibility`: links already posted still open the tab (now at /compatibility/). */
export const TAB_HASH = 'compatibility';
export const isTabHash = (hash: string) => hash.replace(/^#/, '') === TAB_HASH;

/**
 * The Sun's sign (0–11) for a form being filled in, for the person's chip; null without a full date or while the
 * ephemeris is not loaded. Once date, time and place resolve, it is the cast chart's own Sun sign; before that the
 * date at noon UTC stands in (on a day the Sun changes sign the chip may change as the rest is typed).
 */
export function formSunSign(form: BirthFormValue, zodiac: Zodiac): number | null {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return null;
	try {
		const p = form.place;
		const exact = p
			? resolveBirthTime({ date: form.date, time: form.time, tz: p.tz, lon: p.lon, offsetOverrideMinutes: form.offsetOverrideMinutes, overlap: form.overlap })
			: null;
		const jdUT = exact?.status === 'ok' ? exact.jdUT : approxJd(form.date);
		if (jdUT === null) return null;
		return Math.floor(bodyPosition(jdUT, 'sun', zodiac).lon / 30);
	} catch {
		return null;
	}
}
function approxJd(date: string): number | null {
	const r = resolveBirthTime({ date, time: '12:00', tz: 'UTC', lon: 0 });
	return r.status === 'ok' ? r.jdUT : null;
}

/** The two people's chips: their Sun signs as the pair view names them, else "First person" / "Second person". */
export function chipLabels(a: number | null, b: number | null, m: Messages): { a: string; b: string } {
	return {
		a: a === null ? m.pair.firstPerson : signLabel(a, b, 1, m),
		b: b === null ? m.pair.secondTitle : signLabel(b, a, 2, m)
	};
}

/**
 * Can both people be cast? Checked before anything changes on screen, so a second person who cannot be cast never
 * leaves the first one's chart alone on the page. The ephemeris must be loaded.
 */
export function precheckPair(a: BirthFormValue, b: BirthFormValue): CastResult['kind'] {
	const second = castForm(b, a.settings).kind;
	return second !== 'ok' ? second : castForm(a, a.settings).kind;
}

/**
 * Can the first person be cast as typed? The same test the form's own button uses (a full, allowed date and a
 * birth time that resolves in the place's zone), without the ephemeris.
 */
export function firstPersonReady(form: BirthFormValue): boolean {
	const p = form.place;
	if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(form.date) || !isAllowedBirthDate(form.date, todayIso())) return false;
	try {
		const r = resolveBirthTime({ date: form.date, time: form.time, tz: p.tz, lon: p.lon, offsetOverrideMinutes: form.offsetOverrideMinutes, overlap: form.overlap });
		return r.status === 'ok';
	} catch {
		return false;
	}
}

/** Step 2 needs a first person to fold into one line; without one the tab shows their form, with what is missing. */
export const pairStepFor = (step: PairStep, first: BirthFormValue): PairStep => (step === 2 && firstPersonReady(first) ? 2 : 1);

/**
 * The phone layout: one column, wheel above the form. A narrow screen, or a touch screen too low for two columns
 * side by side (a phone turned to landscape is wider than 53.75em but only about 400px high).
 * CSS cannot import this, so every stylesheet that switches with it repeats the same query:
 * `@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em)`.
 */
export const PHONE_LAYOUT = '(max-width: 53.75em), (pointer: coarse) and (max-height: 32em)';

export const isPhoneLayout = (): boolean => typeof matchMedia !== 'undefined' && matchMedia(PHONE_LAYOUT).matches;

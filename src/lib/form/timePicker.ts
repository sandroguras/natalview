/**
 * Whether a click on the time field's clock should open the browser's picker. A finger tap reaches the field itself
 * (the clock lets taps through) and the phone opens its own time wheel; asking for a picker again on top of that
 * broke the page in iPhone Safari. Mouse and pen clicks get the picker.
 */
export const clockOpensPicker = (pointerType: string) => pointerType !== 'touch';

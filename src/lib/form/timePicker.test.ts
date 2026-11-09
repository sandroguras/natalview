import { expect, it } from 'vitest';
import { clockOpensPicker } from './timePicker';

it('leaves a finger tap on the clock to the phone, which opens its own time wheel', () => {
	expect(clockOpensPicker('touch')).toBe(false);
});

it('opens the browser’s time picker for a mouse or pen click on the clock', () => {
	expect(clockOpensPicker('mouse')).toBe(true);
	expect(clockOpensPicker('pen')).toBe(true);
});

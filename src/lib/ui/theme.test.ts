import { describe, expect, it } from 'vitest';
import { initialTheme, nextTheme } from './theme';

describe('initialTheme', () => {
	it('uses a stored choice', () => expect(initialTheme('light', false)).toBe('light'));
	it('follows a light system preference when nothing is stored', () => expect(initialTheme(null, true)).toBe('light'));
	it('defaults to dark', () => expect(initialTheme(null, false)).toBe('dark'));
	it('ignores an unknown stored value', () => expect(initialTheme('garbage', false)).toBe('dark'));
});

describe('nextTheme', () => {
	it('toggles dark to light', () => expect(nextTheme('dark')).toBe('light'));
	it('toggles light to dark', () => expect(nextTheme('light')).toBe('dark'));
});

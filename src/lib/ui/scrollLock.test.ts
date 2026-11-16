import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lockScroll } from './scrollLock';

const root = { style: { overflow: '' } };

beforeEach(() => {
	root.style.overflow = '';
	vi.stubGlobal('document', { documentElement: root });
});

describe('lockScroll', () => {
	it('locks the page and gives back what it had', () => {
		root.style.overflow = 'clip';
		const release = lockScroll();
		expect(root.style.overflow).toBe('hidden');
		release();
		expect(root.style.overflow).toBe('clip');
	});

	it('stacked sheets closing in either order: the page scrolls only after the last', () => {
		const people = lockScroll();
		const signIn = lockScroll();
		people();
		expect(root.style.overflow).toBe('hidden');
		signIn();
		expect(root.style.overflow).toBe('');
	});

	it('releasing twice counts once', () => {
		const a = lockScroll();
		const b = lockScroll();
		a();
		a();
		expect(root.style.overflow).toBe('hidden');
		b();
		expect(root.style.overflow).toBe('');
	});
});

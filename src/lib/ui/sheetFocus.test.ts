import { describe, expect, it, vi } from 'vitest';
import { ACCOUNT_SLOT, mayFocusOnOpen, returnFocus } from './sheetFocus';

// Plain objects standing in for elements and the page (the tests run without a DOM).
type Fake = { isConnected: boolean; focus: ReturnType<typeof vi.fn> };
const el = (isConnected = true): Fake => ({ isConnected, focus: vi.fn() });
const sheet = (...inside: unknown[]) => ({ contains: (x: unknown) => inside.includes(x) }) as unknown as Node;
const page = (dialogs: Fake[], slot: Fake | null) =>
	({ body: el(), querySelector: (s: string) => (s === ACCOUNT_SLOT ? slot : null), querySelectorAll: () => dialogs }) as unknown as Document;
const as = (x: unknown) => x as HTMLElement;

describe('focus when a sheet opens', () => {
	it('moves in when focus is still outside (on what opened it, or nowhere) or on the sheet itself', () => {
		const field = {};
		const s = sheet(field);
		expect(mayFocusOnOpen(s, {} as Element)).toBe(true);
		expect(mayFocusOnOpen(s, null)).toBe(true);
		expect(mayFocusOnOpen(s, s as unknown as Element)).toBe(true);
	});
	it('never takes focus from a field the visitor is already in', () => {
		const field = {};
		expect(mayFocusOnOpen(sheet(field), field as Element)).toBe(false);
	});
});

describe('focus when a sheet closes', () => {
	it('goes back to what opened it while it is on the page', () => {
		const opener = el();
		const slot = el();
		returnFocus(as(opener), null, page([], slot));
		expect(opener.focus).toHaveBeenCalled();
		expect(slot.focus).not.toHaveBeenCalled();
	});
	it('goes to the sheet still open under this one when the opener is gone', () => {
		const closing = el();
		const under = el();
		const slot = el();
		returnFocus(as(el(false)), as(closing), page([closing, under], slot));
		expect(under.focus).toHaveBeenCalled();
		expect(closing.focus).not.toHaveBeenCalled();
		expect(slot.focus).not.toHaveBeenCalled();
	});
	it('goes to the header account button when the opener swapped (signed in, out, or deleted)', () => {
		const closing = el();
		const slot = el();
		returnFocus(as(el(false)), as(closing), page([closing], slot));
		expect(slot.focus).toHaveBeenCalled();
	});
	it('treats the page itself as no opener', () => {
		const slot = el();
		const p = page([], slot);
		returnFocus(as(p.body), null, p);
		expect(slot.focus).toHaveBeenCalled();
		expect((p.body as unknown as Fake).focus).not.toHaveBeenCalled();
	});
});

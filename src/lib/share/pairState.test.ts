import { describe, expect, it } from 'vitest';
import { nextView, pairLinkOpening, pairStartProps, tabSwitchProps, type View, type ViewEvent } from './pairState';

const VIEWS: View[] = ['single', 'second', 'pair'];

describe('nextView', () => {
	it('opens the second form from any view ("add", also "Change second person" from the pair)', () => {
		for (const v of VIEWS) expect(nextView(v, 'add')).toBe('second');
	});

	it('Cancel on the second form goes back to the first chart', () => {
		expect(nextView('second', 'cancel')).toBe('single');
	});

	it('Cancel on "Change second person" goes back to the pair', () => {
		expect(nextView('second', 'cancel-change')).toBe('pair');
	});

	it('casting the second person shows the pair', () => {
		expect(nextView('second', 'cast-b')).toBe('pair');
		// A pair link opens straight into the pair, from the single view the page starts in.
		expect(nextView('single', 'cast-b')).toBe('pair');
	});

	it.each<ViewEvent>(['back', 'edit-a', 'new-single', 'make-own'])('"%s" leaves the pair for one chart', (e) => {
		for (const v of VIEWS) expect(nextView(v, e)).toBe('single');
	});
});

describe('analytics props for the home tabs', () => {
	it('names where the second form opened, the tab included', () => {
		expect(pairStartProps('tab')).toEqual({ place: 'tab' });
	});
	it('names the tab and how it was opened, nothing else', () => {
		expect(tabSwitchProps('pair', 'link')).toEqual({ tab: 'pair', via: 'link' });
	});
	it('names the Vedic page as a tab too', () => {
		expect(tabSwitchProps('vedic', 'click')).toEqual({ tab: 'vedic', via: 'click' });
	});
});

describe('a pair link in the address: the visitor’s own, or shared with them', () => {
	it('the visitor’s own pair opens as theirs, finished, and is not counted as a shared link', () => {
		expect(pairLinkOpening('own')).toEqual({
			first: { still: true, crossed: true },
			second: { still: true },
			opened: null,
			partly: null
		});
	});

	it('a second person added to a shared chart: the pair is theirs, the first chart stays marked as shared', () => {
		expect(pairLinkOpening('added')).toEqual({
			first: { instant: true, crossed: true },
			second: { still: true },
			opened: null,
			partly: null
		});
	});

	it('someone else’s pair opens as shared and is counted, whole or with only the first chart', () => {
		expect(pairLinkOpening('shared')).toEqual({
			first: { instant: true },
			second: { instant: true },
			opened: 'open_shared_pair',
			partly: 'open_shared'
		});
	});
});

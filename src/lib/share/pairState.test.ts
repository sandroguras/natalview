import { describe, expect, it } from 'vitest';
import { markOwnChart, takeOwnChart } from '$lib/form/draft';
import { encodePair, LINK_BASE, type PairLink } from './short';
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
	const memory = () => {
		const m = new Map<string, string>();
		return {
			getItem: (k: string) => m.get(k) ?? null,
			setItem: (k: string, v: string) => void m.set(k, v),
			removeItem: (k: string) => void m.delete(k)
		};
	};
	const settings = { ...LINK_BASE, node: 'mean' as const };
	const two: PairLink = {
		a: { date: '1985-03-10', time: '09:15', place: { kind: 'id', id: 2267057, slug: 'lisbon' }, settings },
		b: { date: '1988-07-22', time: '18:40', place: { kind: 'id', id: 3081368, slug: 'wrocław' }, settings }
	};
	const pair = encodePair(two);
	/** As the browser reports it: "wrocław" comes back percent-encoded. */
	const address = `#${encodeURI(pair)}`;
	const open = (hash: string, s: ReturnType<typeof memory>) => pairLinkOpening(takeOwnChart(hash, s));
	const asShared = {
		first: { instant: true },
		second: { instant: true },
		opened: 'open_shared_pair',
		partly: 'open_shared'
	};

	it('the visitor’s own pair, from their map for two, opens as theirs and is not counted as a shared link', () => {
		const s = memory();
		markOwnChart(pair, s);
		expect(open(address, s)).toEqual({
			first: { still: true, crossed: true },
			second: { instant: false },
			opened: null,
			partly: null
		});
	});

	it('someone else’s pair opens as shared and is counted, whole or with only the first chart', () => {
		expect(open(address, memory())).toEqual(asShared);
	});

	it('the note works once: the same link opened later in the tab is a shared one', () => {
		const s = memory();
		markOwnChart(pair, s);
		open(address, s);
		expect(open(address, s)).toEqual(asShared);
	});

	it('another pair does not pass for the visitor’s own, and uses the note up', () => {
		const s = memory();
		markOwnChart(pair, s);
		const other = encodePair({ a: two.b, b: two.a });
		expect(open(`#${encodeURI(other)}`, s)).toEqual(asShared);
		expect(open(address, s)).toEqual(asShared);
	});
});

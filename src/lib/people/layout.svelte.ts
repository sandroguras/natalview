/**
 * Which of the three "My people" layouts this page shows, while the owner compares them (spec: the mockup in
 * mockups/my-people.html). A: chips on the home form. B: a People button in the header. C: a Welcome back list
 * in place of the empty form. Previews (localhost, *.vercel.app) show a switcher; `?people=b` picks one too.
 */
export type PeopleLayout = 'a' | 'b' | 'c';
const KEY = 'natalview-people-layout';
const isLayout = (x: unknown): x is PeopleLayout => x === 'a' || x === 'b' || x === 'c';

class LayoutState {
	value = $state<PeopleLayout>('a');
	/** A preview or a local build: the A/B/C switcher shows. */
	preview = $state(false);

	init() {
		const host = location.hostname;
		this.preview = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.vercel.app');
		const asked = new URLSearchParams(location.search).get('people');
		let kept: string | null = null;
		try {
			kept = sessionStorage.getItem(KEY);
		} catch {}
		if (isLayout(asked)) this.set(asked);
		else if (isLayout(kept)) this.value = kept;
	}
	set(v: PeopleLayout) {
		this.value = v;
		try {
			sessionStorage.setItem(KEY, v);
		} catch {}
	}
}

export const peopleLayout = new LayoutState();

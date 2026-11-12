import { render } from 'svelte/server';
import type { Chart } from '$lib/astro/types';
import Wheel from '$lib/wheel/Wheel.svelte';

/** The finished wheel's <svg> markup, as the page shows it at rest; hydration comments removed. */
export function renderWheel(chart: Chart): string {
	return render(Wheel, { props: { chart, t: Infinity } }).body.replace(/<!--[\s\S]*?-->/g, '');
}

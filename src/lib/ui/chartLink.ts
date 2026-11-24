// The mark src/app.html puts on <html> when the address holds a chart: on phones the first screen then keeps the
// full-size wheel (or Vedic square) rather than the empty form's small one, so the chart doesn't jump in. The pages
// clear it once the chart is on screen, the address turns out to hold no chart, or the chart could not be opened.
export const CHART_LINK_ATTR = 'data-chart-link';

export function clearChartLink(): void {
	if (typeof document !== 'undefined') document.documentElement.removeAttribute(CHART_LINK_ATTR);
}

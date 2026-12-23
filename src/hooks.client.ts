import { retryStartup } from '$lib/ui/retryStartup';

// A failed dynamic import can replace a successful prerender with the error page.
// Only retry a fresh navigation. The next load is a reload, so it cannot loop.
export function init() {
	const [navigation] = performance.getEntriesByType('navigation');
	if (navigation instanceof PerformanceNavigationTiming && navigation.type === 'navigate') {
		window.addEventListener('vite:preloadError', retryStartup, { once: true });
	}
}

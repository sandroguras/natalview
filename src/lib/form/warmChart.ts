import { initCharts, initEphemeris } from '$lib/astro/ephemeris';

/** Warm the calculator once when a visitor starts filling a form. A cast always awaits
 * initialization itself, including when a shared link skips the form or a download failed. */
export function warmChart(ready?: () => void, startMap?: () => void) {
	return (panel: HTMLElement) => {
		const stop = () => {
			panel.removeEventListener('focusin', begin);
			panel.removeEventListener('pointerdown', begin);
		};
		function begin(event: Event) {
			if (!(event.target instanceof Element && event.target.closest('form'))) return;
			stop();
			startMap?.();
			void (startMap ? initEphemeris() : initCharts()).then(ready, () => {});
		}
		panel.addEventListener('focusin', begin);
		panel.addEventListener('pointerdown', begin);
		return stop;
	};
}

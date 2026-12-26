<script lang="ts">
	import { initEphemeris } from '$lib/astro/ephemeris';
	import { skyAt, type SkyPoint } from '$lib/astro/transits';
	import { jdNow } from '$lib/vedic/dashaView';
	import type { Zodiac } from '$lib/astro/types';
	import { onMount } from 'svelte';
	import type { Target } from './orrery';
	let {
		t,
		targets,
		zodiac,
		ready = $bindable(false)
	}: { zodiac: Zodiac; t: number; targets: Target[]; ready: boolean } = $props();
	let canvas: HTMLCanvasElement;
	onMount(() => {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)');
		let scene: ReturnType<typeof import('./orrery').createOrrery>;
		let stopped = false;
		let raf = 0;
		let elapsed = 0;
		let last = 0;
		let visible = false;
		let previous = '';
		let points: SkyPoint[] = [];
		let minute = -1;
		let mode: Zodiac | undefined;
		function frame(now: number) {
			if (!scene || !visible) return;
			if (!targets.length && !reduced.matches) elapsed += Math.min(50, now - last) / 1000;
			last = now;
			const current = Math.floor(Date.now() / 60000);
			if (!targets.length && (minute !== current || mode !== zodiac)) {
				points = skyAt(jdNow(), zodiac);
				mode = zodiac;
				minute = current;
				previous = '';
			}
			if (reduced.matches) {
				const key = [canvas.clientWidth, t].join(',');
				if (key === previous) {
					raf = requestAnimationFrame(frame);
					return;
				}
				previous = key;
			}
			scene.draw(elapsed, t, targets, points);
			ready = true;
			raf = requestAnimationFrame(frame);
		}
		const observer = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			cancelAnimationFrame(raf);
			if (visible) raf = requestAnimationFrame(frame);
		});
		void Promise.all([import('./orrery'), initEphemeris()])
			.then(([{ createOrrery }]) => {
				if (stopped || targets.length) return;
				// A reduced-motion frame must redraw once the Earth texture arrives.
				scene = createOrrery(canvas, () => {
					previous = '';
				});
				if (scene) observer.observe(canvas);
			})
			.catch(() => {
				ready = false;
			});
		return () => {
			stopped = true;
			observer.disconnect();
			cancelAnimationFrame(raf);
			scene?.dispose();
			ready = false;
		};
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>

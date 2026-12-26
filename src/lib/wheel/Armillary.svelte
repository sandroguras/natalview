<script lang="ts">
	import { onMount } from 'svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
	import type { Target } from './orrery';
	let { t, targets, ready = $bindable(false) }: { t: number; targets: Target[]; ready: boolean } = $props();
	let canvas: HTMLCanvasElement;
	let pointer: PointerEvent | undefined;
	const pose = { x: 0, y: 0, z: 0 };
	function drag(e: PointerEvent) {
		if (targets.length || pointer?.pointerId !== e.pointerId) return;
		const dx = ((e.clientX - pointer.clientX) * 5) / canvas.clientWidth;
		const dy = ((e.clientY - pointer.clientY) * 5) / canvas.clientWidth;
		if (e.shiftKey) pose.z -= dx;
		else {
			pose.x += dy;
			pose.y += dx;
		}
		pointer = e;
	}
	function key(e: KeyboardEvent) {
		if (targets.length) return;
		const step = Math.PI / 12;
		switch (e.key) {
			case 'ArrowLeft':
			case 'ArrowRight':
				pose[e.shiftKey ? 'z' : 'y'] += e.key === 'ArrowRight' ? step : -step;
				break;
			case 'ArrowUp':
			case 'ArrowDown':
				pose.x += e.key === 'ArrowDown' ? step : -step;
				break;
			default:
				return;
		}
		e.preventDefault();
	}
	onMount(() => {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)');
		let scene: ReturnType<typeof import('./orrery').createOrrery>;
		let stopped = false;
		let raf = 0;
		let elapsed = 0;
		let last = 0;
		let visible = false;
		let previous = '';
		function frame(now: number) {
			if (!scene || !visible) return;
			if (!targets.length && !pointer && !reduced.matches) elapsed += Math.min(50, now - last) / 1000;
			last = now;
			if (reduced.matches) {
				const key = [canvas.clientWidth, pose.x, pose.y, pose.z, t].join(',');
				if (key === previous) {
					raf = requestAnimationFrame(frame);
					return;
				}
				previous = key;
			}
			scene.draw(elapsed, pose, t, targets);
			ready = true;
			raf = requestAnimationFrame(frame);
		}
		const observer = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			cancelAnimationFrame(raf);
			if (visible) raf = requestAnimationFrame(frame);
		});
		void import('./orrery')
			.then(({ createOrrery }) => {
				if (stopped || targets.length) return;
				scene = createOrrery(canvas);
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

<canvas
	bind:this={canvas}
	class:locked={!!targets.length || !ready}
	aria-label={i18n.m.wheel.label}
	aria-keyshortcuts="ArrowLeft ArrowRight ArrowDown ArrowUp Shift+ArrowLeft Shift+ArrowRight"
	tabindex={targets.length || !ready ? -1 : 0}
	onkeydown={key}
	onpointerdown={(e) => {
		canvas.setPointerCapture(e.pointerId);
		pointer = e;
	}}
	onpointermove={drag}
	onlostpointercapture={() => (pointer = undefined)}
></canvas>

<style>
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		cursor: grab;
		touch-action: pan-y;
		clip-path: circle(49%);
	}
	canvas:active {
		cursor: grabbing;
	}
	canvas:focus-visible {
		box-shadow: inset 0 0 0 1rem var(--metal);
		border-radius: 50%;
	}
	.locked {
		pointer-events: none;
	}
</style>

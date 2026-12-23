<script lang="ts">
	import { onMount } from 'svelte';
	import { BODY_GLYPHS } from '$lib/astro/glyphs';
	import { drawPlanet, drawPlanetGlyph } from './drawPlanet';
	import {
		createStars,
		easeToward,
		flybyFrame,
		mulberry32,
		parallaxShift,
		PLANETS,
		project,
		stepStars,
		wrapY,
		type Flyby,
		type Star
	} from './starfield';

	let { mode }: { mode: 'astrolabe' | 'stars' } = $props();
	let canvas: HTMLCanvasElement;

	const SPEED = 0.018; // depth units per second: a calm drift, not a warp
	const FLYBY_SECONDS = 18;
	const FLYBY_GAP = 9;

	onMount(() => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const rand = mulberry32(20261105);
		let w = 0;
		let h = 0;
		let stars: Star[] = [];
		let colors = { ink: '#efe6d4', metal: '#cda85f', bg: '#0c0a12' };
		let raf = 0;
		let last = 0;
		let clock = 0;
		let scroll = 0; // eased page scroll, so the sky glides after the content instead of jumping
		let flyby: Flyby | null = null;
		let planetIndex = Math.floor(rand() * PLANETS.length);
		let side: 1 | -1 = rand() < 0.5 ? 1 : -1;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

		const readColors = () => {
			const css = getComputedStyle(document.documentElement);
			colors = {
				ink: css.getPropertyValue('--ink').trim() || colors.ink,
				metal: css.getPropertyValue('--metal').trim() || colors.metal,
				bg: css.getPropertyValue('--bg').trim() || colors.bg
			};
		};

		function resize() {
			w = window.innerWidth;
			h = window.innerHeight;
			// Bound the decorative canvas to a 4K backing store even on 8K and high-DPI displays.
			const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt((3840 * 2160) / Math.max(1, w * h)));
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
			stars = createStars(Math.min(650, Math.round((w * h) / 2400)), rand);
		}

		function nextFlyby(start: number): Flyby {
			const planet = PLANETS[planetIndex++ % PLANETS.length];
			side = side === 1 ? -1 : 1;
			const lane = (rand() < 0.5 ? -1 : 1) * (0.25 + rand() * 0.45);
			return { planet, start, duration: FLYBY_SECONDS, side, lane };
		}

		function draw() {
			ctx!.clearRect(0, 0, w, h);
			const light = document.documentElement.dataset.theme === 'light';
			ctx!.fillStyle = colors.ink;
			ctx!.strokeStyle = colors.ink;
			for (const s of stars) {
				const p = project(s, w, h);
				if (p.x < -4 || p.y < -4 || p.x > w + 4 || p.y > h + 4) continue;
				// Scroll parallax: the sky trails the page, near stars more than far ones. Stars pushed
				// past the top come back at the bottom; ones leaving the field fade instead of popping.
				const edge = Math.min(1, (Math.min(p.y, h - p.y) + 4) / 40);
				p.y = wrapY(p.y - parallaxShift(scroll, s.z), h);
				const twinkle = 0.75 + 0.25 * Math.sin(clock * 1.3 + s.tw);
				ctx!.globalAlpha = p.a * twinkle * edge * (light ? 0.5 : 0.85);
				if (mode === 'astrolabe' && p.r > 1.55) {
					// Bright stars as engraved four-point crosses.
					const k = p.r * 2.4;
					ctx!.lineWidth = 0.7;
					ctx!.beginPath();
					ctx!.moveTo(p.x - k, p.y);
					ctx!.lineTo(p.x + k, p.y);
					ctx!.moveTo(p.x, p.y - k);
					ctx!.lineTo(p.x, p.y + k);
					ctx!.stroke();
				}
				ctx!.beginPath();
				ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
				ctx!.fill();
			}
			if (mode === 'astrolabe' && flyby) {
				const f = flybyFrame(flyby, clock, w, h);
				if (f) {
					// Far away and out of focus: dimmer than the chart and slightly blurred.
					const y = f.y - parallaxShift(scroll, 0.85);
					const alpha = f.a * (light ? 0.38 : 0.42);
					ctx!.filter = 'blur(0.8px)';
					drawPlanet(ctx!, flyby.planet, f.x, y, f.r, colors.metal, colors.bg, alpha);
					ctx!.filter = 'none';
					// Its glyph in focus on top, so you can tell which planet is passing.
					drawPlanetGlyph(
						ctx!,
						BODY_GLYPHS[flyby.planet].glyph,
						f.x,
						y,
						f.r,
						colors.metal,
						colors.bg,
						alpha * 1.6
					);
				}
			}
			ctx!.globalAlpha = 1;
		}

		function frame(ts: number) {
			const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
			last = ts;
			clock += dt;
			scroll = easeToward(scroll, window.scrollY, dt);
			stepStars(stars, dt, SPEED, rand);
			if (mode === 'astrolabe' && (!flyby || clock > flyby.start + flyby.duration)) {
				flyby = nextFlyby(flyby ? clock + FLYBY_GAP : clock + 3);
			}
			draw();
			raf = requestAnimationFrame(frame);
		}

		readColors();
		resize();
		const theme = new MutationObserver(() => {
			readColors();
			if (reduced) draw();
		});
		theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
		const onResize = () => {
			resize();
			if (reduced) draw();
		};
		window.addEventListener('resize', onResize);

		draw(); // first frame right away, before the animation loop starts
		if (!reduced) raf = requestAnimationFrame(frame);

		return () => {
			cancelAnimationFrame(raf);
			theme.disconnect();
			window.removeEventListener('resize', onResize);
		};
	});
</script>

<canvas bind:this={canvas} class="sky" aria-hidden="true"></canvas>

<style>
	.sky {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		z-index: -1;
		pointer-events: none;
		display: block;
	}
</style>

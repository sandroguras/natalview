<script lang="ts">
	// Sparks that run along the wheel's rings, and the odd star that glints on the zodiac band.
	// Drawn on a canvas over the SVG, so they never end up in the downloaded image.
	import { onMount } from 'svelte';
	import { mulberry32 } from '$lib/sky/starfield';
	import { sparkFrame, spawnSpark, wheelTransform, type Spark } from './sparks';
	import { PLAIN_VIEW, type WheelView } from './skyRing';

	/** While the wheel is being built no new sparks start, so they don't compete with the laser. */
	/** `view`: the wheel units the wheel shows, as its viewBox (wider while the sky ring is on), so sparks stay on its lines. */
	let { quiet = false, view = PLAIN_VIEW }: { quiet?: boolean; view?: WheelView } = $props();
	let canvas: HTMLCanvasElement;

	const MAX_SPARKS = 5;
	const TAIL_STEPS = 14;
	const GLINT_LIFE = 1.1;

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const rand = mulberry32(Date.now() & 0xffff);
		let sparks: Spark[] = [];
		let glints: { a: number; r: number; born: number }[] = [];
		let nextSpark = 1.2;
		let nextGlint = 2.5;
		let clock = 0;
		let last = 0;
		let raf = 0;
		let visible = true;
		let size = 0;
		let color = { head: '#fff6dc', tail: '#e9c46a' };

		const readColors = () => {
			const css = getComputedStyle(document.documentElement);
			color = {
				head: css.getPropertyValue('--laser-core').trim() || color.head,
				tail: css.getPropertyValue('--laser').trim() || color.tail
			};
		};
		let dpr = 1;
		function resize() {
			dpr = Math.min(2, window.devicePixelRatio || 1);
			size = canvas.clientWidth;
			canvas.width = Math.round(size * dpr);
			canvas.height = Math.round(size * dpr);
		}

		function draw() {
			// Draw in wheel units (centre 500, 500), framed exactly as the wheel's own viewBox frames them.
			const v = view;
			const { k, t } = wheelTransform(size * dpr, v);
			ctx!.setTransform(k, 0, 0, k, t, t);
			ctx!.clearRect(v.x, v.x, v.size, v.size);
			ctx!.globalCompositeOperation = 'lighter';
			for (const s of sparks) {
				const fr = sparkFrame(s, clock);
				if (!fr) continue;
				const dir = Math.sign(s.speed);
				// Tail: short segments behind the head, thinner and fainter toward the end.
				for (let i = 0; i < TAIL_STEPS; i++) {
					const k0 = i / TAIL_STEPS;
					const k1 = (i + 1) / TAIL_STEPS;
					ctx!.beginPath();
					ctx!.arc(500, 500, s.r, fr.angle - dir * s.tail * k0, fr.angle - dir * s.tail * k1, dir > 0);
					ctx!.strokeStyle = color.tail;
					ctx!.globalAlpha = fr.alpha * (1 - k0) ** 1.6 * 0.9;
					ctx!.lineWidth = 3.4 * (1 - k0 * 0.8);
					ctx!.stroke();
				}
				const x = 500 + s.r * Math.cos(fr.angle);
				const y = 500 + s.r * Math.sin(fr.angle);
				const glow = ctx!.createRadialGradient(x, y, 0, x, y, 18);
				glow.addColorStop(0, color.tail);
				glow.addColorStop(1, 'transparent');
				ctx!.globalAlpha = fr.alpha * 0.7;
				ctx!.fillStyle = glow;
				ctx!.fillRect(x - 18, y - 18, 36, 36);
				ctx!.globalAlpha = fr.alpha;
				ctx!.fillStyle = color.head;
				ctx!.beginPath();
				ctx!.arc(x, y, 3, 0, Math.PI * 2);
				ctx!.fill();
			}
			// Glints: a four-point star that flares and fades on the zodiac band.
			for (const g of glints) {
				const p = (clock - g.born) / GLINT_LIFE;
				if (p < 0 || p > 1) continue;
				const a = Math.sin(Math.PI * p);
				const x = 500 + g.r * Math.cos(g.a);
				const y = 500 + g.r * Math.sin(g.a);
				const k = 4 + a * 9;
				ctx!.globalAlpha = a * 0.9;
				ctx!.strokeStyle = color.head;
				ctx!.lineWidth = 1.1;
				ctx!.beginPath();
				ctx!.moveTo(x - k, y);
				ctx!.lineTo(x + k, y);
				ctx!.moveTo(x, y - k);
				ctx!.lineTo(x, y + k);
				ctx!.stroke();
				ctx!.beginPath();
				ctx!.arc(x, y, 1.6, 0, Math.PI * 2);
				ctx!.fillStyle = color.head;
				ctx!.fill();
			}
			ctx!.globalAlpha = 1;
			ctx!.globalCompositeOperation = 'source-over';
		}

		function frame(ts: number) {
			const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
			last = ts;
			clock += dt;
			sparks = sparks.filter((s) => clock - s.born < s.life);
			glints = glints.filter((g) => clock - g.born < GLINT_LIFE);
			if (!quiet && clock >= nextSpark) {
				if (sparks.length < MAX_SPARKS) sparks.push(spawnSpark(rand, clock));
				nextSpark = clock + 0.9 + rand() * 1.8;
			}
			if (!quiet && clock >= nextGlint) {
				glints.push({ a: rand() * Math.PI * 2, r: rand() < 0.5 ? 480 : 418, born: clock });
				nextGlint = clock + 2.5 + rand() * 4;
			}
			draw();
			raf = visible ? requestAnimationFrame(frame) : 0;
		}

		readColors();
		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(canvas);
		const theme = new MutationObserver(readColors);
		theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
		// Off screen there is nothing to see: stop drawing until the wheel comes back.
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible && !raf) {
				last = 0;
				raf = requestAnimationFrame(frame);
			}
		});
		io.observe(canvas);
		raf = requestAnimationFrame(frame);

		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
			theme.disconnect();
		};
	});
</script>

<canvas bind:this={canvas} class="sparks" aria-hidden="true"></canvas>

<style>
	.sparks { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
</style>

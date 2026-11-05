import { tiltFor } from './sparks';

/**
 * Leans the element a few degrees toward the mouse, in perspective, gliding rather than snapping.
 * Only with a real mouse (no touch) and not with reduced motion.
 */
export function tilt(node: HTMLElement) {
	if (typeof window === 'undefined') return;
	if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	let target = { x: 0, y: 0 };
	let cur = { x: 0, y: 0 };
	let raf = 0;
	let last = 0;

	const apply = () => {
		node.style.transform = `perspective(110rem) rotateX(${cur.x.toFixed(3)}deg) rotateY(${cur.y.toFixed(3)}deg)`;
	};
	const step = (ts: number) => {
		const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
		last = ts;
		const k = 1 - Math.exp(-4 * dt);
		cur = { x: cur.x + (target.x - cur.x) * k, y: cur.y + (target.y - cur.y) * k };
		apply();
		if (Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 0.002) raf = requestAnimationFrame(step);
		else raf = 0;
	};
	const kick = () => {
		if (!raf) {
			last = 0;
			raf = requestAnimationFrame(step);
		}
	};
	const move = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		target = tiltFor(e.clientX, e.clientY, node.getBoundingClientRect());
		kick();
	};
	const leave = () => {
		target = { x: 0, y: 0 };
		kick();
	};

	node.style.willChange = 'transform';
	window.addEventListener('pointermove', move, { passive: true });
	document.documentElement.addEventListener('pointerleave', leave);
	return {
		destroy() {
			cancelAnimationFrame(raf);
			window.removeEventListener('pointermove', move);
			document.documentElement.removeEventListener('pointerleave', leave);
		}
	};
}

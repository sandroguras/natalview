// The close-up ruler stays centred on the active clock, independent of the date range.
export function angleSpan37(days, pinned) {
	return days <= 1.25 ? days : pinned ? 1.25 : 0;
}
export function angleSeek37(center, days, fraction) {
	return center + days * (Math.min(1, Math.max(0, fraction)) - 0.5);
}
export function drawHours37(root, ticks) {
	const f = document.createDocumentFragment();
	for (const { x, label } of ticks) {
		const tick = document.createElement('i');
		tick.style.left = x * 100 + '%';
		if (label) {
			tick.className = 'major37';
			const text = document.createElement('span');
			text.textContent = label;
			text.style.transform = 'translateX(-50%)';
			if (Math.min(x, 1 - x) * root.clientWidth >= label.length * 3.6) tick.append(text);
		}
		f.append(tick);
	}
	root.replaceChildren(f);
}

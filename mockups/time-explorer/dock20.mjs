// Keep the original controls and listeners when switching between dock layouts.
export function dock20($, resize) {
	const dock = $('dock'),
		controls = $('controls20'),
		play = $('play'),
		span = $('span');
	const home = span.parentNode;
	function compact(on) {
		dock.classList.toggle('compact20', on);
		controls.textContent = on ? 'More' : 'Less';
		controls.setAttribute('aria-expanded', String(!on));
		if (on) {
			$('earlier14').before(play);
			$('less13').after(span);
		} else {
			$('next').before(play);
			home.append(span);
		}
	}
	let initial = true;
	try {
		initial = localStorage.getItem('nv-dock20') !== 'full';
	} catch {}
	compact(initial);
	controls.onclick = () => {
		if (dock.classList.contains('fold13')) $('fold13').click();
		const on = !dock.classList.contains('compact20');
		compact(on);
		try {
			localStorage.setItem('nv-dock20', on ? 'compact' : 'full');
		} catch {}
		resize();
	};
}

export function angleDisplay20($, signs, symbols, label, seek) {
	const root = $('angles13'),
		hint = $('hint20');
	let selected = 0;
	const select = $('angle20');
	const rowName = (i) => (i ? 'MC' : 'AC');
	function show(t) {
		const r = selected;
		const band = rows[r].find((b) => b.start <= t && b.end > t);
		if (!band) return;
		hint.textContent = rowName(r) + ' · ' + signs[band.sign] + ' · ' + label(t);
	}
	let rows = [[], []],
		start = 0,
		end = 0,
		jump;
	select.onchange = () => {
		selected = select.selectedIndex;
		show((start + end) / 2);
	};
	for (const direction of [-1, 1]) {
		const button = $(direction === 1 ? 'next20' : 'prev20');
		button.onclick = () => {
			const hit = jump(selected, direction);
			if (!hit) {
				hint.textContent = 'No change within one day';
				return;
			}
			seek(hit.time);
			hint.textContent = rowName(selected) + ' enters ' + signs[hit.sign] + ' · ' + label(hit.time);
		};
	}
	root.addEventListener('pointermove', (e) => {
		if (e.buttons || e.pointerType !== 'mouse') return;
		const rect = root.getBoundingClientRect();
		const row = Number(e.clientY - rect.top > rect.height / 2);
		const t = start + ((end - start) * (e.clientX - rect.left)) / rect.width;
		const band = rows[row].find((b) => b.start <= t && b.end > t);
		if (band) hint.textContent = rowName(row) + ' · ' + signs[band.sign] + ' · ' + label(t);
	});
	root.addEventListener('pointerleave', () => show((start + end) / 2));
	return (bands, find, readonly) => {
		rows = bands;
		jump = find;
		start = rows[0][0].start;
		end = rows[0].at(-1).end;
		$('next20').disabled = $('prev20').disabled = readonly;
		root.replaceChildren();
		rows.forEach((row, k) => {
			for (const b of row) {
				const el = document.createElement('span'),
					size = (b.end - b.start) / (end - start);
				el.style.cssText =
					'top:' +
					k * 26 +
					'px;left:' +
					(100 * (b.start - start)) / (end - start) +
					'%;width:' +
					100 * size +
					'%';
				// Reserve space under the fixed row heading without shifting the time boundaries.
				const obscured = Math.max(0, 29 - (root.clientWidth * (b.start - start)) / (end - start));
				if (size * root.clientWidth - obscured > 14) {
					el.style.paddingLeft = obscured + 'px';
					el.textContent = symbols[b.sign];
				}
				el.title = signs[b.sign] + ' · ' + label(b.start) + ' – ' + label(b.end);
				root.append(el);
			}
			const tag = document.createElement('strong');
			tag.style.top = k * 26 + 'px';
			tag.textContent = rowName(k);
			root.append(tag);
		});
		show((start + end) / 2);
	};
}

// Reuse fixed blocks while scrubbing. Adjacent blocks often split the same sign.
export function angleWindow20(compute) {
	const cache = new Map();
	return (key, center, span, angles) => {
		const first = center - span / 2,
			last = center + span / 2,
			step = span / 2;
		const rows = [[], []];
		for (let i = Math.floor(first / step); i * step < last; i++) {
			const id = [key, span, i].join('/');
			if (!cache.has(id)) {
				const block = compute(i * step, (i + 1) * step, angles);
				if (cache.size >= 10) cache.delete(cache.keys().next().value);
				cache.set(id, block);
			}
			cache.get(id).forEach((bands, k) => {
				for (const band of bands) {
					const start = Math.max(band.start, first),
						end = Math.min(band.end, last);
					if (end <= start) continue;
					const prev = rows[k].at(-1);
					if (prev?.sign === band.sign) prev.end = end;
					else rows[k].push({ start, end, sign: band.sign });
				}
			});
		}
		return rows;
	};
}

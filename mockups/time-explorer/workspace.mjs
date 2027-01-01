// A technique can calculate an event at a different instant from its input date.
export function clock15(pane, shared, override = false) {
	if (!pane) return { time: shared, label: 'Timeline', local: false, readonly: false };
	const natal = pane.method.value === 'Natal' || !!pane.derived21 || !!pane.midpoint29;
	const fixed = !natal && pane.fixed != null;
	const local = !override && (natal || fixed);
	return {
		time: local ? (natal ? pane.at : pane.fixed) : shared,
		local,
		readonly: local && natal,
		label: override
			? 'Shared timeline'
			: pane.kind +
				' · ' +
				(pane.midpoint29
					? 'Midpoint'
					: pane.derived21
						? 'Birth'
						: natal
							? 'Natal'
							: fixed
								? 'Locked'
								: 'Linked') +
				(['Solar return', 'Progressions'].includes(pane.method.value) && !natal ? ' reference' : '')
	};
}

export const slotLabels26 = Object.fromEntries(
	Array.from({ length: 26 }, (_, i) => {
		const letter = String.fromCharCode(65 + i);
		return ['slot' + letter, 'Chart ' + letter];
	})
);
export const planetLabels26 = { sky26: 'Sky at clock', progressed26: 'Progressed planets', ...slotLabels26 };
export const extraLabels24 = {
	sky26: planetLabels26.sky26,
	progressed26: planetLabels26.progressed26,
	gates: 'Human Design gates',
	numerology: 'Numerology',
	chinese: 'Chinese solar months',
	hebrew: 'Hebrew months',
	vedic: 'Vedic mansions',
	tarot: 'Tarot'
};
const wheelLabels24 = {
	houses: 'Houses',
	decans: 'Decans',
	elements: 'Elements',
	modalities: 'Modalities',
	rulers: 'Sign rulers',
	...extraLabels24
};

export function rings15(keys, hasHouses) {
	return [...new Set(keys)].filter(
		(k) =>
			typeof k === 'string' &&
			(Object.hasOwn(wheelLabels24, k) || Object.hasOwn(slotLabels26, k)) &&
			(k !== 'houses' || hasHouses)
	);
}

export function wheelEditor15(panel, p, remember, render, hasHouses, slots = 1, charts) {
	const labels = {
		...wheelLabels24,
		...Object.fromEntries(Object.entries(slotLabels26).slice(0, slots))
	};
	const presets = {
		Minimal: [],
		Comparison: ['houses', 'progressed26', 'sky26'],
		Tarot: ['decans', 'tarot'],
		Classical: ['houses', 'rulers'],
		Elements: ['elements', 'modalities'],
		Calendars: ['gates', 'numerology', 'chinese', 'hebrew'],
		Detailed: ['houses', 'decans', 'rulers', 'elements']
	};
	panel.innerHTML =
		'<div class="top15"><strong>Wheel layers</strong><button aria-label="Close wheel layers">×</button></div><div class="presets15"></div><button class="shape28">◇ European square</button><h3>Chart rings</h3><div class="slot26"><select aria-label="Chart to add"></select><button type="button">Add ring</button><button type="button">Charts</button></div><h3>Inside to outside</h3><div class="order15"></div><h3>Style</h3><div class="style15"></div><button class="reset15">Reset wheel</button>';
	const shape = panel.querySelector('.shape28');
	shape.disabled = !hasHouses || !['Natal', 'Transits'].includes(p.method.value);
	shape.title = shape.disabled ? 'Requires a location and Natal or Transits' : 'Show twelve houses in a square';
	shape.onclick = () => {
		panel.close();
		p.switchView('European square');
	};
	const close = panel.querySelector('button');
	close.onclick = () => panel.close();
	panel.onkeydown = (e) => {
		if (e.key === 'Escape') {
			e.stopPropagation();
			panel.close();
		}
	};
	const order = panel.querySelector('.order15');
	const slot = panel.querySelector('.slot26 select');
	const [add, manage] = panel.querySelectorAll('.slot26 button');
	manage.onclick = () => {
		panel.close();
		charts();
	};
	add.onclick = () => {
		if (slot.value) apply([...chosen(), slot.value]);
	};
	let drag;
	const chosen = () => rings15(p.clean10 ? [] : (p.rings10 ?? ['houses']), hasHouses);
	function apply(keys) {
		remember();
		p.rings10 = rings15(keys, hasHouses);
		p.clean10 = !p.rings10.length;
		refresh();
		render();
	}
	function move(from, to) {
		const keys = chosen();
		if (from === to || from < 0 || to < 0 || from >= keys.length || to >= keys.length) return;
		keys.splice(to, 0, ...keys.splice(from, 1));
		apply(keys);
	}
	function refresh() {
		const keys = chosen();
		const available = Object.keys(slotLabels26)
			.slice(0, slots)
			.filter((k) => !keys.includes(k));
		slot.replaceChildren(...available.map((k) => new Option(labels[k], k)));
		slot.disabled = add.disabled = !available.length;
		order.replaceChildren();
		for (const k of new Set([...keys, ...Object.keys(wheelLabels24)])) {
			const row = document.createElement('div'),
				i = keys.indexOf(k);
			labels[k] ??= slotLabels26[k] + ' · reload via Charts';
			row.innerHTML = '<label><input type="checkbox">' + labels[k] + '</label>';
			const check = row.querySelector('input');
			check.checked = i >= 0;
			check.disabled = k === 'houses' && !hasHouses;
			check.onchange = () => {
				apply(check.checked ? [...keys, k] : keys.filter((x) => x !== k));
				order.querySelector('[data-ring="' + k + '"] input').focus();
			};
			row.dataset.ring = k;
			if (i >= 0) {
				row.draggable = true;
				row.ondragstart = (e) => {
					drag = i;
					e.dataTransfer.setData('text/plain', k);
				};
				row.ondragover = (e) => e.preventDefault();
				row.ondrop = (e) => {
					e.preventDefault();
					if (drag != null) move(drag, i);
					drag = null;
				};
				row.ondragend = () => (drag = null);
				for (const d of [-1, 1]) {
					const b = document.createElement('button');
					b.textContent = d < 0 ? '↑' : '↓';
					b.setAttribute('aria-label', 'Move ' + labels[k] + (d < 0 ? ' inward' : ' outward'));
					b.disabled = i + d < 0 || i + d >= keys.length;
					b.onclick = () => {
						move(i, i + d);
						order.querySelector('[data-ring="' + k + '"] input').focus();
					};
					row.append(b);
				}
			}
			order.append(row);
		}
	}
	for (const [name, keys] of Object.entries(presets)) {
		const b = document.createElement('button');
		b.innerHTML =
			'<svg aria-hidden="true" viewBox="-24 -24 48 48" fill="none" stroke="currentColor">' +
			[8, 12, ...keys.map((_, i) => 15 + i * 2.5)].map((r) => '<circle r="' + r + '"/>').join('') +
			'<path d="M-8 0L6 -5L1 8Z" stroke="var(--metal)"/></svg>' +
			name;
		b.onclick = () => apply(keys);
		panel.querySelector('.presets15').append(b);
	}
	for (const [name, key, min, max] of [
		['Glow', 'glow15', 0, 2],
		['Planet size', 'size15', 0.75, 1.4],
		['Aspect weight', 'weight15', 0.4, 2.5]
	]) {
		const label = document.createElement('label');
		label.innerHTML = name + '<input type="range" min="' + min + '" max="' + max + '" step="0.05">';
		const input = label.querySelector('input');
		input.value = p[key] ?? 1;
		input.onpointerdown = remember;
		input.onkeydown = (e) => {
			if (!e.repeat && e.key.startsWith('Arrow')) remember();
		};
		input.oninput = () => {
			p[key] = +input.value;
			render();
		};
		panel.querySelector('.style15').append(label);
	}
	panel.querySelector('.reset15').onclick = () => {
		apply(['houses']);
		p.glow15 = p.size15 = p.weight15 = 1;
		for (const input of panel.querySelectorAll('input[type=range]')) input.value = 1;
		render();
	};
	refresh();
	if (!panel.open) panel.show();
	close.focus();
}

// Half-day sampling for Sun or Moon sign changes and planetary stations.
export function nextChange15(start, end, state) {
	const first = start + 1 / 86400;
	if (first >= end) return null;
	const initial = state(first);
	for (let a = first; a < end;) {
		let b = Math.min(end, a + 0.5);
		if (state(b) !== initial) {
			for (let k = 0; k < 28; k++) {
				const m = (a + b) / 2;
				if (state(m) === initial) a = m;
				else b = m;
			}
			return b;
		}
		a = b;
	}
	return null;
}

// A compact layer picker stays attached to the pane while its camera changes.
export function layers16(p, number, remember, render, inspect) {
	const root = document.createElement('details');
	root.className = 'layers16';
	const title = document.createElement('summary');
	title.textContent = 'Layers';
	title.setAttribute('aria-label', 'Pane ' + number + ' layers');
	root.append(title);
	p.cv.parentElement.append(root);
	const entries = [];
	const keys = () => rings15(p.clean10 ? [] : (p.rings10 ?? ['houses']), !!p.cusps10);
	for (const [id, label] of Object.entries({
		natal: 'Natal chart',
		points: 'Extra points',
		...wheelLabels24
	})) {
		const b = document.createElement('button');
		b.textContent = label;
		b.onclick = () => {
			remember();
			const next = b.getAttribute('aria-pressed') !== 'true';
			if (id === 'natal') p.overlay16 = next;
			else if (id === 'points') p.points16 = next;
			else {
				p.rings10 = next ? [...keys(), id] : keys().filter((k) => k !== id);
				p.clean10 = !p.rings10.length;
			}
			render();
		};
		entries.push({ id, b });
		root.append(b);
	}
	const read = document.createElement('button');
	read.textContent = 'Inspect rings';
	read.onclick = () => {
		root.open = false;
		title.focus();
		inspect(p);
	};
	root.append(read);
	root.onkeydown = (e) => {
		if (e.key === 'Escape') {
			e.stopPropagation();
			root.open = false;
			title.focus();
		}
	};
	root.onfocusout = (e) => {
		if (!root.contains(e.relatedTarget)) root.open = false;
	};
	return (natal, points) => {
		root.hidden = p.mode > 3;
		if (root.hidden) {
			root.open = false;
			return;
		}
		for (const { id, b } of entries) {
			const single = p.natalOnly || p.report9?.paired === false;
			b.hidden =
				id === 'natal'
					? !!single
					: id === 'points'
						? p.mode !== 3 || !!single || !!p.clean10 || !!p.report9
						: p.mode !== 3 || (id === 'houses' && !p.cusps10);
			b.setAttribute(
				'aria-pressed',
				String(id === 'natal' ? natal : id === 'points' ? points : keys().includes(id))
			);
		}
		read.hidden =
			p.mode !== 3 || !keys().some((k) => Object.hasOwn(extraLabels24, k) || Object.hasOwn(slotLabels26, k));
		root.hidden = entries.every(({ b }) => b.hidden);
	};
}

// Searchable commands come from the live sidebars; starred ones form a quick row.
export function palette14({ left, right, trigger }) {
	const KEY = 'nv14-tools';
	const make = (tag, cls = '', text = '') => {
		const el = document.createElement(tag);
		if (cls) el.className = cls;
		if (text) el.textContent = text;
		if (tag === 'button') el.type = 'button';
		return el;
	};
	let stars = [];
	try {
		const saved = JSON.parse(localStorage.getItem(KEY));
		if (Array.isArray(saved)) stars = [...new Set(saved.filter((v) => typeof v === 'string'))];
	} catch {}

	const quick = make('div');
	quick.id = 'quick14';
	quick.setAttribute('role', 'group');
	quick.setAttribute('aria-label', 'Quick access');
	const chart = [...right.querySelectorAll('h3')].find((h) => h.textContent === 'Chart');
	if (chart) chart.before(quick);
	else right.prepend(quick);

	const dialog = make('dialog'),
		panel = make('div', 'panel14'),
		head = make('div', 'head14'),
		title = make('h2', '', 'Commands'),
		shut = make('button', 'shut14', '×'),
		input = make('input'),
		status = make('p', 'status14'),
		list = make('div', 'list14');
	dialog.id = 'palette14';
	title.id = 'palette14Title';
	list.id = 'palette14List';
	dialog.setAttribute('aria-labelledby', title.id);
	shut.setAttribute('aria-label', 'Close commands');
	input.type = 'text';
	input.placeholder = 'Search commands';
	input.autocomplete = 'off';
	input.spellcheck = false;
	input.enterKeyHint = 'go';
	input.setAttribute('aria-label', 'Search commands');
	input.setAttribute('aria-controls', list.id);
	status.setAttribute('role', 'status');
	head.append(title, shut);
	panel.append(head, input, status, list);
	dialog.append(panel);
	document.body.append(dialog);

	// Read again each time: the sidebar replaces its view buttons on refresh.
	function commands() {
		const found = [];
		for (const root of [left, right]) {
			let heading = 'General';
			for (const el of root.children) {
				if (el === quick) continue;
				if (el.matches('h3')) {
					heading = el.textContent;
					continue;
				}
				const group = el.matches('details') ? el.querySelector('summary').textContent : heading;
				for (const source of el.matches('button') ? [el] : el.querySelectorAll('button')) {
					// The label toggle is skipped too: its name changes, so it cannot be a stable favorite.
					if (source.matches('.pin13, .edge13')) continue;
					const name = (source.getAttribute('aria-label') || source.textContent).trim();
					if (!name) continue;
					const key = source.querySelector('kbd')?.textContent || '';
					found.push({
						name: name === 'Transits' && source.dataset.view ? 'Transits list' : name,
						group,
						source,
						view: source.dataset.view,
						icon: source.firstElementChild?.textContent || '◇',
						key: /^[0-9A-Z]$/.test(key) ? key : '',
						alias: ''
					});
				}
			}
		}
		// Pinned and Recent repeat other entries, so the real group wins.
		const repeat = (c) => c.group === 'Pinned' || c.group === 'Recent';
		const unique = [];
		for (const c of [...found.filter((c) => !repeat(c)), ...found.filter(repeat)]) {
			const same = unique.find((u) => u.name === c.name || (c.view && u.view === c.view));
			if (!same) unique.push(c);
			else if (same.name !== c.name) same.alias = c.name;
		}
		return unique;
	}

	function run(name) {
		const command = commands().find((c) => c.name === name);
		if (dialog.open) dialog.close();
		command?.source.click();
	}

	function drawQuick() {
		const all = commands();
		quick.replaceChildren();
		for (const name of stars) {
			const c = all.find((v) => v.name === name);
			if (!c) continue;
			const b = make('button'),
				icon = make('span', '', c.icon);
			icon.setAttribute('aria-hidden', 'true');
			b.append(icon, make('span', '', name));
			b.onclick = () => run(name);
			quick.append(b);
		}
		quick.hidden = !quick.childElementCount;
	}

	function drawStar(b, name) {
		const on = stars.includes(name);
		b.textContent = on ? '★' : '☆';
		b.setAttribute('aria-pressed', String(on));
	}

	function drawList() {
		const query = input.value.trim().toLowerCase(),
			words = query.split(/\s+/),
			hits = commands().filter((c) => {
				const text = `${c.name} ${c.alias} ${c.group}`.toLowerCase();
				return words.every((w) => text.includes(w));
			}),
			starts = (text) => text.toLowerCase().startsWith(query),
			best = hits.find((c) => starts(c.name) || (c.alias && starts(c.alias))) || hits[0],
			groups = new Map();
		list.replaceChildren();
		for (const c of hits) {
			let box = groups.get(c.group);
			if (!box) {
				box = make('div');
				const h = make('h3', '', c.group);
				h.id = `palette14Group${groups.size}`;
				box.setAttribute('role', 'group');
				box.setAttribute('aria-labelledby', h.id);
				box.append(h);
				groups.set(c.group, box);
				list.append(box);
			}
			const row = make('div', 'row14'),
				b = make('button', 'run14'),
				icon = make('span', 'icon14', c.icon),
				label = make('span', 'label14', c.name),
				star = make('button', 'star14');
			icon.setAttribute('aria-hidden', 'true');
			if (c.alias) label.append(' ', make('small', '', c.alias));
			b.append(icon, label);
			if (c.key) b.append(make('kbd', '', c.key));
			b.classList.toggle('best14', c === best);
			b.onclick = () => run(c.name);
			star.setAttribute('aria-label', `Favorite ${c.name}`);
			drawStar(star, c.name);
			star.onclick = () => {
				stars = stars.includes(c.name) ? stars.filter((v) => v !== c.name) : [...stars, c.name];
				try {
					localStorage.setItem(KEY, JSON.stringify(stars));
				} catch {}
				drawStar(star, c.name);
				drawQuick();
			};
			row.append(b, star);
			box.append(row);
		}
		list.scrollTop = 0;
		status.textContent = hits.length
			? `${hits.length} ${hits.length === 1 ? 'command' : 'commands'}`
			: 'No matching commands';
	}

	function open() {
		if (document.querySelector('dialog[open]')) return;
		input.value = '';
		drawList();
		dialog.showModal();
		input.focus();
	}

	input.oninput = drawList;
	shut.onclick = () => dialog.close();
	dialog.addEventListener('click', (e) => {
		if (e.target === dialog) dialog.close();
	});
	dialog.addEventListener('keydown', (e) => {
		e.stopPropagation();
		if (e.isComposing) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			dialog.close();
		} else if (e.key === 'Enter' && e.target === input) {
			e.preventDefault();
			if (!e.repeat) list.querySelector('.best14')?.click();
		} else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			const items = [...list.querySelectorAll('.run14')],
				at = items.indexOf(e.target.closest('.row14')?.querySelector('.run14'));
			if (e.key === 'ArrowDown') items[Math.min(at + 1, items.length - 1)]?.focus();
			else (items[at - 1] || input).focus();
		}
	});
	document.addEventListener(
		'keydown',
		(e) => {
			if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || e.altKey) return;
			if (e.key.toLowerCase() !== 'p' && e.code !== 'KeyP') return;
			e.preventDefault();
			e.stopPropagation();
			if (e.repeat) return;
			if (dialog.open) dialog.close();
			else open();
		},
		true
	);
	trigger.setAttribute('aria-haspopup', 'dialog');
	trigger.setAttribute('aria-keyshortcuts', 'Control+Shift+P Meta+Shift+P');
	trigger.addEventListener('click', open);
	drawQuick();
	return open;
}

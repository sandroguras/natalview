// The sidebars share the same commands and selection state as the pane menus.
export function controls13({ get, views, open, method, tools, recent, clock }) {
	const left = get('left13'),
		right = get('right13');
	let pins = ['Wheel', '3D Chart', 'Life Tunnel'];
	try {
		const saved = JSON.parse(localStorage.getItem('nv13-pins'));
		if (Array.isArray(saved)) pins = saved.filter((v) => views.includes(v));
	} catch {}
	const compact = () => innerWidth < 1150;
	function toggle(el, on) {
		document.body.classList.toggle(el.id, on);
		get(el.id + 'Toggle').setAttribute('aria-expanded', String(on));
	}
	for (const el of [left, right]) {
		get(el.id + 'Toggle').onclick = () => {
			const show = !document.body.classList.contains(el.id);
			if (compact()) toggle(el === left ? right : left, false);
			toggle(el, show);
			if (show && compact()) el.querySelector('button').focus();
		};
		toggle(el, !compact());
	}
	const close = () => {
		if (compact()) {
			toggle(left, false);
			toggle(right, false);
		}
	};
	matchMedia('(max-width: 1149px)').addEventListener('change', () => {
		for (const el of [left, right]) toggle(el, !compact());
	});
	document.addEventListener('pointerdown', (e) => {
		if (!e.target.closest('.rail13,#left13Toggle,#right13Toggle')) close();
	});
	document.addEventListener('keydown', (e) => {
		if (document.querySelector('dialog[open]')) return;
		if (e.key === 'Escape') {
			if (compact())
				for (const el of [left, right])
					if (document.body.classList.contains(el.id)) get(el.id + 'Toggle').focus();
			close();
			return;
		}
		if (e.metaKey || e.altKey || e.ctrlKey || e.target.closest('input,select,textarea,[contenteditable]')) return;
		const key = e.key.toLowerCase();
		if (key === 'w' || key === 'v') open(key === 'w' ? 'Wheel' : '3D Chart');
		else if (key === '0') tools.home();
		else if (/^[1-9]$/.test(key)) method(+key - 1);
		else return;
		close();
		e.preventDefault();
	});
	function row(root, icon, title, fn, key = '', id = '') {
		const b = document.createElement('button');
		b.type = 'button';
		b.title = title;
		b.setAttribute('aria-label', title);
		const i = document.createElement('span'),
			label = document.createElement('span'),
			kbd = document.createElement('kbd');
		i.textContent = icon;
		label.textContent = title;
		kbd.textContent = key;
		b.append(i, label, kbd);
		if (id) b.dataset.view = id;
		b.onclick = () => {
			close();
			fn();
		};
		root.append(b);
		return b;
	}
	function section(root, title) {
		const h = document.createElement('h3');
		h.textContent = title;
		root.append(h);
	}
	const icons = [
		'◉',
		'◎',
		'◫',
		'⊕',
		'⌂',
		'❀',
		'∿',
		'◠',
		'≋',
		'☷',
		'▦',
		'⇄',
		'☽',
		'◷',
		'◈',
		'⌘',
		'⌁',
		'◐',
		'↻',
		'♄',
		'◌',
		'⋈',
		'⊞',
		'〽',
		'◴',
		'▥',
		'℞',
		'☉',
		'◒'
	];
	function group(root, ids) {
		root.replaceChildren();
		for (const v of ids) {
			const wrap = document.createElement('div');
			root.append(wrap);
			row(
				wrap,
				icons[views.indexOf(v)] || '◇',
				v,
				() => open(v),
				v === 'Wheel' ? 'W' : v === '3D Chart' ? 'V' : '',
				v
			);
			const pin = document.createElement('button');
			pin.className = 'pin13';
			pin.textContent = pins.includes(v) ? '★' : '☆';
			pin.title = (pins.includes(v) ? 'Unpin ' : 'Pin ') + v;
			pin.setAttribute('aria-label', pin.title);
			pin.onclick = () => {
				pins = pins.includes(v) ? pins.filter((x) => x !== v) : [...pins, v];
				try {
					localStorage.setItem('nv13-pins', JSON.stringify(pins));
				} catch {}
				refresh(true);
			};
			wrap.append(pin);
		}
	}
	row(left, '◉', 'My charts', tools.charts, '⌄');
	row(left, '⌂', 'Home', tools.home, '0');
	const dashboard = row(left, '▦', 'Dashboard', tools.dashboard);
	// Present only inside the website, where both open as separate tools.
	if (tools.timing) {
		dashboard.dataset.exit121 = 'dashboard';
		row(left, '◷', 'Timing workspace', tools.timing).dataset.exit121 = 'timing';
	}
	section(left, 'Pinned');
	const starred = document.createElement('section');
	left.append(starred);
	section(left, 'Recent');
	const lately = document.createElement('section');
	left.append(lately);
	section(left, 'Chart techniques');
	const methods = [
		'Natal',
		'Synastry',
		'Composite',
		'Transits',
		'Progressions',
		'Solar arc',
		'Solar return',
		'Davison',
		'Planet returns'
	];
	const methodsUI = methods.map((name, i) =>
		row(left, ['☉', '⚭', '◍', '⇄', '◷', '◔', '↻', '◒', '⟲'][i], name, () => method(i), i + 1)
	);
	section(left, 'Explore');
	const groups = [];
	for (const [name, ids] of Object.entries({
		'Chart views': [0, 1, 2, 3, 4, 9, 10, 14, 15, 19, 22, 65, 66, 67, 68, 77, 78, 95],
		'Life & time': [6, 11, 13, 16, 20, 23, 24, 25, 71, 72, 73, 74, 97],
		'Sky & planets': [
			5, 7, 8, 18, 21, 26, 27, 46, 57, 58, 59, 60, 69, 70, 79, 80, 85, 86, 87, 88, 90, 91, 92, 93, 94, 98, 99,
			100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114
		],
		'Local sky': [30, 31, 32, 33, 34, 35, 49, 50, 51, 52, 53, 54, 55, 56, 96],
		Timing: [42, 43, 44, 45, 115, 116, 117, 118],
		Jyotish: [36, 37, 38, 39, 40, 41],
		'Moon & eclipses': [12, 17, 28, 61, 62, 63, 64, 75, 76, 81, 82, 83, 84, 89]
	})) {
		const d = document.createElement('details'),
			summary = document.createElement('summary'),
			list = document.createElement('section');
		summary.textContent = name;
		d.append(summary, list);
		left.append(d);
		groups.push([list, ids.map((i) => views[i])]);
	}
	const collapse = row(left, '‹', 'Icons only', () => {
		const mini = left.classList.toggle('mini13');
		collapse.firstChild.textContent = mini ? '›' : '‹';
		collapse.title = mini ? 'Show labels' : 'Icons only';
		collapse.setAttribute('aria-label', collapse.title);
	});
	collapse.className = 'edge13';
	for (const [title, entries] of Object.entries({
		Chart: [
			['♙', 'Birth data', 'edit'],
			['△', 'Method', 'method'],
			['☉', 'Zodiac', 'zodiac'],
			['◎', 'Rings', 'rings'],
			['◇', 'European square', 48],
			['⚙', 'View options', 'options'],
			['◐', 'Light / dark', 'theme']
		],
		Read: [
			['☷', 'Positions', 9],
			['⌂', 'Houses', 4],
			['◫', 'Aspects', 10],
			['◈', 'Analysis', 14],
			['⌘', 'Connections', 15],
			['✦', 'Stars', 46],
			['◎', 'Derived charts', 'derived'],
			['▤', 'Reading', 'read']
		],
		Time: [
			['☉', 'Time lords', 42],
			['↗', 'Solar arc directions', 43],
			['◴', 'Primary directions', 116],
			['◫', 'Bounds', 117],
			['◷', 'Rectification', 44],
			['▥', 'Event study', 118],
			['◷', 'Pane clock', 'time'],
			['☽', 'Moon calendar', 'cal'],
			['◒', 'Eclipses', 'eclipses'],
			['⌕', 'Find a moment', 'finder'],
			['◫', 'Match windows', 115]
		],
		Traditions: [
			['▦', 'Calendars', 45],
			['◇', 'Tarot decans', 47],
			['✧', 'Nakshatras', 36],
			['◫', 'Navamsa', 37],
			['◷', 'Vimshottari', 38],
			['◇', 'Drishti', 39],
			['♛', 'Dignities', 40],
			['▦', 'Rashi', 41]
		],
		Workspace: [
			['♙', 'Charts', 'charts'],
			['▧', 'Saved charts', 'saved'],
			['✎', 'Journal', 'journal'],
			['▦', 'Layouts', 'library8'],
			['⇩', 'Export', 'export9'],
			['?', 'Learn', 'help'],
			['☰', 'All views', 'browse9'],
			// Offline, these sit in the dashboard header, which the website does not show.
			...(tools.timing
				? [
						['⊞', 'Aspect matrix', 'matrix'],
						['◈', 'Chart analysis', 'analysis7'],
						['⌂', 'Compare houses', 'compare'],
						['☊', 'Chart points', 'points']
					]
				: [])
		]
	})) {
		const group = document.createElement('details'),
			heading = document.createElement('summary');
		heading.textContent = title;
		group.open = true;
		group.append(heading);
		right.append(group);
		for (const [icon, label, fn] of entries)
			row(
				group,
				icon,
				label,
				typeof fn === 'number' ? () => open(views[fn]) : tools[fn] || (() => get(fn).click()),
				'',
				typeof fn === 'number' ? views[fn] : ''
			);
	}
	let key = '';
	function refresh(force = false) {
		const { view, tech } = clock(),
			latest = recent()
				.filter((v) => !pins.includes(v))
				.slice(0, 4);
		const next = JSON.stringify([pins, latest]);
		if (force || next !== key) {
			group(starred, pins);
			group(lately, latest.length ? latest : ['Year Ring', 'Retrograde Loop'].filter((v) => !pins.includes(v)));
			for (const [list, ids] of groups) group(list, ids);
			key = next;
		}
		for (const b of document.querySelectorAll('.rail13 [data-view]'))
			b.classList.toggle('current13', b.dataset.view === view);
		methodsUI.forEach((b, i) => b.classList.toggle('current13', methods[i] === tech));
	}
	refresh();
	return refresh;
}

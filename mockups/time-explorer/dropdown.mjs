// Long native selects open a compact searchable menu. The select stays in place as the trigger and the
// source of truth, so its value, change handlers and layout rules keep working. Short selects stay native.
const LONG = 8;

export function opensMenu({ key, altKey, ctrlKey, metaKey }, mac) {
	if (ctrlKey || metaKey) return false;
	if (key === 'ArrowDown' || key === 'ArrowUp') return mac || !!altKey;
	return !altKey && (key === ' ' || key === 'Enter' || key === 'F4');
}

export function menuItems(options) {
	return Array.from(options, (option) => {
		const group = option.parentNode?.nodeName === 'OPTGROUP' ? option.parentNode : null;
		return {
			option,
			group,
			label: option.label || option.text || '',
			disabled: !!(option.disabled || group?.disabled),
			hidden: !!(option.hidden || group?.hidden)
		};
	});
}

const fold = (text) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

// Every typed word must appear in the option or its group heading. Order never changes.
export function filterItems(items, query) {
	const words = fold(query).split(/\s+/).filter(Boolean);
	return items.map(({ label, group, hidden }) => {
		const text = fold(label + ' ' + (group?.label ?? ''));
		return !hidden && words.every((word) => text.includes(word));
	});
}

// Returns the next visible enabled index, stopping at either end, or -1 when nothing can be chosen.
export function stepItem(items, shown, from, step) {
	const open = items.flatMap((item, i) => (shown[i] && !item.disabled ? [i] : []));
	if (!open.length) return -1;
	const at = open.indexOf(from);
	if (at < 0) return step < 0 ? open.at(-1) : open[0];
	return open[Math.min(open.length - 1, Math.max(0, at + step))];
}

// Prefers the space below the control, then the larger side. When a phone keyboard leaves
// too little on both sides, the menu covers the control and stays inside the visible area.
export function placeMenu(anchor, view, size, gap = 6, margin = 8, least = 220) {
	const top = view.top + margin,
		bottom = view.top + view.height - margin,
		room = Math.max(0, bottom - top),
		width = Math.min(size.width, view.width - 2 * margin),
		below = bottom - anchor.bottom - gap,
		above = anchor.top - gap - top,
		down = below >= size.height || below >= above,
		height = Math.min(size.height, room, Math.max(down ? below : above, least)),
		y = down ? anchor.bottom + gap : anchor.top - gap - height,
		right = view.left + view.width - margin - width;
	return {
		left: Math.max(view.left + margin, Math.min(anchor.left, right)),
		top: Math.max(top, Math.min(y, bottom - height)),
		width,
		height
	};
}

export function installDropdowns() {
	if (typeof HTMLElement.prototype.showPopover !== 'function') return;
	const mac = /Mac|iP(hone|ad|od)/.test(navigator.platform);
	let menu = null,
		touch = null;

	const longSelect = (target) => {
		const select = target?.closest?.('select');
		return select &&
			!select.multiple &&
			select.size <= 1 &&
			select.options.length > LONG &&
			!select.matches(':disabled')
			? select
			: null;
	};
	const make = (tag, attributes = {}, text = '') => {
		const el = document.createElement(tag);
		for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
		el.textContent = text;
		return el;
	};
	function nameOf(select) {
		const label = select.labels?.[0]?.cloneNode(true);
		for (const control of label?.querySelectorAll('select,input,button') ?? []) control.remove();
		return select.getAttribute('aria-label') || label?.textContent.trim() || select.title || 'Options';
	}
	function view() {
		const v = window.visualViewport;
		return v
			? { left: v.offsetLeft, top: v.offsetTop, width: v.width, height: v.height }
			: { left: 0, top: 0, width: innerWidth, height: innerHeight };
	}

	function close(refocus) {
		if (!menu) return;
		const { select, popup, observer, frame } = menu;
		menu = null;
		cancelAnimationFrame(frame);
		observer.disconnect();
		if (refocus && select.isConnected) select.focus({ preventScroll: true });
		popup.remove();
	}

	function activate(index, scroll) {
		const { rows, list, find, shown } = menu;
		rows[menu.active]?.removeAttribute('data-active');
		menu.active = index;
		const row = rows[index];
		if (!row) {
			find.removeAttribute('aria-activedescendant');
			return;
		}
		row.setAttribute('data-active', '');
		find.setAttribute('aria-activedescendant', row.id);
		if (!scroll) return;
		const top = row.offsetTop,
			end = top + row.offsetHeight;
		if (scroll === 'center') list.scrollTop = top - (list.clientHeight - row.offsetHeight) / 2;
		// The first match also brings its group heading back into view.
		else if (index === shown.indexOf(true)) list.scrollTop = 0;
		else if (top < list.scrollTop) list.scrollTop = top - 4;
		else if (end > list.scrollTop + list.clientHeight) list.scrollTop = end - list.clientHeight + 4;
	}

	function mark() {
		menu.marked = menu.select.selectedIndex;
		menu.rows.forEach((row, i) => row.setAttribute('aria-selected', String(i === menu.marked)));
	}

	function filter(scroll) {
		const { items, rows, list, find, status } = menu,
			query = find.value.trim();
		menu.shown = filterItems(items, query);
		rows.forEach((row, i) => (row.hidden = !menu.shown[i]));
		for (const group of list.querySelectorAll('[role=group]'))
			group.hidden = !group.querySelector('[role=option]:not([hidden])');
		const count = menu.shown.filter(Boolean).length;
		status.textContent = !count ? 'No matches' : query ? count + (count === 1 ? ' match' : ' matches') : '';
		status.toggleAttribute('data-empty', !count);
		const chosen = !query && menu.shown[menu.marked] && !items[menu.marked].disabled;
		activate(chosen ? menu.marked : stepItem(items, menu.shown, -1, 1), scroll);
	}

	function build() {
		const { select, list } = menu;
		menu.items = menuItems(select.options);
		menu.active = -1;
		list.replaceChildren();
		let group = null,
			box = list;
		menu.rows = menu.items.map((item, i) => {
			if (item.group !== group) {
				group = item.group;
				box = list;
				if (group) {
					const heading = make('div', { id: 'pick89-group-' + i, class: 'heading89' }, group.label);
					box = make('div', { role: 'group', 'aria-labelledby': heading.id });
					box.append(heading);
					list.append(box);
				}
			}
			const row = make('div', { role: 'option', id: 'pick89-' + i }, item.label);
			if (item.disabled) row.setAttribute('aria-disabled', 'true');
			if (item.option.title) row.title = item.option.title;
			box.append(row);
			return row;
		});
		mark();
	}

	function place() {
		const { select, popup, size } = menu,
			rect = select.getBoundingClientRect(),
			area = view(),
			key = [rect.left, rect.top, rect.bottom, area.left, area.top, area.width, area.height].join();
		if (key === menu.key) return;
		menu.key = key;
		for (const [name, value] of Object.entries(placeMenu(rect, area, size))) popup.style[name] = value + 'px';
	}

	// Follows the control through scrolling, keyboards and redraws while the menu is open.
	function follow() {
		if (!menu) return;
		if (!longSelect(menu.select) || !menu.select.getClientRects().length || !menu.popup.isConnected)
			return close(false);
		if (menu.select.selectedIndex !== menu.marked) mark();
		place();
		menu.frame = requestAnimationFrame(follow);
	}

	function choose(index) {
		const { select, items, byTouch } = menu,
			option = items[index]?.option;
		if (!option || option.disabled || option.parentNode?.disabled) return;
		close(!byTouch);
		const next = option.index;
		if (!select.isConnected || select.options[next] !== option || select.selectedIndex === next) return;
		select.selectedIndex = next;
		select.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
		select.dispatchEvent(new Event('change', { bubbles: true }));
	}

	function open(select, byTouch = false) {
		close(false);
		// iOS can show its own picker when a select gains focus, so touch goes straight to Find.
		if (!byTouch) select.focus({ preventScroll: true });
		const name = nameOf(select),
			popup = make('div', { id: 'pick89', popover: 'manual' }),
			find = make('input', {
				type: 'text',
				role: 'combobox',
				placeholder: 'Find',
				'aria-label': 'Find in ' + name,
				'aria-autocomplete': 'list',
				'aria-expanded': 'true',
				'aria-controls': 'pick89-list',
				autocomplete: 'off',
				autocapitalize: 'none',
				spellcheck: 'false'
			}),
			list = make('div', { id: 'pick89-list', role: 'listbox', 'aria-label': name, tabindex: '-1' }),
			status = make('p', { role: 'status' });
		popup.append(find, list, status);
		const observer = new MutationObserver(() => {
			if (!menu || !longSelect(select)) return close(false);
			// A redraw can refill the options. Keep the reader's place in the list.
			const label = menu.items[menu.active]?.label,
				scroll = list.scrollTop;
			build();
			filter();
			const kept = menu.items.findIndex((item, i) => menu.shown[i] && !item.disabled && item.label === label);
			if (kept >= 0) activate(kept);
			list.scrollTop = scroll;
		});
		menu = { select, popup, find, list, status, observer, byTouch, active: -1 };
		build();
		// The page behind a modal dialog is inert, so the menu belongs inside the dialog.
		(select.closest('dialog') ?? document.body).append(popup);
		popup.style.minWidth = select.getBoundingClientRect().width + 'px';
		popup.showPopover();
		// Keep the opening size while filtering so the search field never moves.
		menu.size = { width: popup.offsetWidth, height: popup.offsetHeight };
		popup.style.minWidth = '0';
		popup.style.maxWidth = 'none';
		place();
		filter('center');
		find.focus({ preventScroll: true });
		observer.observe(select, { childList: true });
		find.addEventListener('input', () => filter('nearest'));
		popup.addEventListener('mousedown', (e) => {
			if (e.target !== find) e.preventDefault();
		});
		popup.addEventListener('pointermove', (e) => {
			const index = menu?.rows.indexOf(e.target.closest('[role=option]')) ?? -1;
			if (index >= 0 && index !== menu.active && !menu.items[index].disabled) activate(index);
		});
		popup.addEventListener('click', (e) => {
			const index = menu?.rows.indexOf(e.target.closest('[role=option]')) ?? -1;
			if (index >= 0) choose(index);
		});
		// Nothing inside the menu should reach chart gestures, form resets or rail handlers.
		for (const type of [
			'pointerdown',
			'pointermove',
			'pointerup',
			'mousedown',
			'mouseup',
			'click',
			'dblclick',
			'input',
			'change',
			'keypress',
			'keyup',
			'wheel',
			'touchstart',
			'touchmove',
			'touchend'
		])
			popup.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
		menu.frame = requestAnimationFrame(follow);
	}

	function menuKey(e) {
		if (e.isComposing || e.ctrlKey || e.metaKey) return;
		const { items, shown, active, find } = menu;
		if (e.key === 'Tab') return close(true);
		if (e.key === 'Escape' || (e.altKey && e.key === 'ArrowUp')) {
			e.preventDefault();
			return close(true);
		}
		// Holding the key that opened the menu must not type into it or choose a row.
		if (e.repeat && (e.key === 'Enter' || (e.key === ' ' && !find.value))) return e.preventDefault();
		if (e.key === 'Enter') {
			e.preventDefault();
			return choose(active);
		}
		const step = { ArrowDown: 1, ArrowUp: -1, PageDown: LONG, PageUp: -LONG }[e.key],
			edge = find.value ? undefined : { Home: -Infinity, End: Infinity }[e.key];
		if (step === undefined && edge === undefined) return;
		e.preventDefault();
		activate(stepItem(items, shown, active, step ?? edge), 'nearest');
	}

	// Capture on window runs before every page shortcut.
	window.addEventListener(
		'keydown',
		(e) => {
			if (menu && (menu.popup.contains(e.target) || e.key === 'Escape')) {
				e.stopImmediatePropagation();
				return menuKey(e);
			}
			const select = longSelect(e.target);
			if (!select || !opensMenu(e, mac)) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			open(select);
		},
		true
	);
	window.addEventListener(
		'pointerdown',
		(e) => {
			if (menu && !menu.popup.contains(e.target) && !menu.select.contains(e.target)) close(!menu.byTouch);
		},
		true
	);
	window.addEventListener(
		'focusin',
		(e) => {
			if (menu && !menu.popup.contains(e.target) && e.target !== menu.select) close(false);
		},
		true
	);
	const toggle = (e, select, byTouch) => {
		e.preventDefault();
		if (menu?.select === select) close(!byTouch);
		else open(select, byTouch);
	};
	// Cancelling mousedown keeps the native list closed. pointerdown still reaches the panes.
	window.addEventListener(
		'mousedown',
		(e) => {
			const select = e.button === 0 && longSelect(e.target);
			if (select) toggle(e, select, false);
		},
		true
	);
	// A tap is handled on release, so a swipe that starts on a control still scrolls the page.
	window.addEventListener(
		'touchstart',
		(e) => {
			const [point] = e.touches;
			touch = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
		},
		{ capture: true, passive: true }
	);
	window.addEventListener(
		'touchend',
		(e) => {
			const start = touch,
				[point] = e.changedTouches,
				select = start && e.cancelable && longSelect(e.target);
			touch = null;
			if (select && Math.hypot(point.clientX - start.x, point.clientY - start.y) < 10) toggle(e, select, true);
		},
		{ capture: true, passive: false }
	);
	window.addEventListener('blur', () => close(!menu?.byTouch));
}

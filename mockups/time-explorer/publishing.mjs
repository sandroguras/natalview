// Keep this boundary independent of the chart library. A sheet contains only the
// view label, visible captions, chart pixels and reading rows, never a session record.
export function csv18(items) {
	const field = (value) => {
		const text = String(value ?? '')
			.replace(/\s+/gu, ' ')
			.trim();
		const safe = /^[=+@-]/u.test(text) ? "'" + text : text;
		return '"' + safe.replaceAll('"', '""') + '"';
	};
	const table = [['Pane', 'View', 'Caption', 'Row', 'Label', 'Value', 'Detail']];
	items.forEach(({ title, caption, cells }, i) => {
		(cells.length ? cells : [[]]).forEach((values, j) => {
			const [label = '', value = '', ...extra] = values;
			table.push([i + 1, title, caption, j + 1, label, value, extra.join(' · ')]);
		});
	});
	return '\ufeff' + table.map((row) => row.map(field).join(',')).join('\r\n') + '\r\n';
}

export function rows18(root) {
	const clean = (text) => text.replace(/\s+/gu, ' ').trim();
	const parts = (node) => Array.from(node.childNodes, (n) => clean(n.textContent)).filter(Boolean);
	// An aspect matrix contains many empty cells. The button title includes
	// both endpoints, the angle and orb, which also makes sense off the grid.
	if (root.querySelector('table button[title]'))
		return Array.from(root.querySelectorAll('table button[title]'), (b) => b.title.split(' · '));
	const rows = [];
	function visit(el) {
		if (
			el.hidden ||
			el.matches(
				'[data-trial]:not(.data7 > button),.head22,.week22,.prefs22,.steps17,.lord17-nav,[data-compare17],.square16,svg,canvas,style,script'
			)
		)
			return;
		if (el.matches('.lord17-house')) {
			rows.push([el.getAttribute('aria-label'), el.hasAttribute('aria-current') ? 'Active' : '']);
			return;
		}
		if (el.matches('button,h2,h3,h4,p,li,tr,.lord17-core,.trial17>div')) {
			const values = parts(
				el.matches('li') && el.firstElementChild?.matches('button') ? el.firstElementChild : el
			);
			if (values.length) rows.push(values);
			return;
		}
		for (const node of el.childNodes) {
			if (node.nodeType === 1) visit(node);
			else if (node.nodeType === 3 && clean(node.textContent)) rows.push([clean(node.textContent)]);
		}
	}
	visit(root);
	return rows;
}

export function planetRows18(points, houses, names, signs, derived) {
	return points
		.slice(0, 10)
		.map(({ lon, speed }, i) => [
			names[i],
			lon.toFixed(6) + '°',
			signs[Math.floor(lon / 30)],
			...(houses ? ['House ' + houses[i]] : []),
			...(derived ? [] : [speed < 0 ? 'Retrograde' : 'Direct'])
		]);
}

export function download18(blob, extension) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.download = 'NatalView-V30.' + extension;
	a.href = url;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function print18(items) {
	const root = document.createElement('div');
	root.id = 'reportPrint18';
	for (const item of items) {
		const page = document.createElement('section');
		root.append(page);
		const add = (tag, text) => {
			const node = document.createElement(tag);
			node.textContent = text;
			page.append(node);
			return node;
		};
		add('h2', 'NatalView · ' + item.title);
		add('p', item.caption);
		if (item.canvas) {
			const copy = add('canvas', '');
			copy.width = item.canvas.width;
			copy.height = item.canvas.height;
			copy.getContext('2d').drawImage(item.canvas, 0, 0);
		} else {
			const table = add('table', '');
			for (const fields of item.cells) {
				const row = table.insertRow();
				const [first, ...rest] = fields;
				row.insertCell().textContent = first;
				row.insertCell().textContent = rest.join(' · ');
			}
		}
	}
	document.body.append(root);
	try {
		window.print();
	} finally {
		root.remove();
	}
}

export function probe18(p, number, { names, glyph, signs, degrees, remember, render, choose }) {
	const box = document.createElement('div');
	box.className = 'probe18';
	box.hidden = true;
	box.innerHTML =
		'<button aria-label="Previous planet">‹</button><button class="read18"></button><button aria-label="Next planet">›</button><button aria-label="Close planet strip">×</button>';
	p.cv.parentElement.append(box);
	const [prev, read, next, close] = box.querySelectorAll('button');
	const toggle = document.createElement('button');
	toggle.textContent = '◎';
	toggle.title = 'Planet strip';
	toggle.setAttribute('aria-label', 'Pane ' + number + ' planet strip');
	p.caption.before(toggle);
	function show(open) {
		remember();
		p.strip18 = open;
		render();
		(open ? read : toggle).focus();
	}
	toggle.onclick = () => show(!p.strip18);
	close.onclick = () => show(false);
	box.onkeydown = (e) => {
		if (e.key === 'Escape') {
			e.stopPropagation();
			show(false);
		}
	};
	let current = 0;
	const pick = (delta) => {
		p.probe18 = (current + delta + 10) % 10;
		render();
	};
	prev.onclick = () => pick(-1);
	next.onclick = () => pick(1);
	read.onclick = () => {
		p.probe18 = undefined;
		choose(current);
	};
	return (selected) => {
		toggle.hidden = p.cv.hidden;
		toggle.setAttribute('aria-expanded', String(!!p.strip18));
		box.hidden = toggle.hidden || !p.strip18;
		if (box.hidden) return;
		current = p.probe18 ?? (selected >= 0 && selected < 10 ? selected : 0);
		if (!Number.isInteger(current) || current < 0 || current > 9) current = 0;
		const { lon, speed } = p.sky10[current];
		const text =
			names[current] +
			' · ' +
			degrees(lon % 30) +
			' ' +
			signs[Math.floor(lon / 30)] +
			(speed < 0 ? ' ℞' : '') +
			(p.cusps10 ? ' · H' + p.cusps10[current] : '');
		read.textContent = glyph[current] + ' ' + text;
		read.title = text;
		read.setAttribute('aria-label', (current === selected ? 'Clear ' : 'Highlight ') + text);
		read.setAttribute('aria-pressed', String(current === selected));
		read.style.color = p.palette10[current];
	};
}

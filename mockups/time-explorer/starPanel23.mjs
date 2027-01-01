export function locate23(sw, star, jd, flags) {
	const v = sw.apparentStar ? sw.apparentStar(star.id, jd, flags) : sw.fixstar2_ut(',' + star.id, jd, flags);
	if (!v || !Number.isFinite(v[0]) || !Number.isFinite(v[1])) return null;
	return { ...star, lon: v[0], lat: v[1] };
}

export function starPanel23(p, { stars, points, names, rank, format, choose }) {
	const root = p.data;
	root.innerHTML = `<div class="filters23">
 <input type="search" placeholder="Find a star or designation" aria-label="Search fixed stars">
 <select aria-label="Sort fixed stars"><option value="closest">Closest</option><option value="magnitude">Brightest</option><option value="longitude">Zodiac order</option></select>
 <select aria-label="Star contact orb"><option value="0.5">0.5° orb</option><option value="1">1° orb</option><option value="2">2° orb</option><option value="3">3° orb</option></select>
 <label><input type="checkbox"> Contacts only</label></div>
 <div class="chosen23" hidden></div><div class="summary23" role="status"></div><div class="stars23"></div>`;
	const [input, only] = root.querySelectorAll('input');
	const [sort, orb] = root.querySelectorAll('select');
	const list = root.querySelector('.stars23');
	const summary = root.querySelector('.summary23');
	const chosen = root.querySelector('.chosen23');
	function details() {
		const star = stars.find((s) => s.id === p.star23);
		chosen.hidden = !star;
		if (!star) return;
		const [r] = rank([star], points);
		chosen.innerHTML = '<b></b><small></small><small></small><button aria-label="Clear selected star">×</button>';
		const [name, position, contact, clear] = chosen.children;
		name.textContent = '✦ ' + star.name + ' · ' + star.id;
		position.textContent = format(star.lon) + ' · Latitude ' + star.lat.toFixed(2) + '°';
		contact.textContent = 'Closest in longitude · ' + names[r.index] + ' ' + r.gap.toFixed(2) + '°';
		clear.onclick = () => {
			choose(null);
			draw();
			input.focus();
		};
	}
	input.value = p.query23 || '';
	sort.value = p.sort23 || 'closest';
	orb.value = String(p.orb23 || 1);
	if (!orb.value) orb.value = '1';
	only.checked = !!p.only23;
	function draw() {
		details();
		const rows = rank(stars, points, {
			query: input.value,
			sort: sort.value,
			orb: Number(orb.value),
			contactsOnly: only.checked
		});
		summary.textContent =
			rows.length +
			' of ' +
			stars.length +
			' stars · ' +
			rows.filter((r) => r.hit).length +
			' longitude contacts';
		p.rows23 = rows.map((r) => [
			r.name + ' (' + r.id + ')',
			format(r.lon),
			'Latitude ' + r.lat.toFixed(2) + '° · mag ' + r.mag.toFixed(2),
			names[r.index] + ' · ' + r.gap.toFixed(2) + '°'
		]);
		list.replaceChildren();
		if (!rows.length) list.textContent = 'No matches. Try another name or widen the orb.';
		const visible = rows.slice(0, p.limit23 || 40);
		for (const row of visible) {
			const b = document.createElement('button');
			b.type = 'button';
			b.dataset.star23 = row.id;
			b.setAttribute('aria-pressed', String(row.id === p.star23));
			b.classList.toggle('hit23', row.hit);
			b.innerHTML = '<span aria-hidden="true">✦</span><b></b><small></small><strong></strong><small></small>';
			const [symbol, name, designation, lon, contact] = b.children;
			symbol.style.fontSize = Math.max(12, 24 - 2 * row.mag) + 'px';
			name.textContent = row.name;
			designation.textContent = row.id + ' · mag ' + row.mag.toFixed(2);
			lon.textContent = format(row.lon);
			contact.textContent = names[row.index] + ' · ' + row.gap.toFixed(2) + '°';
			b.title =
				'Ecliptic latitude ' +
				row.lat.toFixed(2) +
				'°' +
				(row.aliases.length ? ' · ' + row.aliases.join(', ') : '');
			b.onclick = () => {
				choose(p.star23 === row.id ? null : row);
				details();
				for (const item of list.querySelectorAll('[data-star23]'))
					item.setAttribute('aria-pressed', String(p.star23 === item.dataset.star23));
			};
			list.append(b);
		}
		if (visible.length < rows.length) {
			const more = document.createElement('button');
			more.textContent = 'Show more stars';
			more.onclick = () => {
				p.limit23 = visible.length + 40;
				draw();
				list.children[visible.length]?.focus();
			};
			list.append(more);
		}
	}
	input.oninput =
		sort.onchange =
		orb.onchange =
		only.onchange =
			() => {
				p.query23 = input.value;
				p.sort23 = sort.value;
				p.orb23 = +orb.value;
				p.only23 = only.checked;
				p.limit23 = 40;
				draw();
			};
	draw();
}

export function mark23(star, { proj, line, label, dot, ink, gold, bg, W, H, radius }) {
	const [x, y] = proj(star.lon, radius);
	const [a, b] = proj(star.lon, radius - 0.14);
	line(
		[
			[a, b],
			[x, y]
		],
		gold,
		1.5
	);
	dot(x, y, 9, bg);
	label('✦', x, y, gold, '20px Georgia');
	const text = star.name;
	const xc = Math.min(W - 60, Math.max(60, x));
	const yc = y < H / 2 ? y - 19 : y + 19;
	if (W > 300 && yc > 10 && yc < H - 10 && Math.abs(y - H / 2) > H * 0.24)
		label(text, xc, yc, ink, 'bold 13px Instrument');
	return {
		x,
		y,
		r: 12,
		text: text + ' · ' + star.lon.toFixed(2) + '° longitude · ' + star.lat.toFixed(2) + '° latitude',
		star23: star.id
	};
}

export function nearby19(records, time, radius) {
	return records
		.filter((r) => Math.abs(r.time - time) <= radius)
		.sort((a, b) => Math.abs(a.time - time) - Math.abs(b.time - time) || b.time - a.time);
}

export function journalPanel19(root, store, { tags, time, clock, visit, refresh, near }) {
	const stamp = (t) => new Date(t).toISOString().slice(0, 19);
	const range = (t) => t >= Date.parse('1801-01-01') && t <= Date.parse('2397-12-31T23:59Z');
	root.innerHTML = `<p id="source19"></p><div class="search19"><input type="search" placeholder="Search notes" aria-label="Search journal"><select aria-label="Filter category"><option value="">All categories</option></select><button id="new19">New entry</button></div>
 <p role="alert"></p><div id="body19"></div>`;
	const find = (q) => root.querySelector(q);
	const body = find('#body19'),
		search = find('input'),
		filter = find('select'),
		error = find('[role=alert]'),
		bar = find('.search19');
	for (const tag of tags) filter.add(new Option(tag, tag));
	const source = find('#source19');
	const action = (parent, text, fn) => {
		const b = document.createElement('button');
		b.type = 'button';
		b.textContent = text;
		b.onclick = fn;
		parent.append(b);
		return b;
	};
	const run = (fn) => {
		error.textContent = '';
		try {
			fn();
		} catch (e) {
			error.textContent = e.message;
		}
	};
	function edit(record) {
		bar.hidden = true;
		source.textContent = record ? 'Edit entry' : clock + ' · New entry';
		body.innerHTML = `<form>
 <label>Title<input name="title" required maxlength="90" autocomplete="off"></label>
 <label>Event time in UTC<input name="time" type="datetime-local" step="1" min="1801-01-01T00:00" max="2397-12-31T23:59" required></label>
 <label>Category<select name="tag"></select></label>
 <label>Notes<textarea name="note" rows="5" maxlength="4000"></textarea></label>
 <small>Entries are stored unencrypted in this browser profile. Anyone with profile access can read them. Entries are independent of saved charts.</small>
 <div class="actions19"><button type="submit">Save entry</button></div></form>`;
		const form = find('form'),
			fields = form.elements;
		for (const tag of tags) fields.tag.add(new Option(tag, tag));
		fields.title.value = record?.title ?? '';
		fields.tag.value = record?.tag ?? tags[0];
		fields.time.value = stamp(record?.time ?? time);
		fields.note.value = record?.note ?? '';
		action(find('.actions19'), 'Cancel', list);
		form.onsubmit = (e) => {
			e.preventDefault();
			run(() => {
				const t = Date.parse(fields.time.value + 'Z');
				if (!range(t)) throw Error('Choose a time within the timeline.');
				store.save(
					{
						id: record?.id,
						time: t,
						title: fields.title.value,
						note: fields.note.value,
						tag: fields.tag.value
					},
					record?.revision
				);
				refresh();
				clear();
				list();
			});
		};
		fields.title.focus();
	}
	function clear() {
		near = null;
		search.value = '';
		filter.value = '';
	}
	function list() {
		bar.hidden = false;
		body.replaceChildren();
		source.textContent = clock + ' · ' + stamp(time).replace('T', ' ') + ' UTC';
		run(() => {
			const all = store.list(search.value, filter.value);
			const entries = near ? nearby19(all, near.time, near.radius) : all;
			if (near)
				action(body, 'Show all entries', () => {
					clear();
					list();
				});
			if (!entries.length) {
				const empty = document.createElement('p');
				empty.textContent =
					near || search.value || filter.value
						? 'No matching entries.'
						: 'Keep a dated observation or life event here. Select a diamond on the timeline to revisit it.';
				body.append(empty);
			}
			for (const r of entries) {
				const row = document.createElement('article');
				row.innerHTML = '<small></small><h3></h3><p></p><div class="actions19"></div>';
				row.querySelector('small').textContent = r.tag + ' · ' + stamp(r.time).replace('T', ' ') + ' UTC';
				row.querySelector('h3').textContent = r.title;
				row.querySelector('p').textContent = r.note;
				const buttons = row.lastChild;
				action(buttons, 'Go to time', () => visit(r.time)).disabled = !range(r.time);
				action(buttons, 'Edit', () => edit(r));
				action(buttons, 'Delete', () => {
					buttons.replaceChildren();
					action(buttons, 'Cancel', list).focus();
					action(buttons, 'Delete permanently', () =>
						run(() => {
							store.remove(r.id, r.revision);
							refresh();
							list();
						})
					);
				});
				body.append(row);
			}
		});
	}
	find('#new19').onclick = () => edit();
	search.oninput = filter.onchange = list;
	list();
}

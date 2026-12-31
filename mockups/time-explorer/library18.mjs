// library18.mjs
export const LIBRARY_KEY18 = 'nv-library18';
export const NAME_MAX18 = 60;
const ERRORS = {
	blocked: 'This browser is not allowing access to saved charts.',
	corrupt: 'The saved library cannot be read. Nothing has been overwritten.',
	write: 'Not saved. Browser storage is full or blocked. Your saved charts are unchanged.',
	name: `Enter a name of 1 to ${NAME_MAX18} characters.`,
	taken: 'That name is already in use. Choose another name.',
	chart: 'Check the birth date, time, time zone and coordinates before saving.',
	missing: 'That chart is no longer in the library.'
};
function realDate(text) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
	const date = new Date(`${text}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}
function realZone(zone) {
	if (!zone || zone.length > 64) return false;
	try {
		new Intl.DateTimeFormat('en', { timeZone: zone });
		return true;
	} catch {
		return false;
	}
}
const coordinate = (text, limit) => /^[+-]?\d+(\.\d+)?$/.test(text) && Math.abs(Number(text)) <= limit;
export function cleanName18(value) {
	const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
	return name.length <= NAME_MAX18 ? name : '';
}
export function cleanData18(raw) {
	if (!raw || typeof raw !== 'object') return null;
	const data = {};
	for (const key of ['bd', 'bt', 'zone', 'lat', 'lng']) {
		if (typeof raw[key] !== 'string') return null;
		data[key] = raw[key].trim();
	}
	if (!realDate(data.bd) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.bt) || !realZone(data.zone)) return null;
	const blank = !data.lat && !data.lng;
	return blank || (coordinate(data.lat, 90) && coordinate(data.lng, 180)) ? data : null;
}
export function cleanRecord18(raw, validBirth) {
	const data = cleanData18(raw?.data);
	const name = cleanName18(raw?.name);
	if (!data || !name || typeof raw.id !== 'string' || !raw.id || !Number.isFinite(raw.birth)) return null;
	try {
		if (validBirth(raw.birth, { ...data }) !== true) return null;
	} catch {
		return null;
	}
	return { id: raw.id, name, favorite: raw.favorite === true, birth: raw.birth, data };
}
export function readLibrary18(storage, validBirth) {
	const state = { records: [], unreadable: [], error: '' };
	let text, list;
	try {
		text = storage.getItem(LIBRARY_KEY18);
	} catch {
		return { ...state, error: 'blocked' };
	}
	if (text === null || text === undefined) return state;
	try {
		list = JSON.parse(text);
	} catch {
		return { ...state, error: 'corrupt' };
	}
	if (!Array.isArray(list)) return { ...state, error: 'corrupt' };
	const ids = new Set();
	for (const raw of list) {
		const record = cleanRecord18(raw, validBirth);
		if (!record || ids.has(record.id)) state.unreadable.push(raw);
		else {
			ids.add(record.id);
			state.records.push(record);
		}
	}
	return state;
}
function write(storage, list) {
	try {
		storage.setItem(LIBRARY_KEY18, JSON.stringify(list));
		return true;
	} catch {
		return false;
	}
}
// Reads again before every write, so changes from another tab and unreadable entries are kept.
export function updateLibrary18(storage, validBirth, change) {
	const state = readLibrary18(storage, validBirth);
	if (state.error) return { ok: false, error: state.error, state };
	const next = change(state.records);
	if (next.error) return { ok: false, error: next.error, state };
	if (!write(storage, [...next.records, ...state.unreadable])) return { ok: false, error: 'write', state };
	return { ok: true, error: '', state: { ...state, records: next.records } };
}
export function discardUnreadable18(storage, validBirth) {
	const state = readLibrary18(storage, validBirth);
	if (state.error === 'blocked') return { ok: false, error: 'blocked', state };
	if (!write(storage, state.records)) return { ok: false, error: 'write', state };
	return { ok: true, error: '', state: { records: state.records, unreadable: [], error: '' } };
}
const taken = (records, name, id) =>
	records.some((item) => item.id !== id && item.name.toLowerCase() === name.toLowerCase());
export function addRecord18(records, { id, name, chart }, validBirth) {
	const label = cleanName18(name);
	if (!label) return { error: 'name' };
	if (taken(records, label)) return { error: 'taken' };
	const record = cleanRecord18({ id, name: label, birth: chart?.birth, data: chart?.data }, validBirth);
	return record ? { records: [...records, record] } : { error: 'chart' };
}
export function renameRecord18(records, id, name) {
	const label = cleanName18(name);
	if (!records.some((item) => item.id === id)) return { error: 'missing' };
	if (!label) return { error: 'name' };
	if (taken(records, label, id)) return { error: 'taken' };
	return { records: records.map((item) => (item.id === id ? { ...item, name: label } : item)) };
}
export function favoriteRecord18(records, id, favorite) {
	if (!records.some((item) => item.id === id)) return { error: 'missing' };
	return { records: records.map((item) => (item.id === id ? { ...item, favorite } : item)) };
}
export function removeRecord18(records, id) {
	const left = records.filter((item) => item.id !== id);
	return left.length === records.length ? { error: 'missing' } : { records: left };
}
export function searchRecords18(records, query) {
	const words = query.trim().toLowerCase().split(/\s+/);
	return records
		.filter(({ name, data }) =>
			words.every((word) => `${name} ${data.bd} ${data.zone}`.toLowerCase().includes(word))
		)
		.sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name, 'en'));
}
// Returns { refresh(charts) }: call it when the session charts change.
export function library18({ root, charts, storage, onOpen, validBirth }) {
	const doc = root.ownerDocument;
	const el = (tag, props = {}, ...kids) => {
		const node = doc.createElement(tag);
		for (const [key, value] of Object.entries(props)) {
			if (key.includes('-') || key === 'role') node.setAttribute(key, value);
			else node[key] = value;
		}
		node.append(...kids);
		return node;
	};
	let session = [],
		mode = null,
		state = readLibrary18(storage, validBirth);
	const targets = new Map();
	const button = (text, key, onclick, props = {}) => {
		const node = el('button', { type: 'button', onclick, ...props }, text);
		targets.set(key, node);
		return node;
	};
	const slot = el('select');
	const label = el('input', { type: 'text', maxLength: NAME_MAX18, autocomplete: 'off' });
	const agree = el('input', { type: 'checkbox' });
	const save = el('button', { type: 'submit' }, 'Save chart');
	const form = el(
		'form',
		{ className: 'library18-form', noValidate: true },
		el('label', {}, 'Current chart', slot),
		el('label', {}, 'Save as', label),
		el('label', { className: 'library18-check' }, agree, 'Store this chart unencrypted in this browser'),
		save
	);
	const search = el('input', { type: 'search', autocomplete: 'off' });
	const heading = el('h3', { tabIndex: -1 }, 'Browse charts');
	const notice = el('div'),
		empty = el('p'),
		list = el('ul', { role: 'list' });
	const status = el('p', { className: 'library18-status', role: 'status' });
	const say = (text) => {
		status.textContent = text;
	};
	const focus = (key) => (targets.get(key) || heading).focus();
	const setMode = (next, key) => {
		mode = next;
		say('');
		render();
		focus(key);
	};
	const commit = (change, done) => {
		const result = updateLibrary18(storage, validBirth, change);
		state = result.state;
		say(result.ok ? done : ERRORS[result.error]);
		return result.ok;
	};
	function renderNotice() {
		notice.replaceChildren();
		const count = state.unreadable.length;
		if (state.error || count)
			notice.append(
				el(
					'p',
					{},
					state.error
						? ERRORS[state.error]
						: `${count} unreadable entries. They are hidden and kept in storage until you erase them.`
				)
			);
		if (state.error !== 'corrupt' && !count) return;
		if (mode?.type !== 'discard') {
			notice.append(button('Erase unreadable data', 'discard', () => setMode({ type: 'discard' }, 'keep')));
			return;
		}
		notice.append(
			el('p', {}, 'Erase it permanently? This cannot be undone.'),
			el(
				'div',
				{ className: 'library18-actions' },
				button('Keep', 'keep', () => setMode(null, 'discard')),
				button('Erase permanently', 'erase', () => {
					const result = discardUnreadable18(storage, validBirth);
					state = result.state;
					mode = null;
					render();
					focus('heading');
					say(result.ok ? 'Unreadable data erased.' : ERRORS[result.error]);
				})
			)
		);
	}
	function open(id) {
		state = readLibrary18(storage, validBirth);
		const found = state.records.find((item) => item.id === id);
		if (!found) {
			render();
			focus('heading');
			say(ERRORS[state.error || 'missing']);
			return;
		}
		say('');
		try {
			onOpen({ name: found.name, birth: found.birth, data: { ...found.data } });
		} catch {
			say(`“${found.name}” could not be opened.`);
		}
	}
	function controls({ id, name, favorite }) {
		const cancel = (type) => button('Cancel', `cancel:${id}`, () => setMode(null, `${type}:${id}`));
		if (mode?.id === id && mode.type === 'rename') {
			const input = el('input', { type: 'text', maxLength: NAME_MAX18, autocomplete: 'off', value: mode.draft });
			input.oninput = () => {
				mode.draft = input.value;
			};
			targets.set(`input:${id}`, input);
			return el(
				'form',
				{
					className: 'library18-form',
					noValidate: true,
					onsubmit: (event) => {
						event.preventDefault();
						const ok = commit((records) => renameRecord18(records, id, input.value), 'Chart renamed.');
						if (ok) mode = null;
						render();
						focus(ok ? `rename:${id}` : `input:${id}`);
					}
				},
				el('label', {}, `New name for ${name}`, input),
				el('button', { type: 'submit' }, 'Save name'),
				cancel('rename')
			);
		}
		if (mode?.id === id && mode.type === 'delete') {
			return el(
				'div',
				{ className: 'library18-actions', role: 'group', 'aria-label': `Delete ${name}` },
				el('p', {}, `Delete “${name}”? This cannot be undone.`),
				cancel('delete'),
				button('Delete permanently', `confirm:${id}`, () => {
					if (commit((records) => removeRecord18(records, id), 'Chart deleted.')) mode = null;
					render();
					focus(`confirm:${id}`);
				})
			);
		}
		return el(
			'div',
			{ className: 'library18-actions' },
			button('Open', `open:${id}`, () => open(id), { 'aria-label': `Open ${name}` }),
			button(
				favorite ? '★ Favorite' : '☆ Favorite',
				`favorite:${id}`,
				() => {
					commit(
						(records) => favoriteRecord18(records, id, !favorite),
						favorite ? 'Favorite removed.' : 'Favorite added.'
					);
					render();
					focus(`favorite:${id}`);
				},
				{ 'aria-label': `Favorite ${name}`, 'aria-pressed': String(favorite) }
			),
			button('Rename', `rename:${id}`, () => setMode({ type: 'rename', id, draft: name }, `input:${id}`), {
				'aria-label': `Rename ${name}`
			}),
			button('Delete', `delete:${id}`, () => setMode({ type: 'delete', id }, `cancel:${id}`), {
				'aria-label': `Delete ${name}`
			})
		);
	}
	function render() {
		targets.clear();
		renderNotice();
		const shown = searchRecords18(state.records, search.value);
		list.replaceChildren(
			...shown.map((item) =>
				el(
					'li',
					{},
					el(
						'div',
						{ className: 'library18-info' },
						el('strong', {}, item.name),
						el(
							'span',
							{},
							[`${item.data.bd} ${item.data.bt}`, item.data.zone, item.data.lat, item.data.lng]
								.filter(Boolean)
								.join(', ')
						)
					),
					controls(item)
				)
			)
		);
		empty.hidden = shown.length > 0 || Boolean(state.error);
		empty.textContent = state.records.length ? 'No saved charts match your search.' : 'No saved charts yet.';
	}
	function refresh(next) {
		const kept = slot.value;
		session = next.map((chart) => ({ ...chart, data: { ...chart.data } }));
		slot.replaceChildren(
			...session.map(({ letter, data }) =>
				el('option', { value: letter }, `${letter} · ${data.bd} ${data.bt}, ${data.zone}`)
			)
		);
		if (session.some((chart) => chart.letter === kept)) slot.value = kept;
		save.disabled = !session.length;
		state = readLibrary18(storage, validBirth);
		render();
	}
	form.onsubmit = (event) => {
		event.preventDefault();
		if (!agree.checked) {
			say('Tick the box to agree to storing this chart in this browser.');
			agree.focus();
			return;
		}
		const chart = session.find((item) => item.letter === slot.value);
		const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
		const ok = commit(
			(records) => addRecord18(records, { id, name: label.value, chart }, validBirth),
			'Chart saved in this browser.'
		);
		if (ok) {
			label.value = '';
			agree.checked = false;
			search.value = '';
		}
		render();
		label.focus();
	};
	search.oninput = render;
	const escape = (event) => {
		if (event.key !== 'Escape' || !mode) return;
		event.preventDefault();
		event.stopPropagation();
		setMode(null, mode.id ? `${mode.type}:${mode.id}` : 'discard');
	};
	list.onkeydown = escape;
	notice.onkeydown = escape;
	root.classList.add('library18');
	root.replaceChildren(
		el(
			'p',
			{},
			'Saved charts stay on this device until you delete them or clear site data. Anyone using this browser profile can read them. Open adds a chart to the selected pane.'
		),
		form,
		heading,
		el('label', {}, 'Search by name, date or zone', search),
		notice,
		empty,
		list,
		status
	);
	refresh(charts);
	return { refresh };
}
export const libraryCss18 = `
.library18{display:grid;gap:14px;min-width:0;color:inherit;overflow-wrap:anywhere}
.library18 *{box-sizing:border-box;min-width:0}
.library18 :is(h2,h3,p,ul){margin:0;padding:0}
.library18 label{display:grid;gap:6px}
.library18 :is(button,select,input){min-height:44px;max-width:100%;padding:8px 12px;font:inherit;font-size:16px;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:var(--control-radius)}
.library18 :is(select,input:not([type=checkbox])){width:100%}
.library18 option{background:var(--panel);color:inherit}
.library18 button{cursor:pointer}
.library18 button:disabled{opacity:.55;cursor:not-allowed}
.library18 :is(button[type=submit],button[aria-pressed=true],button:hover:enabled){border-color:var(--metal)}
.library18 :focus-visible{outline:2px solid var(--metal);outline-offset:2px}
.library18 .library18-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:12px;align-items:end;flex:1 1 100%}
.library18 .library18-check{display:flex;align-items:center;gap:10px;min-height:44px}
.library18 .library18-check input{flex:none;width:22px;accent-color:var(--metal)}
.library18 ul{display:grid;gap:10px;list-style:none}
.library18 li{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px;background:var(--panel);border:1px solid var(--line);border-radius:var(--menu-radius)}
.library18 .library18-info{display:grid;gap:4px;flex:1 1 220px}
.library18 .library18-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.library18 .library18-status{position:sticky;bottom:0;padding:12px;background:var(--panel);border:1px solid var(--metal);border-radius:var(--control-radius)}
.library18 .library18-status:empty{padding:0;border:0}
.library18 [hidden]{display:none}
`;

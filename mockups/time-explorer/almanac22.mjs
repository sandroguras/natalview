// The reference places 13.0.14.4.2 on the civil date 2026-12-30.
export function longCount22(iso) {
	let days = 13 * 144000 + (Date.parse(iso + 'T00:00:00Z') - Date.UTC(2012, 11, 21)) / 86400000;
	return [144000, 7200, 360, 20, 1]
		.map((size) => {
			const digit = Math.floor(days / size);
			days -= digit * size;
			return digit;
		})
		.join('.');
}

const zones22 = new Map();
export function civil22(ms, zone) {
	if (!zones22.has(zone))
		zones22.set(
			zone,
			new Intl.DateTimeFormat('sv-SE', {
				timeZone: zone,
				calendar: 'gregory',
				numberingSystem: 'latn',
				year: 'numeric',
				month: '2-digit',
				day: '2-digit'
			})
		);
	return zones22.get(zone).format(ms);
}

export function almanac22({ ms, zone, id, dates, month, disc, moon, events, lo, hi }) {
	const today = civil22(ms, zone);
	const { days, title, prev, next } = month;
	const exact = new Map(events.map((event) => [civil22(event.ms, zone), event]));
	const disabled = (t) => (t < lo || t > hi ? 'disabled' : '');
	const head = `<div class="head22">
 <button aria-label="Previous calendar month" data-visit22="${prev}" ${disabled(prev)}>‹</button>
 <h3>${title}</h3>
 <button aria-label="Next calendar month" data-visit22="${next}" ${disabled(next)}>›</button>
 </div>`;
	const grid = days
		.map(({ ms, iso, day, weekday }) => {
			const event = exact.get(iso);
			const a = moon(ms);
			const desc = iso + ' · ' + (event?.name ?? Math.round((1 - Math.cos((a * Math.PI) / 180)) * 50) + '% lit');
			return `<button aria-pressed="${iso === today}" aria-label="${desc}" title="${desc}" data-visit22="${ms}" ${disabled(ms)} style="grid-column:${((weekday + 6) % 7) + 1}" class="${event ? 'phase22' : ''}">${disc(a)}<span>${day}</span><small>${iso.slice(5)}</small></button>`;
		})
		.join('');
	const eventButtons = events
		.filter((e) => days.some((d) => d.iso === civil22(e.ms, zone)))
		.map(
			(e) =>
				`<button data-visit22="${e.ms}" ${disabled(e.ms)}>${disc(e.angle)}${e.name}<small>${e.time}</small></button>`
		)
		.join('');
	const rows = dates
		.map(
			(row) =>
				`<button data-cycle22="${row.id}" aria-pressed="${row.id === id}"><b>${row.name}</b><small>${row.text}</small></button>`
		)
		.join('');
	return (
		head +
		`<div class="week22">${'Mon Tue Wed Thu Fri Sat Sun'
			.split(' ')
			.map((s) => '<small>' + s + '</small>')
			.join('')}${grid}</div>
 <p>Days select noon in ${zone}. Choose a phase for its exact time.</p>
 <div class="events22">${eventButtons}</div>
 <h3>Same day · ${today}</h3><p>Choose a calendar to change the month grid.</p>${rows}
 <p>Maya Long Count · ${longCount22(today)}</p>`
	);
}

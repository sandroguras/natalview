// NatalView's minute-resolution subset of AAF #A93 / #B93.
// https://www.astro.com/astrowiki/en/AAF
const epoch = 2440587.5;
const day = 86400000;
function angle79(value, latitude) {
	if (value === '*') return '';
	if (value === '0:00') return '0';
	const m = /^(\d{1,3})([nsew])(\d{1,2})(?::(\d{1,2}(?:\.\d+)?))?$/i.exec(value);
	if (!m || latitude !== /[ns]/i.test(m[2]) || +m[3] >= 60 || +(m[4] || 0) >= 60)
		throw Error('Invalid AAF coordinates.');
	const n = +m[1] + +m[3] / 60 + +(m[4] || 0) / 3600;
	if (n > (latitude ? 89.99 : 180)) throw Error('Coordinates outside the chart range.');
	return String(Number((/[sw]/i.test(m[2]) ? -n : n).toFixed(9)));
}

function instant79(a, b) {
	const time = /^(\d{1,2}):(\d\d)(?::(\d\d))?$/.exec(a[4]);
	if (!time) throw Error('Missing or unknown birth time.');
	if (+time[1] > 23 || +time[2] > 59 || +(time[3] || 0) > 59) throw Error('Invalid AAF time.');
	if (b[0] !== '*') {
		if (!/^\d{7}(?:\.\d+)?$/.test(b[0])) throw Error('Invalid Julian date.');
		return Math.round((Number(b[0]) - epoch) * day);
	}
	const date = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(a[3]);
	if (!date) throw Error('Expected day.month.year.');
	const wall = Date.UTC(+date[3], +date[2] - 1, +date[1], +time[1], +time[2], +(time[3] || 0));
	const d = new Date(wall);
	if (d.getUTCDate() !== +date[1] || d.getUTCMonth() + 1 !== +date[2] || d.getUTCFullYear() !== +date[3])
		throw Error('Invalid AAF date.');
	const zone = /^(\d{1,2})h?([ew])(\d{1,2})?$/i.exec(b[3]);
	if (!zone || +zone[1] * 60 + +(zone[3] || 0) > 840 || +(zone[3] || 0) > 59 || !['0', '1'].includes(b[4]))
		throw Error('Need a Julian date or numeric zone and daylight flag 0 or 1.');
	const offset = (+zone[1] * 60 + +(zone[3] || 0)) * (/w/i.test(zone[2]) ? -1 : 1);
	return wall - (offset + 60 * Number(b[4])) * 60000;
}

function fromPair79(a, b) {
	if (a.length !== 7 || b?.length !== 5) throw Error('Expected one A93 and one B93 record.');
	const ms = instant79(a, b);
	const minute = Math.round(ms / 60000) * 60000;
	if (Math.abs(ms - minute) > 1000) throw Error('This chart requires sub-minute precision.');
	const iso = new Date(minute).toISOString();
	if (!/^(1[89]|2[0-3])\d\d-/.test(iso)) throw Error('Outside the supported years 1800–2399.');
	const lat = angle79(b[1], true),
		lng = angle79(b[2], false);
	if ((lat === '') !== (lng === '')) throw Error('Both coordinates are required together.');
	return {
		birth: minute / day + epoch,
		data: { bd: iso.slice(0, 10), bt: iso.slice(11, 16), zone: 'UTC', lat, lng }
	};
}

export function parseAaf79(text) {
	const rows = [];
	let a, b, line;
	function finish() {
		if (!a) return;
		if (rows.length >= 250) throw Error('Limit the file to 250 charts.');
		try {
			rows.push({ line, record: fromPair79(a, b), error: '' });
		} catch (e) {
			rows.push({ line, record: null, error: e.message });
		}
	}
	text.replace(/^\uFEFF/, '')
		.split(/\r\n?|\n/)
		.forEach((raw, i) => {
			const m = /^#([AB])93:(.*)$/i.exec(raw.trim());
			if (!m) return;
			const fields = m[2].split(',').map((s) => s.trim());
			if (m[1].toUpperCase() === 'A') {
				finish();
				line = i + 1;
				a = fields;
				b = null;
			} else if (a) b = b ? [] : fields;
			else throw Error('Found B93 before the first A93 header.');
		});
	finish();
	if (!rows.length) throw Error('No A93 chart records found.');
	return rows;
}

function dms79(value, axis) {
	if (value === '') return '*';
	const seconds = Math.round(Math.abs(+value) * 3600);
	return (
		Math.floor(seconds / 3600) +
		axis[Number(+value < 0)] +
		String(Math.floor(seconds / 60) % 60).padStart(2, '0') +
		':' +
		String(seconds % 60).padStart(2, '0')
	);
}
export function aaf79(records) {
	return records
		.map(({ birth, data }, i) => {
			const ms = Math.round((birth - epoch) * day);
			if (ms % 60000 !== 0) throw Error('Use CSV to preserve historical sub-minute offsets.');
			const d = new Date(ms);
			const date = [d.getUTCDate(), d.getUTCMonth() + 1, d.getUTCFullYear()].join('.');
			return (
				'#A93:Chart ' +
				(i + 1) +
				',*,*,' +
				date +
				',' +
				d.toISOString().slice(11, 16) +
				',*,*\r\n#B93:' +
				birth.toFixed(9) +
				',' +
				dms79(data.lat, 'ns') +
				',' +
				dms79(data.lng, 'ew') +
				',0he00,0\r\n'
			);
		})
		.join('');
}

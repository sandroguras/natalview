const HOUR = 3_600_000;

/**
 * All UTC instants (epoch ms, ascending) at which clocks in `zone` read exactly `local`:00.
 * Empty in a gap, several in a fold.
 * @param {string} local YYYY-MM-DDTHH:mm, years 1800-2399
 * @param {string} zone IANA time zone name
 * @returns {number[]}
 */
export function utcForLocal(local, zone) {
	const wall =
		typeof local === 'string' && /^(1[89]|2[0-3])\d\d-\d\d-\d\dT\d\d:\d\d$/.test(local)
			? Date.parse(`${local}:00Z`)
			: NaN;
	// The round trip rejects dates that roll over, such as 30 February or 24:00.
	if (Number.isNaN(wall) || new Date(wall).toISOString().slice(0, 16) !== local)
		throw new RangeError('Expected a valid YYYY-MM-DDTHH:mm between 1800 and 2399');
	// Intl reads undefined as the device's zone and also accepts plain offsets, signed with +, - or U+2212.
	// Every IANA name starts with a letter.
	if (typeof zone !== 'string' || /^(PST|CST|IST|EDT|CDT|MDT|PDT|BST)$/i.test(zone) || !/^[A-Za-z]/.test(zone))
		throw new RangeError('Expected an IANA time zone');

	const format = new Intl.DateTimeFormat('en-US', {
		timeZone: zone,
		calendar: 'gregory',
		numberingSystem: 'latn',
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric'
	});
	const offsetAt = (utc) => {
		const p = Object.fromEntries(format.formatToParts(utc).map(({ type, value }) => [type, Number(value)]));
		return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - utc;
	};

	// Offsets have always stayed within 16 hours of UTC, so every match lies inside this window.
	// Hourly samples find each offset used in it, because none lasts less than an hour.
	const offsets = new Set();
	for (let h = -17; h <= 17; h++) offsets.add(offsetAt(wall + h * HOUR));
	return [...offsets]
		.filter((offset) => offsetAt(wall - offset) === offset)
		.map((offset) => wall - offset)
		.sort((a, b) => a - b);
}

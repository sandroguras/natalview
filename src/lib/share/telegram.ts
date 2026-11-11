/** The site's own fragment with Telegram's launch parameters (any tgWebApp*=… pair) removed; '' when nothing is left. */
export function withoutTelegramParams(hash: string): string {
	if (!hash.includes('tgWebApp')) return hash;
	// Telegram appends its pairs after & or ?, or the fragment holds only them.
	const kept = hash.slice(1).split(/[&?]/).filter((part) => !part.startsWith('tgWebApp'));
	const clean = kept.join('&');
	return clean ? `#${clean}` : '';
}

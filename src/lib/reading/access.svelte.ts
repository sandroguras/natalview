// Start hidden on all prerendered pages. The POST independently checks every request.
export const readingAccess = $state({ available: false });

export async function checkReadingAccess() {
	try {
		const response = await fetch('/api/reading-access', { cache: 'no-store', referrerPolicy: 'no-referrer' });
		readingAccess.available = response.ok && (await response.json()) === true;
	} catch {
		readingAccess.available = false;
	}
}

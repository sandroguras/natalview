import type { ReadingProvider } from './types';

// Start hidden on all prerendered pages. The POST independently checks every request.
export const readingAccess = $state<{ provider: ReadingProvider | null }>({ provider: null });

export async function checkReadingAccess() {
	try {
		const response = await fetch('/api/reading-access', { cache: 'no-store', referrerPolicy: 'no-referrer' });
		const provider: unknown = response.ok ? await response.json() : null;
		readingAccess.provider = provider === 'claude' || provider === 'deepseek' ? provider : null;
	} catch {
		readingAccess.provider = null;
	}
}

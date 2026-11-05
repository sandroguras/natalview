export type Theme = 'dark' | 'light';

export function initialTheme(stored: string | null, prefersLight: boolean): Theme {
	if (stored === 'dark' || stored === 'light') return stored;
	return prefersLight ? 'light' : 'dark';
}

export function nextTheme(t: Theme): Theme {
	return t === 'dark' ? 'light' : 'dark';
}

export function applyTheme(t: Theme): void {
	document.documentElement.dataset.theme = t;
	try {
		localStorage.setItem('theme', t);
	} catch {
		/* storage can be unavailable; the theme still applies for this visit */
	}
}

import { expect, it } from 'vitest';
import { isModuleDownloadError } from './retryStartup';

it.each([
	'Failed to fetch dynamically imported module: https://example.org/app.js',
	'error loading dynamically imported module: https://example.org/app.js',
	'Importing a module script failed.'
])('recognizes a failed module download: %s', (message) => {
	expect(isModuleDownloadError(message)).toBe(true);
});

it('does not retry unrelated fetch or application errors', () => {
	expect(isModuleDownloadError('Failed to fetch')).toBe(false);
	expect(isModuleDownloadError('Cannot read properties of undefined')).toBe(false);
});

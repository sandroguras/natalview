/** Retry a broken module download before hydration, never while someone is using the calculator. */
export function retryStartup(event: Event) {
	if ('payload' in event && event.payload instanceof TypeError && isModuleDownloadError(event.payload.message)) {
		location.reload();
	}
}

export function isModuleDownloadError(message: string): boolean {
	return /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed/i.test(
		message
	);
}

/** The header's account button (Sign in, or My people): one of them always holds that slot once the session is read. */
export const ACCOUNT_SLOT = '[data-account-slot]';

/**
 * Whether a sheet that has just opened may move focus into itself: not when the visitor is already in it (a tap on
 * a field while it slid in, or before the move came), because typing would then go to the button it moved to.
 */
export function mayFocusOnOpen(sheet: Node | null, active: Element | null): boolean {
	return !(sheet && active && active !== sheet && sheet.contains(active));
}

/**
 * Focus after a sheet closes: back to what opened it while that is still on the page; else to another sheet still
 * open under this one; else to the header's account button. What opened it is gone when signing in, out or deleting
 * the account swapped it (the header's Sign in became My people, or back; Sign in in My people became "Signed in as").
 */
export function returnFocus(opener: HTMLElement | null, closing: Element | null, page: Document): void {
	if (opener && opener !== page.body && opener.isConnected) return opener.focus();
	const other = [...page.querySelectorAll<HTMLElement>('[role="dialog"]')].find((d) => d !== closing && d.isConnected);
	(other ?? page.querySelector<HTMLElement>(ACCOUNT_SLOT))?.focus();
}

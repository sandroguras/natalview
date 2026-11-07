/** Copies text; falls back to a hidden textarea where the async Clipboard API is unavailable. */
export async function copyText(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		const ta = document.createElement('textarea');
		ta.value = text;
		ta.setAttribute('readonly', '');
		ta.style.position = 'fixed';
		ta.style.opacity = '0';
		document.body.appendChild(ta);
		ta.select();
		const ok = document.execCommand('copy');
		ta.remove();
		return ok;
	}
}

/**
 * Puts a picture on the clipboard, to paste into a post. Call it right in the tap, before anything else
 * (Safari wants the call there). The pictures are PNG already, the one image type every browser's clipboard takes. False where a browser can't.
 */
export async function copyImage(png: Promise<Blob>): Promise<boolean> {
	try {
		if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) return false;
		await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
		return true;
	} catch {
		return false;
	}
}

// Switching language loads another page. Where the browser can carry a view across pages (cross-document
// view transitions: Chrome, Edge, Safari), the old page melts into the new one: the wheel and the sky stay,
// only the words change. Elsewhere the page dims a little and the next one comes up softly.
// The next page learns it was a switch from a sessionStorage flag, read in src/app.html before it paints.

export const FADE_FLAG = 'natal-fade';
export const FADE_OUT_MS = 240;

interface FadeEnv {
	reduced: boolean;
	/** The browser runs cross-document view transitions itself. */
	crossDocument: boolean;
	root: { classList: { add(c: string): void } };
	storage: { setItem(k: string, v: string): void };
}

export function fadeOutThen(go: () => void, env: FadeEnv): void {
	if (env.reduced) return go();
	try {
		env.storage.setItem(FADE_FLAG, '1');
	} catch {}
	if (env.crossDocument) return go();
	env.root.classList.add('fade-out');
	setTimeout(go, FADE_OUT_MS);
}

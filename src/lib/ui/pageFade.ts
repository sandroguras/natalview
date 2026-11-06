/**
 * A soft hand-over between language pages: the page fades out, then the next one loads and fades in
 * (app.html reads FADE_FLAG before the first paint and app.css runs the fade-in). Without it, switching
 * language is a hard reload that flickers.
 */
export const FADE_FLAG = 'natal-fade';
/** Must match the fade-out transition in app.css. */
export const FADE_OUT_MS = 180;

interface FadeEnv {
	reduced: boolean;
	root: { classList: { add(c: string): void } };
	storage: { setItem(k: string, v: string): void };
}

/** Fades the page out, marks the next page to fade in, then calls `go`. With reduced motion, goes at once. */
export function fadeOutThen(go: () => void, env: FadeEnv): void {
	if (env.reduced) return go();
	try {
		env.storage.setItem(FADE_FLAG, '1');
	} catch {
		// No storage: the next page simply appears without the fade-in.
	}
	env.root.classList.add('fade-out');
	setTimeout(go, FADE_OUT_MS);
}

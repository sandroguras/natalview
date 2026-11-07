/**
 * Where the "Ask ChatGPT" button and its alternatives send the AI text (chart + prompt, from `buildAiText`).
 * ChatGPT and Perplexity take the question from `?q=` and send it on their own, often even for a visitor
 * who is not signed in (ChatGPT sometimes skips it for guests, so the panel copies the text as well).
 * Gemini takes nothing from a link (checked 2026-11): the visitor pastes the copied text.
 */
export type AiTarget = 'chatgpt' | 'perplexity' | 'gemini';
export const AI_TARGETS: AiTarget[] = ['chatgpt', 'perplexity', 'gemini'];

const PREFILL: Partial<Record<AiTarget, string>> = {
	chatgpt: 'https://chatgpt.com/?q=',
	perplexity: 'https://www.perplexity.ai/search?q='
};
const GEMINI = 'https://gemini.google.com/app';

/** Whether the link itself carries the text (otherwise it has to be copied for the visitor to paste). */
export const prefills = (target: AiTarget): boolean => target in PREFILL;

/** The page to open for `target`, with the text in it where the AI accepts that. */
export function aiUrl(target: AiTarget, text: string): string {
	const base = PREFILL[target];
	return base ? base + encodeURIComponent(text) : GEMINI;
}

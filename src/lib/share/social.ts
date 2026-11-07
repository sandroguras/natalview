/**
 * Sharing to social networks through their public "compose" pages. Nothing is sent from the site:
 * the visitor's browser opens the network with the chart link already filled in.
 */
export type NetworkId = 'x' | 'threads' | 'facebook' | 'reddit' | 'whatsapp' | 'telegram';

export const NETWORKS: { id: NetworkId; name: string }[] = [
	{ id: 'x', name: 'X' },
	{ id: 'threads', name: 'Threads' },
	{ id: 'facebook', name: 'Facebook' },
	{ id: 'reddit', name: 'Reddit' },
	{ id: 'whatsapp', name: 'WhatsApp' },
	{ id: 'telegram', name: 'Telegram' }
];

const withQuery = (base: string, params: Record<string, string>) => `${base}?${new URLSearchParams(params)}`;

/** The network's compose page with the link filled in. */
export function networkUrl(network: NetworkId, url: string): string {
	switch (network) {
		case 'x':
			return withQuery('https://x.com/intent/post', { url });
		case 'threads':
			return withQuery('https://www.threads.com/intent/post', { text: url });
		case 'facebook':
			return withQuery('https://www.facebook.com/sharer/sharer.php', { u: url });
		case 'reddit':
			return withQuery('https://www.reddit.com/submit', { url });
		case 'whatsapp':
			return withQuery('https://wa.me/', { text: url });
		case 'telegram':
			return withQuery('https://t.me/share/url', { url });
	}
}

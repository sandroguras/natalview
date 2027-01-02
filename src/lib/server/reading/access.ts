import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { readingProvider } from './regions';

// Only Vercel's edge is trusted to supply location. Local development without a key uses fake text.
export function readingAccess(headers: Headers) {
	const sample = dev && !env.ANTHROPIC_API_KEY?.trim() && !env.DEEPSEEK_API_KEY?.trim();
	const provider =
		sample && !headers.has('x-vercel-ip-country')
			? 'claude'
			: sample || env.VERCEL === '1'
				? readingProvider(headers)
				: null;
	const apiKey = (provider === 'claude' ? env.ANTHROPIC_API_KEY : env.DEEPSEEK_API_KEY)?.trim() ?? '';
	const available = !!provider && env.READING_OFF !== '1' && (sample || !!apiKey);
	return { apiKey, sample, provider, available };
}

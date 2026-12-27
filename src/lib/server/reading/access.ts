import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { readingRegionAllowed } from './regions';

// Only Vercel's edge is trusted to supply location. Local development without a key uses fake text.
export function readingAccess(headers: Headers) {
	const apiKey = env.DEEPSEEK_API_KEY?.trim() ?? '';
	const sample = dev && !apiKey;
	const allowed =
		sample && !headers.has('x-vercel-ip-country')
			? true
			: (sample || env.VERCEL === '1') && readingRegionAllowed(headers);
	return { apiKey, sample, allowed, available: allowed && env.READING_OFF !== '1' && (sample || !!apiKey) };
}

import { download } from './browserEngine';

export type NatalEngine = Pick<typeof import('sizuste-ephemeris'), 'bodyPosition' | 'houseData' | 'julianTT'>;

export async function loadNatal(): Promise<NatalEngine> {
	// The Node entry initializes from disk. Never import it into the client bundle.
	if (import.meta.env.SSR) return import('sizuste-ephemeris');
	const [{ default: url }, { default: metadata }, engine, { toTT }] = await Promise.all([
		import('sizuste-ephemeris/data/natal.bin?url'),
		import('sizuste-ephemeris/data/natal.json'),
		import('sizuste-ephemeris/browser'),
		import('sizuste-ephemeris/motion')
	]);
	const bytes = await download(url, 2504534);
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
	if (hash !== '0f85c5bf0673b12e7cb6b071d14bcf606cc691f49f6907c12a9038a54aa4b9a8')
		throw Error('Invalid Sizuste table');
	engine.initEphemeris(metadata, new Uint8Array(bytes));
	return { bodyPosition: engine.bodyPosition, houseData: engine.houseData, julianTT: (jd) => toTT(metadata, jd) };
}

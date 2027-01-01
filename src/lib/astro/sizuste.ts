import { download } from './browserEngine';
import { createModel, type Model } from '../../../scripts/phase10/model.mjs';
export type NatalEngine = Model;
const hashes = {
	core: 'c8f272ceb11927c59cf17f7cbd3974b86f64a78e5b159d7ca80578fc29635059',
	extra: 'fe54ce324cc61e7c241e3d700d385a78fa50379faf46760727b6e2bbe25c4cbe'
};
const sizes = { core: 1333516, extra: 924102 };
declare global {
	interface Window {
		natalSkyDownload?: Promise<ArrayBuffer | null>;
	}
}
async function read(part: keyof typeof sizes) {
	const hash = hashes[part],
		size = sizes[part];
	let bytes: ArrayBuffer;
	if (import.meta.env.SSR) {
		const { tables } = await import('virtual:sky');
		bytes = Uint8Array.from(Buffer.from(tables[hash], 'base64')).buffer;
	} else {
		const early = part === 'core' ? window.natalSkyDownload : undefined;
		if (early) delete window.natalSkyDownload;
		const buffer = await early;
		bytes = buffer?.byteLength === size ? buffer : await download('/sky-' + hash + '.bin', size);
	}
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	if (Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('') !== hash)
		throw Error('Invalid Sizuste table');
	return new Uint8Array(bytes);
}
let core: Promise<Uint8Array> | undefined;
function common() {
	return (core ??= read('core').catch((error) => {
		core = undefined;
		throw error;
	}));
}
export async function loadNatal() {
	return createModel(await common());
}
export async function loadExtended() {
	const [base, extra] = await Promise.all([common(), read('extra')]);
	return createModel(base, extra);
}

import { registerHooks } from 'node:module';
// Exercise unmodified Explorer tests with a replacement for the package import.
registerHooks({
	resolve(specifier, context, next) {
		if (
			specifier === 'swisseph-wasm' ||
			specifier === process.cwd() + '/node_modules/swisseph-wasm/src/swisseph.js'
		)
			return { shortCircuit: true, url: new URL('./node-explorer.mjs', import.meta.url).href };
		return next(specifier, context);
	}
});

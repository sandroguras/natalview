// Emscripten starts the data fetch outside its initialization promise. A rejection there
// leaves the runtime waiting forever. Supply both assets through its module hooks instead.
export async function download(url: string, size: number, retry = false): Promise<ArrayBuffer> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 30000);
	try {
		const response = await fetch(url, { signal: controller.signal, cache: retry ? 'reload' : 'default' });
		if (!response.ok) throw new Error(`Engine download failed (${response.status})`);
		const bytes = await response.arrayBuffer();
		if (bytes.byteLength !== size) throw new Error('Incomplete engine download');
		return bytes;
	} catch (error) {
		if (retry) throw error;
		return download(url, size, true);
	} finally {
		clearTimeout(timer);
	}
}

export async function browserEngine(base: string, wasmSize: number, dataSize: number) {
	const [module, data] = await Promise.all([
		download(base + 'swisseph.wasm', wasmSize).then((bytes) => WebAssembly.compile(bytes)),
		download(base + 'swisseph.data', dataSize)
	]);
	return {
		getPreloadedPackage: () => data,
		instantiateWasm(imports: WebAssembly.Imports, receive: (instance: WebAssembly.Instance) => void) {
			receive(new WebAssembly.Instance(module, imports));
		}
	};
}

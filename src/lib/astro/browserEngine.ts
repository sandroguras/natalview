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

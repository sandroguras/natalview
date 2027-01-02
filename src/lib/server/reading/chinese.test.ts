import { TruncatedReading } from './truncated';
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as claude from './claude';
import { labelPeople, readingStyle, references, websiteReading } from './chinese';
import { knownTime, unknownTime } from './vedicFixture';
import { buildVedicPrompt } from './vedicPrompt';

const req = knownTime('work', 'zh');
const prompt = buildVedicPrompt(req);
const answer = (body = 'sun', line = '你不愛张扬。') =>
	JSON.stringify({
		sections: Array.from({ length: 5 }, () => ({
			heading: '沟通',
			basis: [body],
			paragraphs: [line],
			strengths: [],
			watchOut: [],
			watchOutNote: 'ignored'
		})),
		summary: '留意自己的感受。'
	});
function mock(...answers: string[]) {
	const fetch = vi.fn(async () => {
		const event = { choices: [{ delta: { content: answers.shift() }, finish_reason: 'stop' }] };
		return new Response('data: ' + JSON.stringify(event) + '\n\ndata: [DONE]\n\n', {
			headers: { 'content-type': 'text/event-stream' }
		});
	});
	vi.stubGlobal('fetch', fetch);
	return fetch;
}
const read = (style: string | null = null) =>
	Array.fromAsync(websiteReading('deepseek', prompt, 'fake', new AbortController().signal, req, style));
afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});
describe('Chinese website readings', () => {
	it.each(['invalid', 'truncated'])(
		'retries %s Chinese output on Claude without contacting DeepSeek',
		async (failure) => {
			const other = mock();
			const stream = vi
				.spyOn(claude, 'streamReadingText')
				.mockImplementationOnce(async function* () {
					if (failure === 'truncated') throw new TruncatedReading();
					yield answer('invalid');
				})
				.mockImplementationOnce(async function* () {
					yield answer();
				});
			const chunks = await Array.fromAsync(
				websiteReading('claude', prompt, 'fake', new AbortController().signal, req, 'zh-Hant')
			);
			expect(chunks).toHaveLength(1);
			expect(chunks[0]).toContain('你不愛張揚');
			expect(stream).toHaveBeenCalledTimes(2);
			expect(other).not.toHaveBeenCalled();
		}
	);
	it('respects the picker and recognises implicit Cantonese and Traditional Chinese', () => {
		expect(readingStyle(null, '點樣先可以唔再鑽牛角尖？')).toBe('yue');
		expect(readingStyle('auto', '為什麼我總是很難開口？')).toBe('zh-Hant');
		expect(readingStyle('zh-Hans', '廣東話')).toBe('zh-Hans');
		expect(readingStyle('arbitrary', '为什么？')).toBe('zh-Hans');
	});
	it('uses consistent chart labels with or without brackets', () => {
		expect(labelPeople('【甲】和乙，甲的指甲。', { a: '狮子座', b: '双子座' }, true)).toBe(
			'⟦A:狮子座⟧和⟦B:双子座⟧，⟦A:狮子座⟧的指甲。'
		);
	});
	it('excludes unknown lagna and nonexistent periods', () => {
		const refs = references(unknownTime(null));
		expect(refs.has('lagna')).toBe(false);
		expect([...refs.keys()].some((k) => k.includes('.period.'))).toBe(false);
	});
	it.each([
		'',
		answer('neptune'),
		answer('sun', '你 quietly 走开。'),
		answer('sun', '火星在第六宫。'),
		answer('sun', '六个月以后。'),
		'{"sections":[]}'
	])('retries a rejected response without exposing it %#', async (invalid) => {
		const fetch = mock(invalid, answer());
		const result = await read();
		expect(result).toHaveLength(1);
		expect(result[0]).toContain('你不爱张扬');
		expect(result[0]).not.toContain('watchOutNote');
		expect(fetch).toHaveBeenCalledTimes(2);
	});
	it('adds an uncertainty note only when the chart lacks a birth time', async () => {
		const chart = unknownTime(null, 'zh');
		mock(answer(), answer('sun', '出生时间不详。'), answer());
		const [unknown] = await Array.fromAsync(
			websiteReading('deepseek', buildVedicPrompt(chart), 'fake', new AbortController().signal, chart, null)
		);
		expect(unknown).toContain('缺少准确的出生时间');
		expect((await read())[0]).not.toContain('出生时间');
	});
	it('rejects Mandarin twice in Cantonese mode and then stops', async () => {
		const fetch = mock(answer(), answer());
		await expect(read('yue')).rejects.toThrow('Invalid reading');
		expect(fetch).toHaveBeenCalledTimes(2);
	});
	it('preserves adverbial 只 rather than converting it to a classifier', async () => {
		mock(answer('sun', '而不是只說好聽的話，還是只是怕被討厭？'));
		expect((await read('zh-Hant'))[0]).toContain('而不是只說好聽的話，還是只是怕被討厭？');
	});
	it('normalizes Traditional Chinese and preserves Cantonese', async () => {
		mock(answer(), answer('sun', '你唔願意面對，試吓講嘢。'));
		expect((await read('zh-Hant'))[0]).toContain('你不愛張揚');
		expect((await read('yue'))[0]).toContain('你唔願意面對，試吓講嘢。');
	});
});

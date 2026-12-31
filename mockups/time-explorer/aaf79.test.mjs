import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAaf79, aaf79 } from './aaf79.mjs';
const head = '#A93:Chart,*,*,1.1.2000,12:00,*,*';
const pair = (b, a = head) => a + '\r\n#B93:' + b;
test('AAF Julian date takes precedence, exports UTC with anonymous labels', () => {
	const input = pair('2451545,33s20:12,70w12:06,5hw00,1');
	const [{ record }] = parseAaf79(input);
	assert.equal(record.data.zone, 'UTC');
	assert.equal(record.data.bt, '12:00');
	assert.ok(+record.data.lat < 0 && +record.data.lng < 0);
	const output = aaf79([record]);
	assert.match(output, /33s20:12,70w12:06,0he00,0/);
	assert.deepEqual(parseAaf79(output)[0].record, record);
});
test('AAF west and fractional east offsets include explicit DST and roll midnight', () => {
	const first = pair('*,*,*,5he45,0', head.replace('12:00', '01:00'));
	const second = pair('*,0n00,0e00,5hw,1');
	const [a, b] = parseAaf79('\uFEFF' + first + '\n#ZNAM:unused\n' + second);
	assert.equal(a.record.data.bd, '1999-12-31');
	assert.equal(a.record.data.bt, '19:15');
	assert.equal(b.record.data.bt, '16:00');
	assert.equal(b.line, 4);
});
test('Ambiguous records, invalid dates, unknown time and unsupported precision stay out', () => {
	for (const input of [
		head,
		pair('*,*,*,5he,*'),
		pair('*,*,*,0he,0', head.replace('1.1.', '31.2.')),
		pair('*,*,*,0he,0', head.replace('12:00', '*')),
		pair('2451545.0003,*,*,0he,0'),
		pair('*,99n00,12w00,0he,0'),
		pair('*,30s00,*,0he,0'),
		pair('*,*,*,0he,0') + '\n#B93:*,*,*,0he,0'
	]) {
		const [bad, good] = parseAaf79(input + '\n' + pair('*,*,*,0he,0'));
		assert.equal(bad.record, null);
		assert.ok(bad.error);
		assert.equal(good.record.birth, 2451545);
	}
	assert.throws(() => parseAaf79('junk'));
	assert.throws(() => parseAaf79((head + '\n').repeat(251)));
});

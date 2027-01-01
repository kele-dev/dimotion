import test from 'node:test';
import assert from 'node:assert/strict';
import { buatQr } from '../dimotion/qr.mjs';

test('buatQr membuat matriks dengan penanda sudut yang benar', () => {
  const q = buatQr('http://192.168.1.10:4174/#k=ABCDE12345');
  const n = q.length;
  assert.equal(n, 29);
  assert.ok(q.every(r => r.length === n && r.every(x => x === 0 || x === 1)));
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const j = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      assert.equal(q[r0 + r][c0 + c], j !== 2 && j < 4 ? 1 : 0, `penanda ${r0},${c0} di ${r},${c}`);
    }
  }
  assert.deepEqual(buatQr('sama'), buatQr('sama'));
  assert.notDeepEqual(buatQr('a'), buatQr('b'));
  assert.throws(() => buatQr('x'.repeat(120)), /terlalu panjang/);
  assert.equal(buatQr('pendek').length, 21);
});

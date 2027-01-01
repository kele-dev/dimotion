import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-pembaruan-'));
process.env.DIMOTION_RUMAH = dir;
process.env.DIMOTION_UJI = '1';
let balas = { status: 200, body: {} };
const server = http.createServer((q, r) => { r.writeHead(balas.status, { 'content-type': 'application/json' }); r.end(JSON.stringify(balas.body)); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
process.env.DIMOTION_API = 'http://127.0.0.1:' + server.address().port;
const P = await import('../dimotion/pembaruan.mjs');
const sidik = 'sha256:' + 'a'.repeat(64);
const rilis = (tag, assets, body = '') => ({ tag_name: tag, body, assets });

test('cekPembaruan mengenali rilis lebih baru dan membersihkan catatannya', async () => {
  balas = { status: 200, body: rilis('v9.9.9', [{ name: 'dimotion.zip', digest: sidik, browser_download_url: 'http://contoh/dimotion.zip' }], 'catatan <b>baru</b>') };
  const k = await P.cekPembaruan(true);
  assert.equal(k.keadaan, 'ada');
  assert.equal(k.versi, '9.9.9');
  assert.ok(!k.isi.includes('<'));
  assert.equal(await P.isiPembaruan().keadaan, 'ada');
});

test('cekPembaruan membedakan versi lama, rilis tidak lengkap, dan tanpa sidik', async () => {
  balas = { status: 200, body: rilis('v0.0.1', [{ name: 'dimotion.zip', digest: sidik, browser_download_url: 'http://contoh/dimotion.zip' }]) };
  assert.equal((await P.cekPembaruan(true)).keadaan, 'terbaru');
  balas = { status: 200, body: rilis('v1.0.0', []) };
  let k = await P.cekPembaruan(true);
  assert.equal(k.keadaan, 'gagal'); assert.match(k.salah, /tidak lengkap/);
  balas = { status: 200, body: rilis('v1.0.0', [{ name: 'dimotion.zip', browser_download_url: 'http://contoh/dimotion.zip' }]) };
  k = await P.cekPembaruan(true);
  assert.equal(k.keadaan, 'gagal'); assert.match(k.salah, /sidik/);
  balas = { status: 200, body: rilis('bukan-versi', [{ name: 'dimotion.zip', digest: sidik, browser_download_url: 'http://contoh/dimotion.zip' }]) };
  assert.equal((await P.cekPembaruan(true)).keadaan, 'gagal');
  balas = { status: 500, body: {} };
  k = await P.cekPembaruan(true);
  assert.equal(k.keadaan, 'gagal'); assert.match(k.salah, /Unduhan gagal/);
});

test('pasangPembaruan menolak bila belum ada rilis lebih baru', async () => {
  balas = { status: 200, body: rilis('v0.0.1', []) };
  await P.cekPembaruan(true);
  await assert.rejects(() => P.pasangPembaruan(), /Belum ada versi baru/);
});

test.after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });
